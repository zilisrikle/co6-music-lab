/* ==========================================================================
   SIX EYES // Extensible Recipes, Drum Grooves & Synth Presets
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  // 16-step drum patterns: each track has 16 booleans (0..15)
  const DRUM_PRESETS = {
    disco: {
      name: "Nu-Disco 四四拍切分",
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [1,0,0,1, 1,0,0,1, 1,0,0,1, 1,0,1,0],
      oh:    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0]
    },
    uk90: {
      name: "Fred again.. / UK Stutter House",
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      ch:    [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1],
      oh:    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0]
    },
    minimal: {
      name: "HVOB / Nicolas Jaar 极简脉冲",
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      clap:  [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0]
    },
    ambient: {
      name: "Ambient / 坂本龙一 极轻呼吸感",
      kick:  [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      clap:  [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      ch:    [0,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0]
    },
    neojazz: {
      name: "FKJ / 顾忠山 Neo-Jazz Pocket",
      kick:  [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0]
    },
    dembow: {
      name: "Bad Bunny 雷鬼顿 Dembow",
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      clap:  [0,0,0,1, 0,0,1,0, 0,0,0,1, 0,0,1,0],
      ch:    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0]
    },
    synthpop: {
      name: "YMO 80s 东京合成器流行",
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      oh:    [0,0,1,0, 0,0,0,0, 0,0,1,0, 0,0,0,0]
    },
    lofi: {
      name: "Glass Animals 迷幻慵懒",
      kick:  [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1]
    },
    pop: {
      name: "港乐抒情 8-Beat",
      kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      ch:    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      oh:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0]
    }
  };

  // Curated Vibe Chord Alchemy Recipes
  const CHORD_RECIPES = [
    {
      id: "fkjVelvet",
      title: "FKJ 丝绒爵士下行 (IV-iii-ii-I)",
      tag: "NEO-SOUL / FKJ",
      bpm: 96,
      chords: ["Fmaj9", "Em7", "Dm9", "Cmaj9"],
      drumPreset: "neojazz",
      bassStyle: "warmSub",
      chordStyle: "ep",
      arpStyle: "shimmer",
      desc: "全员大九/小九顺阶缓缓滑落，像午后法式公寓里阳光洒在 Rhodes 电钢琴上的慵懒松弛。"
    },
    {
      id: "enoDrift",
      title: "Brian Eno 机场云层漂浮",
      tag: "AMBIENT / DRIFT",
      bpm: 74,
      chords: ["Abmaj7", "Dbmaj9", "Fm9", "Ebmaj7"],
      drumPreset: "ambient",
      bassStyle: "warmSub",
      chordStyle: "feltPiano",
      arpStyle: "shimmer",
      desc: "极慢速呼吸感与大七/大九长音绒毯，没有压迫性的属七解决，只有失重漂浮的极光空间。"
    },
    {
      id: "hvobMist",
      title: "HVOB / Jaar 午夜极简迷雾",
      tag: "MINIMAL / ELECTRONICA",
      bpm: 118,
      chords: ["Cm9", "Bb6", "Abmaj7", "Gm7"],
      drumPreset: "minimal",
      bassStyle: "rolling",
      chordStyle: "pad",
      arpStyle: "pluck",
      desc: "小调下行四连环叠加深潜滚动 Sub-Bass，克制冷静却暗藏极强的催眠律动。"
    },
    {
      id: "kuFusion",
      title: "顾忠山 都会爵士融合 (ii-V13-I)",
      tag: "JAZZ FUSION / FUNK",
      bpm: 106,
      chords: ["Em9", "A13", "Cmaj9", "B7#9"],
      drumPreset: "neojazz",
      bassStyle: "slap",
      chordStyle: "clav",
      arpStyle: "pluck",
      desc: "A13 与 B7#9 两个高阶延伸属和弦带来高级都会爵士张力，瞬间激活律动神经。"
    },
    {
      id: "badBunnyNocturne",
      title: "Bad Bunny 霓虹拉丁午夜",
      tag: "LATIN / DEMBOW",
      bpm: 108,
      chords: ["Em9", "Cmaj7", "D6", "Bm7"],
      drumPreset: "dembow",
      bassStyle: "warmSub",
      chordStyle: "pad",
      arpStyle: "bell",
      desc: "标志性 Dembow 切分鼓点包裹着忧郁迷幻的合成器长音，热带海风与赛博夜色并存。"
    },
    {
      id: "roseGrayRave",
      title: "Fred again.. / Rose Gray 舞池狂喜",
      tag: "UK HOUSE / EUPHORIC",
      bpm: 132,
      chords: ["F#m9", "Dmaj7", "Aadd9", "E6"],
      drumPreset: "uk90",
      bassStyle: "rolling",
      chordStyle: "ravePiano",
      arpStyle: "acid",
      desc: "心碎又充满希望的 UK 情绪钢琴进行，配合四四拍 Sidechain 抽吸瞬间释放多巴胺。"
    }
  ];

  const STEM_OPTIONS = {
    drums: [
      { id: "disco", label: "Nu-Disco 四四拍切分" },
      { id: "uk90", label: "Fred again.. / UK House" },
      { id: "minimal", label: "HVOB / Jaar 极简脉冲" },
      { id: "ambient", label: "Ambient / 坂本龙一 呼吸感" },
      { id: "neojazz", label: "FKJ / 顾忠山 Neo-Jazz" },
      { id: "dembow", label: "Bad Bunny 雷鬼顿 Dembow" },
      { id: "synthpop", label: "YMO 80s 合成器流行" },
      { id: "lofi", label: "Glass Animals 迷幻慵懒" },
      { id: "pop", label: "港乐抒情 8-Beat" }
    ],
    bass: [
      { id: "octave", label: "PDM 八度跳跃放克贝斯" },
      { id: "rolling", label: "UK House / HVOB 16分滚动 Sub" },
      { id: "slap", label: "YMO / 顾忠山 切分 Slap Synth" },
      { id: "acidBass", label: "TB-303 酸味共鸣低音" },
      { id: "warmSub", label: "FKJ / Eno / Bad Bunny 丝绒 Sub" }
    ],
    chords: [
      { id: "ep", label: "FKJ 温暖 Suitcase 电钢琴" },
      { id: "feltPiano", label: "坂本龙一 柔焦毡音钢琴 Felt" },
      { id: "pad", label: "Brian Eno / HVOB 极光长音 Pad" },
      { id: "ravePiano", label: "Fred again.. 狂喜情绪钢琴" },
      { id: "clav", label: "YMO / 顾忠山 弹性拨弦 Clav" },
      { id: "lofiKeys", label: "Glass Animals 失谐磁带键" }
    ],
    arp: [
      { id: "shimmer", label: "Polarise 极光泛音碎星" },
      { id: "bell", label: "坂本龙一 / YMO 玻璃钟声" },
      { id: "pluck", label: "Melodic 梦幻双八度跳音" },
      { id: "acid", label: "303 共鸣酸味 16分琶音" }
    ]
  };

  SIXEYES.Recipes = {
    DRUM_PRESETS,
    CHORD_RECIPES,
    STEM_OPTIONS
  };
})(window);
