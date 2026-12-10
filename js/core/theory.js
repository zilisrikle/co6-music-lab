/* ==========================================================================
   SIX EYES // Core Music Theory Engine
   Chord parser, key/mode detector, transposer, Roman numeral analyzer, alchemy
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const NOTE_SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTE_FLATS  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  const NOTE_TO_PC = {
    C: 0, "B#": 0,
    "C#": 1, Db: 1,
    D: 2,
    "D#": 3, Eb: 3,
    E: 4, Fb: 4,
    F: 5, "E#": 5,
    "F#": 6, Gb: 6,
    G: 7,
    "G#": 8, Ab: 8,
    A: 9,
    "A#": 10, Bb: 10,
    B: 11, Cb: 11
  };

  // Circle of Fifths order (Major tonic PCs)
  const COF_MAJORS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
  const COF_MINORS = ["Am", "Em", "Bm", "F#m", "C#m", "G#m", "Ebm", "Bbm", "Fm", "Cm", "Gm", "Dm"];
  const COF_MAJOR_PCS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

  const MODES = {
    ionian: {
      id: "ionian",
      name: "大调 Ionian",
      vibe: "明亮 · 流行 · 治愈",
      intervals: [0, 2, 4, 5, 7, 9, 11],
      desc: "自然大调音阶，稳定、明亮、充满希望感，是流行与舞池高潮段落的核心基础。"
    },
    dorian: {
      id: "dorian",
      name: "多利亚 Dorian",
      vibe: "放克 · Disco · 高级微醺",
      intervals: [0, 2, 3, 5, 7, 9, 10],
      desc: "把自然小调第 6 级升高半音（大六度），消除苦情，瞬间注入 Nu-Disco、Funk 与法式电音的时髦律动。"
    },
    aeolian: {
      id: "aeolian",
      name: "自然小调 Aeolian",
      vibe: "深邃 · 怀旧 · 情绪张力",
      intervals: [0, 2, 3, 5, 7, 8, 10],
      desc: "经典自然小调，自带深沉叙事与 90s UK Deep House / 抒情流行的高浓度情感色彩。"
    },
    lydian: {
      id: "lydian",
      name: "利底亚 Lydian",
      vibe: "梦幻 · 失重 · 电影感",
      intervals: [0, 2, 4, 6, 7, 9, 11],
      desc: "在大调基础上将第 4 级升高半音（#4），带来漂浮、科幻、透明的未来主义空间感。"
    },
    mixolydian: {
      id: "mixolydian",
      name: "混合利底亚 Mixolydian",
      vibe: "复古 · 律动 · 阳光摇滚",
      intervals: [0, 2, 4, 5, 7, 9, 10],
      desc: "在大调中降第 7 音（b7），自带布鲁斯与复古迪斯科的松弛推进力。"
    },
    phrygian: {
      id: "phrygian",
      name: "弗里吉亚 Phrygian",
      vibe: "暗黑 · 赛博 · 异域神秘",
      intervals: [0, 1, 3, 5, 7, 8, 10],
      desc: "标志性的小二度半音（b2）制造强烈暗黑压迫感与赛博俱乐部氛围。"
    }
  };

  const CHORD_FORMULAS = [
    { suffix: "maj13", intervals: [0, 4, 7, 11, 14, 21], quality: "maj7", color: "华丽爵士大十三" },
    { suffix: "maj9",  intervals: [0, 4, 7, 11, 14],     quality: "maj7", color: "梦幻日系大九" },
    { suffix: "maj7",  intervals: [0, 4, 7, 11],         quality: "maj7", color: "透明温柔大七" },
    { suffix: "m11",   intervals: [0, 3, 7, 10, 14, 17], quality: "m7",   color: "深邃灵魂小十一" },
    { suffix: "m9",    intervals: [0, 3, 7, 10, 14],     quality: "m7",   color: "高级微醺小九" },
    { suffix: "m7b5",  intervals: [0, 3, 6, 10],         quality: "dim",  color: "半减七悬疑色彩" },
    { suffix: "m7",    intervals: [0, 3, 7, 10],         quality: "m7",   color: "丝滑放克小七" },
    { suffix: "m6",    intervals: [0, 3, 7, 9],          quality: "m7",   color: "复古黑色电影小六" },
    { suffix: "madd9", intervals: [0, 3, 7, 14],         quality: "min",  color: "清冷加九小三" },
    { suffix: "7sus4", intervals: [0, 5, 7, 10],         quality: "dom",  color: "悬浮待解属七挂四" },
    { suffix: "7#9",   intervals: [0, 4, 7, 10, 15],     quality: "dom",  color: "布鲁斯/R&B张力增九" },
    { suffix: "13",    intervals: [0, 4, 7, 10, 14, 21], quality: "dom",  color: "都会放克属十三" },
    { suffix: "9",     intervals: [0, 4, 7, 10, 14],     quality: "dom",  color: "律动属九和弦" },
    { suffix: "7",     intervals: [0, 4, 7, 10],         quality: "dom",  color: "强烈指向属七" },
    { suffix: "sus4",  intervals: [0, 5, 7],             quality: "sus",  color: "开阔挂留四度" },
    { suffix: "sus2",  intervals: [0, 2, 7],             quality: "sus",  color: "空灵挂留二度" },
    { suffix: "add9",  intervals: [0, 4, 7, 14],         quality: "maj",  color: "清新流行加九" },
    { suffix: "dim7",  intervals: [0, 3, 6, 9],          quality: "dim",  color: "戏剧过渡减七" },
    { suffix: "dim",   intervals: [0, 3, 6],             quality: "dim",  color: "紧张减三和弦" },
    { suffix: "aug",   intervals: [0, 4, 8],             quality: "aug",  color: "迷幻增三和弦" },
    { suffix: "6",     intervals: [0, 4, 7, 9],          quality: "maj",  color: "90s 暖阳大六" },
    { suffix: "m",     intervals: [0, 3, 7],             quality: "min",  color: "经典自然小三" },
    { suffix: "",      intervals: [0, 4, 7],             quality: "maj",  color: "纯粹明亮大三" }
  ];

  const INTERVAL_LABELS = {
    0: "根音 R",
    1: "小二度 b2",
    2: "大二度 2",
    3: "小三度 b3",
    4: "大三度 3",
    5: "纯四度 4",
    6: "增四/减五 b5",
    7: "纯五度 5",
    8: "小六度 b6",
    9: "大六度 6",
    10: "小七度 b7",
    11: "大七度 7",
    14: "大九度 9",
    15: "增九度 #9",
    17: "十一度 11",
    21: "十三度 13"
  };

  function pcToName(pc, preferFlat = false) {
    const idx = ((pc % 12) + 12) % 12;
    return preferFlat ? NOTE_FLATS[idx] : NOTE_SHARPS[idx];
  }

  function nameToPc(name) {
    if (!name) return 0;
    const clean = name.trim().replace("♯", "#").replace("♭", "b");
    return NOTE_TO_PC[clean] !== undefined ? NOTE_TO_PC[clean] : 0;
  }

  function preferFlatsForRoot(rootStr) {
    return rootStr.includes("b") || ["F", "Bb", "Eb", "Ab", "Db", "Gb"].includes(rootStr);
  }

  /**
   * Parse any chord symbol string like "F#m7", "G9", "Cmaj7", "A7sus4", "Ebmaj9/G"
   */
  function parseChordSymbol(rawSymbol, baseOctave = 4) {
    const clean = (rawSymbol || "Cmaj7").trim().replace(/♯/g, "#").replace(/♭/g, "b");
    const match = clean.match(/^([A-Ga-g][#b]?)([^\/]*)(?:\/([A-Ga-g][#b]?))?$/);
    if (!match) {
      return parseChordSymbol("Cmaj7", baseOctave);
    }

    const rootStr = match[1][0].toUpperCase() + (match[1].slice(1) || "");
    const rawSuffix = (match[2] || "").replace(/^M(?=[79])/, "maj").replace(/^min/, "m");
    const slashStr = match[3] ? match[3][0].toUpperCase() + (match[3].slice(1) || "") : null;

    const rootPc = nameToPc(rootStr);
    const bassPc = slashStr ? nameToPc(slashStr) : rootPc;
    const useFlat = preferFlatsForRoot(rootStr);

    let formula = CHORD_FORMULAS.find((f) => f.suffix.toLowerCase() === rawSuffix.toLowerCase());
    if (!formula) {
      // Fuzzy fallback
      if (rawSuffix.includes("maj9")) formula = CHORD_FORMULAS.find((f) => f.suffix === "maj9");
      else if (rawSuffix.includes("maj7")) formula = CHORD_FORMULAS.find((f) => f.suffix === "maj7");
      else if (rawSuffix.includes("m9")) formula = CHORD_FORMULAS.find((f) => f.suffix === "m9");
      else if (rawSuffix.includes("m7")) formula = CHORD_FORMULAS.find((f) => f.suffix === "m7");
      else if (rawSuffix.includes("sus")) formula = CHORD_FORMULAS.find((f) => f.suffix === "7sus4");
      else if (rawSuffix.startsWith("m")) formula = CHORD_FORMULAS.find((f) => f.suffix === "m");
      else formula = CHORD_FORMULAS[CHORD_FORMULAS.length - 1];
    }

    // Keep MIDI voicing centered nicely between C4 (60) and G5 (79)
    let baseMidi = (baseOctave + 1) * 12 + rootPc; // C4 = 60
    if (baseMidi > 68) baseMidi -= 12;

    const midi = formula.intervals.map((iv) => {
      let note = baseMidi + iv;
      if (note > 82) note -= 12;
      return note;
    });
    // Sort ascending for clean voicing
    midi.sort((a, b) => a - b);

    // Bass note in octave 2 (MIDI 36-47)
    const bassMidi = 36 + bassPc;

    const notes = formula.intervals.map((iv) => pcToName(rootPc + iv, useFlat));
    const intervals = formula.intervals.map((iv) => ({
      semitones: iv,
      note: pcToName(rootPc + iv, useFlat),
      label: INTERVAL_LABELS[iv] || `+${iv}`
    }));

    return {
      name: rootStr + formula.suffix + (slashStr ? "/" + slashStr : ""),
      root: rootStr,
      rootPc,
      suffix: formula.suffix,
      quality: formula.quality,
      color: formula.color,
      bass: bassMidi,
      bassPc,
      midi,
      notes,
      intervals,
      roman: ""
    };
  }

  /**
   * Build 2-octave scale MIDI array (covering 57..84) for piano highlighting
   */
  function buildScaleMidi(rootPc, modeId = "ionian") {
    const mode = MODES[modeId] || MODES.ionian;
    const pcSet = new Set(mode.intervals.map((iv) => (rootPc + iv) % 12));
    const result = [];
    for (let m = 57; m <= 84; m++) {
      if (pcSet.has(m % 12)) result.push(m);
    }
    return result;
  }

  /**
   * Compute Circle of Fifths index (0..11) for a key & mode
   */
  function getCofIndex(rootPc, modeId = "ionian") {
    // Map relative major PC
    let relMajorPc = rootPc;
    if (modeId === "aeolian") relMajorPc = (rootPc + 3) % 12;
    else if (modeId === "dorian") relMajorPc = (rootPc + 10) % 12;
    else if (modeId === "mixolydian") relMajorPc = (rootPc + 5) % 12;
    else if (modeId === "lydian") relMajorPc = (rootPc + 7) % 12;
    else if (modeId === "phrygian") relMajorPc = (rootPc + 8) % 12;
    const idx = COF_MAJOR_PCS.indexOf(relMajorPc);
    return idx >= 0 ? idx : 0;
  }

  /**
   * Compute Roman numeral for a chord relative to a key rootPc & mode
   */
  function computeRoman(chord, keyRootPc, modeId = "ionian") {
    const diff = ((chord.rootPc - keyRootPc) % 12 + 12) % 12;
    const degMap = {
      0: "I", 1: "bII", 2: "II", 3: "bIII", 4: "III", 5: "IV",
      6: "#IV", 7: "V", 8: "bVI", 9: "VI", 10: "bVII", 11: "VII"
    };
    let numeral = degMap[diff] || "I";
    const isMinorLike = chord.quality === "min" || chord.quality === "m7" || chord.quality === "dim";
    if (isMinorLike) {
      numeral = numeral.replace(/[IV]+/g, (m) => m.toLowerCase());
    }
    let ext = "";
    if (chord.suffix.includes("maj9")) ext = "maj9";
    else if (chord.suffix.includes("maj7")) ext = "maj7";
    else if (chord.suffix.includes("9")) ext = "9";
    else if (chord.suffix.includes("7sus")) ext = "7sus4";
    else if (chord.suffix.includes("7")) ext = "7";
    else if (chord.suffix.includes("6")) ext = "6";
    else if (chord.suffix.includes("sus")) ext = "sus";
    else if (chord.suffix.includes("dim")) ext = "°";
    return numeral + ext;
  }

  /**
   * Auto-detect best matching Key & Mode from an array of parsed chords
   */
  function detectKeyAndMode(chords) {
    if (!chords || !chords.length) {
      return { rootPc: 0, modeId: "ionian", label: "C 大调 Ionian" };
    }

    const chordPcs = [];
    chords.forEach((c) => {
      c.midi.forEach((m) => chordPcs.push(m % 12));
    });

    const firstChord = chords[0];
    let best = { rootPc: firstChord.rootPc, modeId: "aeolian", score: -999 };
    const candidateModes = ["ionian", "aeolian", "dorian", "mixolydian", "lydian", "phrygian"];

    for (let root = 0; root < 12; root++) {
      for (const modeId of candidateModes) {
        const scaleSet = new Set(MODES[modeId].intervals.map((i) => (root + i) % 12));
        let score = 0;
        chordPcs.forEach((pc) => {
          score += scaleSet.has(pc) ? 2 : -3;
        });
        // Strong bonus if first chord root equals tonic
        if (firstChord.rootPc === root) {
          score += 5;
          const isFirstMinor = firstChord.quality === "min" || firstChord.quality === "m7";
          const isModeMinor = ["aeolian", "dorian", "phrygian"].includes(modeId);
          if (isFirstMinor === isModeMinor) score += 4;
        }
        // Slight preference for common modes
        if (modeId === "ionian" || modeId === "aeolian") score += 1.5;
        if (modeId === "dorian") score += 0.8;

        if (score > best.score) {
          best = { rootPc: root, modeId, score };
        }
      }
    }

    const rootName = pcToName(best.rootPc, [5, 10, 3, 8, 1].includes(best.rootPc));
    return {
      rootPc: best.rootPc,
      rootName,
      modeId: best.modeId,
      label: `${rootName} ${MODES[best.modeId].name}`
    };
  }

  /**
   * Parse freeform progression text like "Dm7 -> G9 -> Cmaj7 -> A7sus4" or "F#m7 Dmaj7 E6 C#m7"
   */
  function parseProgressionText(text) {
    const tokens = (text || "")
      .replace(/[→—–\-|,，;；\n]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 8);

    if (!tokens.length) {
      return ["Cmaj7", "Am7", "Fmaj7", "G7sus4"].map((s) => parseChordSymbol(s));
    }

    // Ensure 4 chords (loop or slice to 4 for 4-bar sequencer, keeping up to 4 cleanly)
    const normalized = [];
    for (let i = 0; i < 4; i++) {
      normalized.push(parseChordSymbol(tokens[i % tokens.length]));
    }
    return normalized;
  }

  /**
   * Transpose a chord object by N semitones
   */
  function transposeChord(chord, semitones) {
    const newRootPc = ((chord.rootPc + semitones) % 12 + 12) % 12;
    const useFlat = [5, 10, 3, 8, 1].includes(newRootPc);
    const newRootName = pcToName(newRootPc, useFlat);
    const slashMatch = chord.name.split("/");
    let newSymbol = newRootName + (chord.suffix || "");
    if (slashMatch[1]) {
      const newBassPc = ((chord.bassPc + semitones) % 12 + 12) % 12;
      newSymbol += "/" + pcToName(newBassPc, useFlat);
    }
    return parseChordSymbol(newSymbol);
  }

  /**
   * Chord Alchemy — 1-click musical transformations on a chord
   */
  function applyChordAlchemy(chord, action) {
    const root = chord.root;
    const isMinor = chord.quality === "min" || chord.quality === "m7";
    if (action === "add7") {
      return parseChordSymbol(isMinor ? `${root}m7` : `${root}maj7`);
    }
    if (action === "add9") {
      return parseChordSymbol(isMinor ? `${root}m9` : `${root}maj9`);
    }
    if (action === "sus4") {
      return parseChordSymbol(`${root}7sus4`);
    }
    if (action === "invert") {
      const cloned = JSON.parse(JSON.stringify(chord));
      if (cloned.midi.length >= 3) {
        const lowest = cloned.midi.shift();
        cloned.midi.push(lowest + 12);
        cloned.midi.sort((a, b) => a - b);
        if (cloned.midi[cloned.midi.length - 1] > 83) {
          cloned.midi = cloned.midi.map((m) => m - 12);
        }
      }
      return cloned;
    }
    if (action === "relativeSub") {
      // Substitute with relative minor (-3st) or relative major (+3st)
      const targetPc = isMinor ? (chord.rootPc + 3) % 12 : (chord.rootPc + 9) % 12;
      const targetRoot = pcToName(targetPc);
      return parseChordSymbol(isMinor ? `${targetRoot}maj7` : `${targetRoot}m7`);
    }
    return chord;
  }

  /**
   * Generate rich educational analysis HTML automatically for any custom/imported song
   */
  function generateAutoAnalysis(title, artist, bpm, keyInfo, chords) {
    const mode = MODES[keyInfo.modeId] || MODES.ionian;
    const progStr = chords.map((c) => c.name).join(" → ");
    const romanStr = chords.map((c) => c.roman || computeRoman(c, keyInfo.rootPc, keyInfo.modeId)).join(" → ");
    const has7th = chords.some((c) => /7|9|11|13/.test(c.suffix));
    const tensionTip = has7th
      ? "这套进行大量使用七和弦/延伸音（7/9音），让声部之间存在共同音留存，听感高级且丝滑。"
      : "以纯粹三和弦/六和弦为骨架，线条直白有力；你可以点击下方和弦的「+7音 / +9音」一键升级为爵士都会色彩。";

    return {
      headline: `${artist} — "${title}" 乐理基因解剖`,
      modeText: `自动判定核心调式为 <b>${keyInfo.label}</b>（${mode.vibe}）。${mode.desc}`,
      progressionText: `和弦进行 <code>${progStr}</code>，级数功能为 <code>${romanStr}</code>。${tensionTip}`,
      tags: [keyInfo.label, `${bpm} BPM`, mode.vibe.split("·")[0].trim(), has7th ? "延伸和弦织体" : "经典三和弦骨架"]
    };
  }

  SIXEYES.Theory = {
    NOTE_SHARPS,
    NOTE_FLATS,
    COF_MAJORS,
    COF_MINORS,
    COF_MAJOR_PCS,
    MODES,
    pcToName,
    nameToPc,
    parseChordSymbol,
    parseProgressionText,
    buildScaleMidi,
    getCofIndex,
    computeRoman,
    detectKeyAndMode,
    transposeChord,
    applyChordAlchemy,
    generateAutoAnalysis
  };
})(window);
