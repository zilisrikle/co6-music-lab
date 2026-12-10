/* ==========================================================================
   SIX EYES // Reactive Application Store + LocalStorage Persistence
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const STORAGE_SONGS_KEY = "sixeyes_custom_songs_v1";
  const STORAGE_SNAPS_KEY = "sixeyes_collage_snapshots_v1";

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
    filterFreq: 3400,
    filterQ: 1.5,
    delayWet: 0.22,
    swing: 0.08,
    sidechain: true,
    vinylNoise: false,
    scaleLock: false,

    // Playback runtime
    isPlaying: false,
    currentStep: 0,
    activeBar: -1,
    snapshots: loadSnapshots()
  };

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
      version: 1,
      exportedAt: new Date().toISOString(),
      customSongs: loadCustomSongs(),
      snapshots: state.snapshots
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
    exportLibraryJSON,
    importLibraryJSON
  };
})(window);
