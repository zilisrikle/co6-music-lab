/* ==========================================================================
   SIX EYES // Reactive Application Store + LocalStorage Persistence
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const STORAGE_SONGS_KEY = "sixeyes_custom_songs_v1";
  const STORAGE_SNAPS_KEY = "sixeyes_collage_snapshots_v1";
  const STORAGE_SONGMAKER_KEY = "sixeyes_songmaker_v1";

  const DEFAULT_MOTIF_STEPS = [0, null, 2, null, 4, null, 2, 4, 5, null, 4, null, 2, null, null, null];

  const DEFAULT_ARRANGEMENT = [
    {
      id: "sec_intro",
      type: "INTRO",
      label: "前奏 INTRO",
      bars: 2,
      stems: { drums: false, bass: false, chords: true, arp: false, motif: true },
      motifTransform: "sparse",
      energy: "warm" // warm | build | peak | space
    },
    {
      id: "sec_verse",
      type: "VERSE",
      label: "主歌 VERSE",
      bars: 4,
      stems: { drums: true, bass: true, chords: true, arp: false, motif: true },
      motifTransform: "original",
      energy: "warm"
    },
    {
      id: "sec_pre",
      type: "PRE",
      label: "预副歌 BUILD",
      bars: 2,
      stems: { drums: true, bass: true, chords: true, arp: true, motif: true },
      motifTransform: "seqUp",
      energy: "build"
    },
    {
      id: "sec_chorus",
      type: "CHORUS",
      label: "副歌 CHORUS",
      bars: 4,
      stems: { drums: true, bass: true, chords: true, arp: true, motif: true },
      motifTransform: "octUp",
      energy: "peak"
    },
    {
      id: "sec_bridge",
      type: "BRIDGE",
      label: "桥段 BRIDGE",
      bars: 2,
      stems: { drums: false, bass: false, chords: true, arp: true, motif: true },
      motifTransform: "invert",
      energy: "space"
    },
    {
      id: "sec_outro",
      type: "OUTRO",
      label: "尾奏 OUTRO",
      bars: 2,
      stems: { drums: false, bass: true, chords: true, arp: false, motif: true },
      motifTransform: "retrograde",
      energy: "warm"
    }
  ];

  function loadSongMaker() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_SONGMAKER_KEY) || "null");
      if (raw && Array.isArray(raw.motifSteps) && Array.isArray(raw.arrangement) && raw.arrangement.length) {
        return raw;
      }
    } catch {}
    return {
      motifSteps: [...DEFAULT_MOTIF_STEPS],
      motifStyle: "bell",
      motifVol: 0.78,
      motifOnInStudio: true,
      arrangement: JSON.parse(JSON.stringify(DEFAULT_ARRANGEMENT))
    };
  }

  function saveSongMaker() {
    try {
      localStorage.setItem(STORAGE_SONGMAKER_KEY, JSON.stringify({
        motifSteps: state.motif.steps,
        motifStyle: state.motif.style,
        motifVol: state.motif.vol,
        motifOnInStudio: state.motif.onInStudio,
        arrangement: state.arrangement
      }));
    } catch {}
  }

  function hydrateSong(raw) {
    const T = SIXEYES.Theory;
    const chords = (raw.chordSymbols || ["Dm7", "G9", "Cmaj7", "A7sus4"]).map((sym) => {
      const parsed = T.parseChordSymbol(sym);
      parsed.roman = T.computeRoman(parsed, raw.rootPc, raw.modeId);
      return parsed;
    });
    return {
      ...raw,
      chords,
      scaleMidi: T.buildScaleMidi(raw.rootPc, raw.modeId),
      cofIndex: T.getCofIndex(raw.rootPc, raw.modeId)
    };
  }

  function loadCustomSongs() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_SONGS_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveCustomSongs(list) {
    try {
      localStorage.setItem(STORAGE_SONGS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn("Storage quota warning:", e);
    }
  }

  function loadSnapshots() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_SNAPS_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveSnapshots(list) {
    try {
      localStorage.setItem(STORAGE_SNAPS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn("Storage quota warning:", e);
    }
  }

  const listeners = new Set();

  const state = {
    activeTab: "studio", // studio | theory | ingest | arcade
    genreFilter: "ALL",
    songs: [],
    currentSongId: "pdm",

    // Live mutable workbench state (can diverge from original song for DIY collage!)
    bpm: 120,
    rootPc: 2,
    modeId: "dorian",
    chords: [],
    scaleMidi: [],
    cofIndex: 0,
    inspectedBar: 0,

    // 4 Stems + Groove Matrix
    stems: {
      drums: { on: true, solo: false, style: "disco", vol: 0.85 },
      bass:  { on: true, solo: false, style: "octave", vol: 0.8 },
      chords:{ on: true, solo: false, style: "ep", vol: 0.78 },
      arp:   { on: true, solo: false, style: "pluck", vol: 0.65 }
    },
    drumPattern: null, // 4x16 editable grid cloned from DRUM_PRESETS

    // FX & Performance
    filterFreq: 4200,
    filterQ: 1.4,
    reverbWet: 0.34,
    delayWet: 0.22,
    swing: 0.1,
    sidechain: true,
    humanize: true,
    hdSamples: true,
    vinylNoise: false,
    ambientTexture: "none", // none | rain | ocean | club
    textureVol: 0.35,
    scaleLock: false,

    // Playback runtime
    isPlaying: false,
    playMode: "loop", // "loop" | "song"
    currentStep: 0,
    activeBar: -1,
    songPlayhead: { sectionIdx: -1, barInSection: 0, stepInBar: 0, totalBars: 0, elapsedBars: 0 },
    snapshots: loadSnapshots(),

    // Motif & Full Song Arranger state
    motif: {
      steps: [...DEFAULT_MOTIF_STEPS],
      style: "bell",
      vol: 0.78,
      onInStudio: true,
      previewTransform: "original"
    },
    arrangement: JSON.parse(JSON.stringify(DEFAULT_ARRANGEMENT)),
    selectedSectionIdx: 0
  };

  // Hydrate persisted motif & arrangement
  (function hydrateSongMaker() {
    const saved = loadSongMaker();
    state.motif.steps = saved.motifSteps;
    state.motif.style = saved.motifStyle || "bell";
    state.motif.vol = saved.motifVol !== undefined ? saved.motifVol : 0.78;
    state.motif.onInStudio = saved.motifOnInStudio !== undefined ? saved.motifOnInStudio : true;
    state.arrangement = saved.arrangement;
  })();

  function rebuildSongsList() {
    const custom = loadCustomSongs().map((s) => ({ ...s, isCustom: true }));
    state.songs = [...SIXEYES.CuratedSongs, ...custom].map(hydrateSong);
  }

  function emit(reason = "update") {
    listeners.forEach((fn) => fn(state, reason));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function cloneDrumPreset(presetId) {
    const src = SIXEYES.Recipes.DRUM_PRESETS[presetId] || SIXEYES.Recipes.DRUM_PRESETS.disco;
    return {
      kick: [...src.kick],
      clap: [...src.clap],
      ch: [...src.ch],
      oh: [...src.oh]
    };
  }

  function loadSong(songId) {
    const song = state.songs.find((s) => s.id === songId) || state.songs[0];
    if (!song) return;
    const T = SIXEYES.Theory;

    state.currentSongId = song.id;
    state.bpm = song.bpm;
    state.rootPc = song.rootPc;
    state.modeId = song.modeId;
    state.chords = song.chords.map((c) => JSON.parse(JSON.stringify(c)));
    state.scaleMidi = T.buildScaleMidi(state.rootPc, state.modeId);
    state.cofIndex = T.getCofIndex(state.rootPc, state.modeId);
    state.inspectedBar = 0;

    state.stems.drums.style = song.stems.drums || "disco";
    state.stems.bass.style = song.stems.bass || "octave";
    state.stems.chords.style = song.stems.chords || "ep";
    state.stems.arp.style = song.stems.arp || "pluck";
    state.drumPattern = cloneDrumPreset(state.stems.drums.style);

    if (SIXEYES.Sampler) {
      SIXEYES.Sampler.preloadForCurrentSong();
    }

    emit("songLoaded");
  }

  function transposeToCofIndex(targetCofIdx) {
    const T = SIXEYES.Theory;
    const currentMajorPc = T.COF_MAJOR_PCS[state.cofIndex];
    const targetMajorPc = T.COF_MAJOR_PCS[targetCofIdx];
    const diff = ((targetMajorPc - currentMajorPc) % 12 + 12) % 12;
    if (diff === 0) return;

    state.rootPc = (state.rootPc + diff) % 12;
    state.chords = state.chords.map((ch) => {
      const tr = T.transposeChord(ch, diff);
      tr.roman = T.computeRoman(tr, state.rootPc, state.modeId);
      return tr;
    });
    state.scaleMidi = T.buildScaleMidi(state.rootPc, state.modeId);
    state.cofIndex = T.getCofIndex(state.rootPc, state.modeId);
    emit("transposed");
  }

  function setMode(modeId) {
    const T = SIXEYES.Theory;
    state.modeId = modeId;
    state.scaleMidi = T.buildScaleMidi(state.rootPc, state.modeId);
    state.cofIndex = T.getCofIndex(state.rootPc, state.modeId);
    state.chords.forEach((c) => {
      c.roman = T.computeRoman(c, state.rootPc, state.modeId);
    });
    emit("modeChanged");
  }

  function updateChordAt(barIdx, newChordObj) {
    const T = SIXEYES.Theory;
    newChordObj.roman = T.computeRoman(newChordObj, state.rootPc, state.modeId);
    state.chords[barIdx] = newChordObj;
    emit("chordUpdated");
  }

  function applyRecipe(recipe) {
    const T = SIXEYES.Theory;
    const parsed = recipe.chords.map((sym) => T.parseChordSymbol(sym));
    const keyInfo = T.detectKeyAndMode(parsed);
    state.bpm = recipe.bpm;
    state.rootPc = keyInfo.rootPc;
    state.modeId = keyInfo.modeId;
    state.chords = parsed.map((c) => {
      c.roman = T.computeRoman(c, keyInfo.rootPc, keyInfo.modeId);
      return c;
    });
    state.scaleMidi = T.buildScaleMidi(state.rootPc, state.modeId);
    state.cofIndex = T.getCofIndex(state.rootPc, state.modeId);
    state.stems.drums.style = recipe.drumPreset;
    state.stems.bass.style = recipe.bassStyle;
    state.stems.chords.style = recipe.chordStyle;
    state.stems.arp.style = recipe.arpStyle;
    state.drumPattern = cloneDrumPreset(recipe.drumPreset);
    emit("recipeApplied");
  }

  function addCustomSong(rawSong) {
    const custom = loadCustomSongs();
    const catalogNo = `USR-${String(custom.length + 1).padStart(2, "0")}`;
    const entry = {
      ...rawSong,
      id: "custom_" + Date.now(),
      catalogNo,
      isCustom: true
    };
    custom.unshift(entry);
    saveCustomSongs(custom);
    rebuildSongsList();
    loadSong(entry.id);
    return entry;
  }

  function deleteCustomSong(songId) {
    const custom = loadCustomSongs().filter((s) => s.id !== songId);
    saveCustomSongs(custom);
    rebuildSongsList();
    if (state.currentSongId === songId) {
      loadSong(state.songs[0].id);
    } else {
      emit("songsChanged");
    }
  }

  function saveCollageSnapshot(name) {
    const snap = {
      id: "snap_" + Date.now(),
      name: name || `Collage ${state.snapshots.length + 1}`,
      createdAt: new Date().toLocaleTimeString(),
      bpm: state.bpm,
      rootPc: state.rootPc,
      modeId: state.modeId,
      chordSymbols: state.chords.map((c) => c.name),
      stems: JSON.parse(JSON.stringify(state.stems)),
      drumPattern: JSON.parse(JSON.stringify(state.drumPattern)),
      filterFreq: state.filterFreq,
      delayWet: state.delayWet,
      swing: state.swing,
      sidechain: state.sidechain
    };
    state.snapshots.unshift(snap);
    if (state.snapshots.length > 12) state.snapshots.pop();
    saveSnapshots(state.snapshots);
    emit("snapshotsChanged");
    return snap;
  }

  function loadCollageSnapshot(snapId) {
    const snap = state.snapshots.find((s) => s.id === snapId);
    if (!snap) return;
    const T = SIXEYES.Theory;
    state.bpm = snap.bpm;
    state.rootPc = snap.rootPc;
    state.modeId = snap.modeId;
    state.chords = snap.chordSymbols.map((sym) => {
      const c = T.parseChordSymbol(sym);
      c.roman = T.computeRoman(c, state.rootPc, state.modeId);
      return c;
    });
    state.scaleMidi = T.buildScaleMidi(state.rootPc, state.modeId);
    state.cofIndex = T.getCofIndex(state.rootPc, state.modeId);
    state.stems = JSON.parse(JSON.stringify(snap.stems));
    state.drumPattern = JSON.parse(JSON.stringify(snap.drumPattern));
    state.filterFreq = snap.filterFreq;
    state.delayWet = snap.delayWet;
    state.swing = snap.swing;
    state.sidechain = snap.sidechain;
    emit("snapshotLoaded");
  }

  function deleteSnapshot(snapId) {
    state.snapshots = state.snapshots.filter((s) => s.id !== snapId);
    saveSnapshots(state.snapshots);
    emit("snapshotsChanged");
  }

  function exportLibraryJSON() {
    return JSON.stringify({
      app: "SIX_EYES_POLARISE_LAB",
      version: 2,
      exportedAt: new Date().toISOString(),
      customSongs: loadCustomSongs(),
      snapshots: state.snapshots,
      motif: state.motif,
      arrangement: state.arrangement
    }, null, 2);
  }

  function importLibraryJSON(jsonStr) {
    const data = JSON.parse(jsonStr);
    if (Array.isArray(data.customSongs)) {
      const existing = loadCustomSongs();
      const existingIds = new Set(existing.map((s) => s.id));
      const merged = [...data.customSongs.filter((s) => !existingIds.has(s.id)), ...existing];
      saveCustomSongs(merged);
    }
    if (Array.isArray(data.snapshots)) {
      state.snapshots = [...data.snapshots, ...state.snapshots].slice(0, 12);
      saveSnapshots(state.snapshots);
    }
    if (data.motif && Array.isArray(data.motif.steps)) {
      state.motif = { ...state.motif, ...data.motif };
    }
    if (Array.isArray(data.arrangement) && data.arrangement.length) {
      state.arrangement = data.arrangement;
    }
    saveSongMaker();
    rebuildSongsList();
    emit("songsChanged");
  }

  // Initialize
  rebuildSongsList();
  loadSong("fkj");

  SIXEYES.Store = {
    state,
    subscribe,
    emit,
    loadSong,
    cloneDrumPreset,
    transposeToCofIndex,
    setMode,
    updateChordAt,
    applyRecipe,
    addCustomSong,
    deleteCustomSong,
    saveCollageSnapshot,
    loadCollageSnapshot,
    deleteSnapshot,
    saveSongMaker,
    exportLibraryJSON,
    importLibraryJSON
  };
})(window);
