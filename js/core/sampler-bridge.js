/* ==========================================================================
   CO.6 // HD Real Sampled Instrument Bridge (Powered by smplr public CDN)
   Zero API Key · Automatic lazy-loading · Seamless routing into Studio FX Bus
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let smplrModule = null;
  let moduleLoadingPromise = null;
  let audioCtxRef = null;
  let chordDestRef = null;
  let bassDestRef = null;
  let leadDestRef = null;
  let drumDestRef = null;

  // Cache of loaded/loading instrument instances keyed by patchId
  const pool = new Map();
  const statusListeners = new Set();

  // Map our studio patch IDs to real smplr instruments!
  const PATCH_CATALOG = {
    // ---- CHORDS / KEYS ----
    grand:       { kind: "grand",       label: "施坦威三角钢琴 Splendid Grand", bus: "chords", vol: 95 },
    feltPiano:   { kind: "grand",       label: "柔焦施坦威钢琴 (Felt)",         bus: "chords", vol: 84 },
    ep:          { kind: "ep",          instrument: "WurlitzerEP200", label: "复古电钢 Wurlitzer EP200", bus: "chords", vol: 95 },
    cp80:        { kind: "ep",          instrument: "CP80",           label: "经典电三角钢琴 CP80",       bus: "chords", vol: 96 },
    ravePiano:   { kind: "ep",          instrument: "CP80",           label: "90s 舞池电钢 CP80",         bus: "chords", vol: 102 },
    lofiKeys:    { kind: "ep",          instrument: "PianetT",        label: "迷幻复古键 Pianet T",        bus: "chords", vol: 92 },
    mellotron:   { kind: "mellotron",   instrument: "MK2 VIOLINS",    label: "Mellotron 磁带弦乐",         bus: "chords", vol: 82 },
    pad:         { kind: "soundfont",   instrument: "pad_2_warm",     label: "极光温暖长音 Warm Pad",       bus: "chords", vol: 82 },
    jazzGuitar:  { kind: "soundfont",   instrument: "electric_guitar_jazz", label: "爵士空心电吉他",       bus: "chords", vol: 96 },
    clav:        { kind: "soundfont",   instrument: "clavinet",       label: "放克弹性 Clavinet",          bus: "chords", vol: 90 },

    // ---- BASS ----
    uprightBass: { kind: "soundfont",   instrument: "acoustic_bass",        label: "原声爵士贝斯 Upright", bus: "bass", vol: 105 },
    slap:        { kind: "soundfont",   instrument: "slap_bass_1",          label: "放克 Slap 电贝斯",     bus: "bass", vol: 102 },
    fingerBass:  { kind: "soundfont",   instrument: "electric_bass_finger", label: "温暖指弹电贝斯",       bus: "bass", vol: 105 },

    // ---- ARP & MOTIF LEAD ----
    vibraphone:     { kind: "soundfont", instrument: "vibraphone",             label: "爵士颤音琴 Vibraphone", bus: "lead", vol: 92 },
    marimba:        { kind: "soundfont", instrument: "marimba",                label: "温暖木琴 Marimba",      bus: "lead", vol: 96 },
    nylonGuitar:    { kind: "soundfont", instrument: "acoustic_guitar_nylon",  label: "古典尼龙吉他 Nylon",    bus: "lead", vol: 96 },
    harp:           { kind: "soundfont", instrument: "orchestral_harp",        label: "梦幻竖琴 Harp",         bus: "lead", vol: 92 },
    mellotronFlute: { kind: "mellotron", instrument: "MK2 FLUTE",              label: "Mellotron 磁带长笛",    bus: "lead", vol: 86 },
    bell:           { kind: "soundfont", instrument: "celesta",                label: "玻璃钢片琴 Celesta",     bus: "lead", vol: 90 },
    airyFlute:      { kind: "soundfont", instrument: "flute",                  label: "空灵呼吸长笛 Flute",     bus: "lead", vol: 84 },
    warmLead:       { kind: "soundfont", instrument: "electric_piano_1",       label: "Rhodes 丝绒主音",       bus: "lead", vol: 94 },
    pluckLead:      { kind: "soundfont", instrument: "kalimba",                label: "热带拇指琴 Kalimba",    bus: "lead", vol: 94 },

    // ---- REAL SAMPLED DRUM MACHINES ----
    drum_808:   { kind: "drum", instrument: "TR-808",        label: "Roland TR-808 真鼓机", bus: "drums", vol: 106 },
    drum_lm2:   { kind: "drum", instrument: "LM-2",          label: "LinnDrum LM-2 复古真鼓", bus: "drums", vol: 106 },
    drum_cr8000:{ kind: "drum", instrument: "Roland CR-8000",label: "Roland CR-8000 模拟鼓", bus: "drums", vol: 104 }
  };

  function emitStatus(text, ready = true) {
    statusListeners.forEach((fn) => fn({ text, ready }));
  }

  function onStatus(fn) {
    statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }

  async function loadSmplrLibrary() {
    if (smplrModule) return smplrModule;
    if (moduleLoadingPromise) return moduleLoadingPromise;

    emitStatus("正在连接 HD 真采样引擎...", false);
    moduleLoadingPromise = (async () => {
      const urls = [
        "https://cdn.jsdelivr.net/npm/smplr/+esm",
        "https://esm.sh/smplr"
      ];
      for (const url of urls) {
        try {
          const mod = await import(url);
          if (mod && (mod.SplendidGrandPiano || mod.Soundfont)) {
            smplrModule = mod;
            emitStatus("✦ HD 真采样引擎就绪", true);
            return mod;
          }
        } catch (err) {
          console.warn("smplr CDN fallback:", url, err);
        }
      }
      emitStatus("离线合成模式 (本地波形)", true);
      return null;
    })();
    return moduleLoadingPromise;
  }

  function instantiate(Ctor, ctx, opts) {
    try {
      return new Ctor(ctx, opts);
    } catch {
      return Ctor(ctx, opts);
    }
  }

  function initBuses(ctx, destinations) {
    audioCtxRef = ctx;
    chordDestRef = destinations.chords;
    bassDestRef = destinations.bass;
    leadDestRef = destinations.lead;
    drumDestRef = destinations.drums;
    // Start loading library immediately in background
    loadSmplrLibrary();
  }

  function getBusDestination(bus) {
    if (bus === "chords") return chordDestRef;
    if (bus === "bass") return bassDestRef;
    if (bus === "drums") return drumDestRef;
    return leadDestRef;
  }

  function resolveDrumNoteMap(inst) {
    const names = (typeof inst.getGroupNames === "function" ? inst.getGroupNames() : null)
      || (Array.isArray(inst.sampleNames) ? inst.sampleNames : [])
      || [];
    const pick = (patterns, fallback) => {
      for (const re of patterns) {
        const hit = names.find((n) => re.test(n));
        if (hit) return hit;
      }
      return fallback;
    };
    return {
      kick: pick([/^kick$/i, /kick/i, /^bd/i, /bass/i], "kick"),
      clap: pick([/^clap$/i, /clap/i, /^snare$/i, /snare/i, /^sd/i, /rim/i], "snare"),
      ch:   pick([/hihat-close/i, /closed/i, /ch/i, /hihat/i, /hh/i], "hihat-close"),
      oh:   pick([/hihat-open/i, /open/i, /oh/i, /cymbal/i, /ride/i], "hihat-open")
    };
  }

  /**
   * Ensure a patch is loaded (lazy-loaded once and cached forever).
   * Returns { ready: boolean, instance, drumMap? } synchronously so playback NEVER blocks!
   */
  function getInstrument(patchId) {
    if (!SIXEYES.Store.state.hdSamples) return null;
    const spec = PATCH_CATALOG[patchId];
    if (!spec || !audioCtxRef) return null;

    const existing = pool.get(patchId);
    if (existing) {
      return existing.ready ? existing : null;
    }

    // Trigger async load and return null for now (synth fallback covers the ~0.8s load time!)
    const entry = { ready: false, instance: null, drumMap: null };
    pool.set(patchId, entry);

    (async () => {
      const mod = await loadSmplrLibrary();
      if (!mod) {
        pool.delete(patchId);
        return;
      }

      emitStatus(`加载真采样：${spec.label}...`, false);
      const dest = getBusDestination(spec.bus) || audioCtxRef.destination;
      const opts = {
        destination: dest,
        volume: spec.vol || 95
      };

      let inst = null;
      try {
        if (spec.kind === "grand" && mod.SplendidGrandPiano) {
          inst = instantiate(mod.SplendidGrandPiano, audioCtxRef, opts);
        } else if (spec.kind === "ep" && mod.ElectricPiano) {
          inst = instantiate(mod.ElectricPiano, audioCtxRef, { ...opts, instrument: spec.instrument });
        } else if (spec.kind === "mellotron" && mod.Mellotron) {
          inst = instantiate(mod.Mellotron, audioCtxRef, { ...opts, instrument: spec.instrument });
        } else if (spec.kind === "drum" && mod.DrumMachine) {
          inst = instantiate(mod.DrumMachine, audioCtxRef, { ...opts, instrument: spec.instrument });
        } else if (mod.Soundfont) {
          inst = instantiate(mod.Soundfont, audioCtxRef, {
            ...opts,
            instrument: spec.instrument || "acoustic_grand_piano",
            kit: "MusyngKite"
          });
        }

        if (inst) {
          if (inst.load && typeof inst.load.then === "function") await inst.load;
          else if (inst.ready && typeof inst.ready.then === "function") await inst.ready;

          entry.instance = inst;
          if (spec.kind === "drum") {
            entry.drumMap = resolveDrumNoteMap(inst);
          }
          entry.ready = true;
          emitStatus(`✦ 真采样已就绪：${spec.label}`, true);
        }
      } catch (err) {
        console.warn("Failed loading smplr patch:", patchId, err);
        pool.delete(patchId);
        emitStatus("✦ HD 真采样引擎就绪", true);
      }
    })();

    return null;
  }

  function preloadForCurrentSong() {
    if (!audioCtxRef || !SIXEYES.Store.state.hdSamples) return;
    const st = SIXEYES.Store.state;
    const toWarm = [
      st.stems.chords.style,
      st.stems.bass.style,
      st.stems.arp.style,
      st.motif ? st.motif.style : null,
      getDrumKitIdForPreset(st.stems.drums.style)
    ].filter(Boolean);
    toWarm.forEach((id) => getInstrument(id));
  }

  function getDrumKitIdForPreset(drumStyle) {
    if (["disco", "citypop", "synthpop", "pop"].includes(drumStyle)) return "drum_lm2";
    if (["minimal", "ambient", "neojazz"].includes(drumStyle)) return "drum_cr8000";
    return "drum_808"; // uk90, dembow, lofi, garage
  }

  function playNote(patchId, midi, time, duration = 0.6, velocity = 92) {
    const entry = getInstrument(patchId);
    if (!entry || !entry.instance) return false;
    try {
      entry.instance.start({
        note: Math.max(24, Math.min(108, Math.round(midi))),
        time,
        duration,
        velocity: Math.max(15, Math.min(127, Math.round(velocity)))
      });
      return true;
    } catch {
      return false;
    }
  }

  function playDrumHit(drumStyle, piece, time, velocity = 96) {
    const kitId = getDrumKitIdForPreset(drumStyle);
    const entry = getInstrument(kitId);
    if (!entry || !entry.instance || !entry.drumMap) return false;
    const noteName = entry.drumMap[piece];
    if (!noteName) return false;
    try {
      entry.instance.start({
        note: noteName,
        time,
        velocity: Math.max(20, Math.min(127, Math.round(velocity)))
      });
      return true;
    } catch {
      return false;
    }
  }

  SIXEYES.Sampler = {
    PATCH_CATALOG,
    initBuses,
    onStatus,
    getInstrument,
    preloadForCurrentSong,
    playNote,
    playDrumHit
  };
})(window);
