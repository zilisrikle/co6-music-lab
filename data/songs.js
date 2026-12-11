/* ==========================================================================
   SIX EYES // Curated Extensible Song Catalog (12 Signature Artists)
   FKJ · Nicolas Jaar · Purple Disco Machine · Fred again.. · 坂本龙一 · Brian Eno
   HVOB · Glass Animals · YMO · 陈奕迅 · 顾忠山 · Bad Bunny
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const CURATED_SONGS = [
    {
      id: "fkj",
      catalogNo: "No-001",
      title: "Ylang Ylang / Tadow",
      artist: "FKJ (French Kiwi Juice)",
      genre: "JAZZ/NEO-SOUL",
      bpm: 96,
      rootPc: 0, // C
      modeId: "ionian",
      chordSymbols: ["Fmaj9", "Em7", "Dm9", "Cmaj9"],
      stems: { drums: "neojazz", bass: "uprightBass", chords: "ep", arp: "vibraphone" },
      analysis: {
        headline: "FKJ — 丝绒法式 Neo-Soul 级进律动拆解",
        modeText: "核心调式：<b>C 自然大调（全白键九和弦延伸）</b>。FKJ 极度擅长用 <b>Maj9 / m9</b> 把最普通的白键和弦打磨出绸缎般的法式松弛感，几乎听不到尖锐的不协和。",
        progressionText: "和弦进行 <code>Fmaj9 → Em7 → Dm9 → Cmaj9</code>（IVmaj9 → iii7 → ii9 → Imaj9），根音一路平滑下行，配微摇摆 Neo-Jazz 鼓点与温暖 Suitcase 电钢。",
        tags: ["C Major", "96 BPM", "九和弦丝绒色彩", "法式 Neo-Soul"]
      }
    },
    {
      id: "nicolasJaar",
      catalogNo: "No-002",
      title: "Mi Mujer",
      artist: "Nicolas Jaar",
      genre: "ELECTRONIC",
      bpm: 104,
      rootPc: 0, // C minor
      modeId: "aeolian",
      chordSymbols: ["Cm9", "Abmaj7", "Fm9", "G7sus4"],
      stems: { drums: "minimal", bass: "warmSub", chords: "mellotron", arp: "mellotronFlute" },
      analysis: {
        headline: 'NICOLAS JAAR — "MI MUJER" 慢速催眠电子解构',
        modeText: "核心调式：<b>C 自然小调（3 个降号 Bb, Eb, Ab）</b>。Nicolas Jaar 的标志是将舞曲降速至 <b>104 BPM</b>，在大量留白空间中用克制的低频与暗色调和弦制造电影级张力。",
        progressionText: "和弦进行 <code>Cm9 → Abmaj7 → Fm9 → G7sus4</code>（i9 → bVImaj7 → iv9 → V7sus4），末尾用 <b>G7sus4</b> 悬停而不强行解决，营造无尽回旋感。",
        tags: ["C Minor", "104 BPM", "Leftfield Microhouse", "极简留白"]
      }
    },
    {
      id: "pdm",
      catalogNo: "No-003",
      title: "Nu-Disco Funk",
      artist: "Purple Disco Machine",
      genre: "DISCO/HOUSE",
      bpm: 120,
      rootPc: 2, // D
      modeId: "dorian",
      chordSymbols: ["Dm7", "G9", "Cmaj7", "A7sus4"],
      stems: { drums: "disco", bass: "slap", chords: "ep", arp: "vibraphone" },
      analysis: {
        headline: "PURPLE DISCO MACHINE — NU-DISCO 风格拆解",
        modeText: "核心调式：<b>D 多利亚调式（D Dorian）</b>，全白键即可弹出高级复古放克味。把自然小调第 6 级（Bb）升高为还原 B，瞬间扫除苦情、注入迪斯科光泽。",
        progressionText: "和弦进行 <code>Dm7 → G9 → Cmaj7 → A7sus4</code>，利用七音与九音丝滑连接，搭配标志性反拍<b>八度跳跃贝斯</b>。",
        tags: ["D Dorian", "120 BPM", "全白键神调", "八度放克贝斯"]
      }
    },
    {
      id: "fredAgain",
      catalogNo: "No-004",
      title: "Delilah (pull me out of this)",
      artist: "Fred again..",
      genre: "DISCO/HOUSE",
      bpm: 134,
      rootPc: 6, // F#m
      modeId: "aeolian",
      chordSymbols: ["F#m9", "Dmaj7", "Aadd9", "E6"],
      stems: { drums: "uk90", bass: "fingerBass", chords: "cp80", arp: "harp" },
      analysis: {
        headline: 'FRED AGAIN.. — "DELILAH" 情绪碎拍舞池公式',
        modeText: "核心调式：<b>F# 自然小调 / A 关系大调</b>（134 BPM）。Fred again.. 最动人的是把极私密的心碎钢琴和弦（add9 / maj7）直接推进高速 UK House 抽吸律动里。",
        progressionText: "经典情绪四和弦 <code>F#m9 → Dmaj7 → Aadd9 → E6</code>（i → bVI → bIII → bVII），在忧伤与狂喜之间精准踩在泪点上。",
        tags: ["F# Minor", "134 BPM", "Stutter House", "情绪钢琴"]
      }
    },
    {
      id: "sakamoto",
      catalogNo: "No-005",
      title: "Merry Christmas Mr. Lawrence",
      artist: "坂本龙一 (Ryuichi Sakamoto)",
      genre: "AMBIENT/OST",
      bpm: 84,
      rootPc: 9, // A minor
      modeId: "aeolian",
      chordSymbols: ["Fmaj7", "G6", "Em7", "Am9"],
      stems: { drums: "ambient", bass: "uprightBass", chords: "grand", arp: "bell" },
      analysis: {
        headline: '坂本龙一 — "圣诞快乐，劳伦斯先生" 东方印象派和声',
        modeText: "核心调式：<b>A 自然小调与东方五声交织</b>。教授巧妙地避免传统西方古典的 V7→I 强终止，而是用大量 <b>六度、七度与九度悬浮音</b> 构建晶莹剔透、带着冬日雪景般克制的东方诗意。",
        progressionText: "标志性循环 <code>Fmaj7 → G6 → Em7 → Am9</code>，用温暖的<b>毡音钢琴（Felt Piano）</b>配玻璃钟声泛音，极其治愈放松。",
        tags: ["A Minor", "84 BPM", "印象派悬浮和声", "毡音钢琴"]
      }
    },
    {
      id: "brianEno",
      catalogNo: "No-006",
      title: "Music for Airports (1/1)",
      artist: "Brian Eno",
      genre: "AMBIENT/OST",
      bpm: 72,
      rootPc: 8, // Ab major
      modeId: "ionian",
      chordSymbols: ["Abmaj7", "Dbmaj9", "Fm9", "Ebmaj7"],
      stems: { drums: "ambient", bass: "warmSub", chords: "mellotron", arp: "harp" },
      analysis: {
        headline: 'BRIAN ENO — "机场音乐 1/1" 生成氛围美学',
        modeText: "核心调式：<b>Ab 自然大调（4 个降号，温暖绒毛质感）</b>。氛围音乐之父 Brian Eno 提出「音乐应像空气和光线一样可被忽视也可被深听」，因此节奏极度弱化，让大七/大九和弦在空间延迟中自然呼吸。",
        progressionText: "失重循环 <code>Abmaj7 → Dbmaj9 → Fm9 → Ebmaj7</code>，建议调高顶部的<b>空间回声（Delay）</b>并关闭鼓组，瞬间进入冥想状态。",
        tags: ["Ab Major", "72 BPM", "Generative Ambient", "极光长音空间"]
      }
    },
    {
      id: "hvob",
      catalogNo: "No-007",
      title: "Azrael",
      artist: "HVOB",
      genre: "ELECTRONIC",
      bpm: 122,
      rootPc: 0, // C minor
      modeId: "aeolian",
      chordSymbols: ["Cm9", "Bb6", "Abmaj7", "Gm7"],
      stems: { drums: "minimal", bass: "rolling", chords: "pad", arp: "marimba" },
      analysis: {
        headline: 'HVOB — "AZRAEL" 维也纳极简暗黑旋律电子',
        modeText: "核心调式：<b>C 自然小调</b>（122 BPM）。奥地利双人组 HVOB 以冷静克制的北欧/维也纳极简美学著称：极度干净的 909 脉冲鼓，包裹着迷雾般层层推进的小调下行和弦。",
        progressionText: "催眠下行 <code>Cm9 → Bb6 → Abmaj7 → Gm7</code>（i → bVII → bVI → v），用 <b>XY 极光滤波画布</b> 缓缓推开低通截止频率最带感！",
        tags: ["C Minor", "122 BPM", "Melodic Minimal", "小调阶梯下行"]
      }
    },
    {
      id: "glassAnimals",
      catalogNo: "No-008",
      title: "Gooey",
      artist: "Glass Animals",
      genre: "INDIE/POP",
      bpm: 94,
      rootPc: 6, // F#m
      modeId: "aeolian",
      chordSymbols: ["F#m7", "E6", "Dmaj7", "C#m7"],
      stems: { drums: "lofi", bass: "fingerBass", chords: "lofiKeys", arp: "marimba" },
      analysis: {
        headline: 'GLASS ANIMALS — "GOOEY" 热带迷幻磁带律动',
        modeText: "核心调式：<b>F# 自然小调</b>（94 BPM）。微醺晃动的磁带失谐键盘（Lo-fi Detuned Keys）与热带丛林般的慵懒切分贝斯，构成 Glass Animals 标志性的迷幻果冻质感。",
        progressionText: "迷幻下行 <code>F#m7 → E6 → Dmaj7 → C#m7</code>（i7 → bVII6 → bVImaj7 → v7），开启顶部的 <b>VINYL 黑胶底噪</b> 味道更正！",
        tags: ["F# Minor", "94 BPM", "Psychedelic Indie", "磁带微醺键"]
      }
    },
    {
      id: "ymo",
      catalogNo: "No-009",
      title: "Tong Poo (东风)",
      artist: "YMO (Yellow Magic Orchestra)",
      genre: "ELECTRONIC",
      bpm: 128,
      rootPc: 4, // E minor
      modeId: "dorian",
      chordSymbols: ["Cmaj7", "D9", "Bm7", "Em9"],
      stems: { drums: "synthpop", bass: "slap", chords: "cp80", arp: "bell" },
      analysis: {
        headline: 'YMO — "TONG POO (东风)" 东京合成器流行先驱',
        modeText: "核心调式：<b>E 小调 / 多利亚融合</b>（128 BPM）。坂本龙一、细野晴臣与高桥幸宏将东方五声旋律嫁接到爵士融合和弦与 80 年代模拟合成器律动上，奠定了整个亚洲电子流行美学。",
        progressionText: "灵动循环 <code>Cmaj7 → D9 → Bm7 → Em9</code>（bVImaj7 → bVII9 → v7 → i9），弹性拨弦与跳跃 Slap 合成贝斯充满未来复古趣味。",
        tags: ["E Dorian/Min", "128 BPM", "Tokyo Synth-Pop", "模拟合成放克"]
      }
    },
    {
      id: "eason",
      catalogNo: "No-010",
      title: "富士山下",
      artist: "陈奕迅 (Eason Chan)",
      genre: "INDIE/POP",
      bpm: 82,
      rootPc: 5, // F major
      modeId: "ionian",
      chordSymbols: ["Fmaj7", "C/E", "Dm9", "Bbmaj7"],
      stems: { drums: "pop", bass: "uprightBass", chords: "grand", arp: "nylonGuitar" },
      analysis: {
        headline: '陈奕迅 — "富士山下" 港乐黄金下行低音线',
        modeText: "核心调式：<b>F 自然大调</b>（82 BPM，温柔 1 降号 Bb）。港乐最抓心的编曲密码之一就是<b>转位斜杠和弦（C/E）</b>：让贝斯低音从 F → E → D → Bb 如台阶般缓缓流淌，温柔又克制地戳中泪点。",
        progressionText: "和弦进行 <code>Fmaj7 → C/E → Dm9 → Bbmaj7</code>（Imaj7 → V/3 → vi9 → IVmaj7），试试点击「02 乐理 X-RAY」看 C/E 的低音秘密。",
        tags: ["F Major", "82 BPM", "斜杠转位低音", "经典港乐叙事"]
      }
    },
    {
      id: "lawrenceKu",
      catalogNo: "No-011",
      title: "Red Groove Fusion",
      artist: "顾忠山 (Lawrence Ku)",
      genre: "JAZZ/NEO-SOUL",
      bpm: 106,
      rootPc: 4, // E dorian
      modeId: "dorian",
      chordSymbols: ["Em9", "A13", "Cmaj9", "B7#9"],
      stems: { drums: "neojazz", bass: "slap", chords: "jazzGuitar", arp: "vibraphone" },
      analysis: {
        headline: "顾忠山 & 红节奏 — 现代融合爵士放克和声解构",
        modeText: "核心调式：<b>E 多利亚（E Dorian）融合爵士</b>（106 BPM）。核心魅力在于 <b>A13（大六/十三音明亮律动）</b> 与末尾极具布鲁斯张力的 <b>B7#9（Hendrix 增九属和弦）</b> 强力拉回主和弦 Em9。",
        progressionText: "高阶爵士进行 <code>Em9 → A13 → Cmaj9 → B7#9</code>（i9 → IV13 → bVImaj9 → V7#9），律动紧凑又极其丝滑高级。",
        tags: ["E Dorian", "106 BPM", "13音 / #9 爵士张力", "红节奏 Fusion"]
      }
    },
    {
      id: "badBunny",
      catalogNo: "No-012",
      title: "Dákiti",
      artist: "Bad Bunny",
      genre: "LATIN/URBANO",
      bpm: 109,
      rootPc: 4, // E minor
      modeId: "aeolian",
      chordSymbols: ["Em9", "Cmaj7", "D6", "Bm7"],
      stems: { drums: "dembow", bass: "warmSub", chords: "pad", arp: "nylonGuitar" },
      analysis: {
        headline: 'BAD BUNNY — "DÁKITI" 赛博迷幻拉丁雷鬼顿',
        modeText: "核心调式：<b>E 自然小调</b>（109 BPM）。Bad Bunny 颠覆传统拉丁舞曲的秘密是把 <b>Synthwave 迷幻合成器长音</b> 直接套在标志性 <b>Dembow（咚-哒-咚-哒）切分鼓点</b> 上，慵懒又上头。",
        progressionText: "午夜循环 <code>Em9 → Cmaj7 → D6 → Bm7</code>（i9 → bVImaj7 → bVII6 → v7），可以在下方 16 步鼓机里直接看到 Dembow 的切分秘诀！",
        tags: ["E Minor", "109 BPM", "Dembow 雷鬼顿", "迷幻合成长音"]
      }
    }
  ];

  SIXEYES.CuratedSongs = CURATED_SONGS;
})(window);
