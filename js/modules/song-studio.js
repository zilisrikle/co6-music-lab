/* ==========================================================================
   SIX EYES / CO.6 // Full Song Production & Motif Development Studio
   16-Step Scale-Locked Motif Piano Roll + Classical/Electronic Motif Transforms
   + Visual Multi-Section Full Song Arranger + Filter Automation + Full Export
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const MOTIF_PRESETS = {
    sakamoto: {
      name: "坂本五声钩子",
      style: "bell",
      steps: [4, null, 2, null, 4, null, 6, null, 4, null, 2, null, 0, null, null, null]
    },
    fkj: {
      name: "FKJ 丝滑律动",
      style: "warmLead",
      steps: [0, null, 2, 4, null, 5, 4, null, 2, null, 4, null, 1, null, 0, null]
    },
    club: {
      name: "舞池洗脑切分",
      style: "pluckLead",
      steps: [0, null, null, 2, null, null, 4, null, 5, null, 4, null, 2, null, 4, null]
    },
    eno: {
      name: "Eno 呼吸留白",
      style: "airyFlute",
      steps: [4, null, null, null, null, null, 6, null, null, null, 2, null, null, null, null, null]
    }
  };

  const MOTIF_TRANSFORMS = [
    { id: "original",   label: "原形 Original", desc: "保持你创作的原始动机轮廓" },
    { id: "seqUp",      label: "上行模进 ↑",    desc: "沿当前调式整体升高两级，制造情绪推升" },
    { id: "seqDown",    label: "下行模进 ↓",    desc: "沿当前调式整体下降一级，带来温柔回落" },
    { id: "invert",     label: "旋律倒影 Invert", desc: "把旋律上下镜像翻转（古典作曲经典手法）" },
    { id: "retrograde", label: "逆行倒放 Retro", desc: "把 16 步动机从尾到头倒序演奏，充满迷幻感" },
    { id: "octUp",      label: "高八度 Oct +8",  desc: "整体抬高一个八度，副歌高潮瞬间炸裂" },
    { id: "sparse",     label: "呼吸留白 Sparse", desc: "只保留强拍落点音符，适合前奏或桥段留白" },
    { id: "off",        label: "休止 OFF",       desc: "本段落暂停动机主音，留给鼓贝斯或人声空间" }
  ];

  const LEAD_STYLES = [
    { id: "vibraphone",     label: "✦ 爵士颤音琴 Vibraphone (FKJ/顾忠山)" },
    { id: "bell",           label: "✦ 玻璃钢片琴 Celesta (坂本/YMO)" },
    { id: "mellotronFlute", label: "✦ Mellotron 磁带长笛 (Eno/Jaar)" },
    { id: "nylonGuitar",    label: "✦ 古典尼龙吉他 Nylon (Bad Bunny/港乐)" },
    { id: "marimba",        label: "✦ 温暖木琴 Marimba (Glass Animals/HVOB)" },
    { id: "harp",           label: "✦ 梦幻竖琴 Harp (Brian Eno/Fred)" },
    { id: "warmLead",       label: "✦ Rhodes 丝绒主音 (FKJ)" },
    { id: "pluckLead",      label: "✦ 热带拇指琴 Kalimba (迷幻律动)" },
    { id: "airyFlute",      label: "✦ 空灵呼吸长笛 Flute (真采样)" },
    { id: "acidLead",       label: "酸味共鸣模拟主音 Acid Lead (合成)" }
  ];

  const ENERGY_MODES = [
    { id: "warm",  label: "柔暗 Warm",       height: 45 },
    { id: "build", label: "滤波推升 Sweep ↑", height: 75 },
    { id: "peak",  label: "全开高潮 Peak",    height: 100 },
    { id: "space", label: "空灵回声 Space",   height: 55 }
  ];

  const ARRANGEMENT_TEMPLATES = {
    standard: [
      { id: "s1", type: "INTRO",  label: "前奏 INTRO",  bars: 2, stems: { drums: false, bass: false, chords: true, arp: false, motif: true },  motifTransform: "sparse",     energy: "warm" },
      { id: "s2", type: "VERSE",  label: "主歌 VERSE",  bars: 4, stems: { drums: true,  bass: true,  chords: true, arp: false, motif: true },  motifTransform: "original",   energy: "warm" },
      { id: "s3", type: "PRE",    label: "预副歌 BUILD", bars: 2, stems: { drums: true,  bass: true,  chords: true, arp: true,  motif: true },  motifTransform: "seqUp",      energy: "build" },
      { id: "s4", type: "CHORUS", label: "副歌 CHORUS", bars: 4, stems: { drums: true,  bass: true,  chords: true, arp: true,  motif: true },  motifTransform: "octUp",      energy: "peak" },
      { id: "s5", type: "BRIDGE", label: "桥段 BRIDGE", bars: 2, stems: { drums: false, bass: false, chords: true, arp: true,  motif: true },  motifTransform: "invert",     energy: "space" },
      { id: "s6", type: "OUTRO",  label: "尾奏 OUTRO",  bars: 2, stems: { drums: false, bass: true,  chords: true, arp: false, motif: true },  motifTransform: "retrograde", energy: "warm" }
    ],
    ambient: [
      { id: "a1", type: "INTRO",  label: "晨雾 DRIFT",  bars: 2, stems: { drums: false, bass: false, chords: true, arp: false, motif: true },  motifTransform: "sparse",     energy: "space" },
      { id: "a2", type: "VERSE",  label: "绽放 BLOOM",  bars: 4, stems: { drums: false, bass: true,  chords: true, arp: true,  motif: true },  motifTransform: "original",   energy: "warm" },
      { id: "a3", type: "BRIDGE", label: "镜像 MIRROR", bars: 4, stems: { drums: true,  bass: true,  chords: true, arp: true,  motif: true },  motifTransform: "invert",     energy: "build" },
      { id: "a4", type: "OUTRO",  label: "消散 FADE",   bars: 2, stems: { drums: false, bass: false, chords: true, arp: true,  motif: true },  motifTransform: "retrograde", energy: "space" }
    ],
    club: [
      { id: "c1", type: "INTRO",  label: "DJ 进歌",     bars: 2, stems: { drums: true,  bass: false, chords: false, arp: true,  motif: false }, motifTransform: "off",        energy: "warm" },
      { id: "c2", type: "VERSE",  label: "律动 GROOVE", bars: 4, stems: { drums: true,  bass: true,  chords: true,  arp: false, motif: true },  motifTransform: "original",   energy: "warm" },
      { id: "c3", type: "PRE",    label: "推升 BUILD",  bars: 2, stems: { drums: true,  bass: true,  chords: true,  arp: true,  motif: true },  motifTransform: "seqUp",      energy: "build" },
      { id: "c4", type: "CHORUS", label: "高潮 DROP",   bars: 4, stems: { drums: true,  bass: true,  chords: true,  arp: true,  motif: true },  motifTransform: "octUp",      energy: "peak" },
      { id: "c5", type: "BRIDGE", label: "拆解 BREAK",  bars: 2, stems: { drums: false, bass: false, chords: true,  arp: true,  motif: true },  motifTransform: "sparse",     energy: "space" },
      { id: "c6", type: "CHORUS", label: "终章 DROP 2", bars: 2, stems: { drums: true,  bass: true,  chords: true,  arp: true,  motif: true },  motifTransform: "octUp",      energy: "peak" }
    ]
  };

  function generateRandomMotif() {
    // Musical random motif generator with natural phrasing & rests
    const steps = new Array(16).fill(null);
    const rhythmPools = [
      [0, 2, 4, 7, 8, 10, 12],
      [0, 3, 6, 8, 11, 14],
      [0, 2, 6, 8, 10, 14],
      [0, 4, 6, 10, 12]
    ];
    const slots = rhythmPools[Math.floor(Math.random() * rhythmPools.length)];
    let cur = [0, 2, 4][Math.floor(Math.random() * 3)];
    slots.forEach((s, idx) => {
      if (idx > 0) {
        const jump = [-2, -1, 1, 2, 3][Math.floor(Math.random() * 5)];
        cur = Math.max(0, Math.min(7, cur + jump));
      }
      steps[s] = cur;
    });
    return steps;
  }

  function getTransformLabel(id) {
    const f = MOTIF_TRANSFORMS.find((t) => t.id === id);
    return f ? f.label : id;
  }

  function renderMotifRoll(activeStep = -1) {
    const grid = document.getElementById("motifPianoRoll");
    if (!grid) return;
    const st = SIXEYES.Store.state;
    const T = SIXEYES.Theory;
    const palette = SIXEYES.Audio.getMotifScalePalette(st.rootPc, st.modeId);
    const previewTransform = st.motif.previewTransform || "original";
    const transformedSteps = SIXEYES.Audio.transformMotifSteps(st.motif.steps, previewTransform);
    const useFlat = [5, 10, 3, 8, 1].includes(st.rootPc);

    grid.innerHTML = "";
    // Rows from top (degree 7 = high octave) down to bottom (degree 0 = root)
    for (let deg = 7; deg >= 0; deg--) {
      const midi = palette[deg];
      const noteName = T.pcToName(midi % 12, useFlat) + (Math.floor(midi / 12) - 1);
      const row = document.createElement("div");
      row.className = "motif-row";
      row.innerHTML = `<div class="motif-note-label"><span>${deg + 1}</span><span>${noteName}</span></div>`;

      for (let step = 0; step < 16; step++) {
        const isBase = st.motif.steps[step] === deg;
        const isGhost = previewTransform !== "original" && transformedSteps[step] === deg && !isBase;
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "motif-cell"
          + (step % 4 === 0 ? " beat-start" : "")
          + (isBase ? " on" : "")
          + (isGhost ? " ghost" : "")
          + (activeStep === step ? " playhead" : "");
        cell.dataset.step = step;
        cell.dataset.deg = deg;

        cell.onclick = () => {
          if (st.motif.steps[step] === deg) {
            st.motif.steps[step] = null;
          } else {
            st.motif.steps[step] = deg;
            SIXEYES.Audio.playMotifLead(midi, SIXEYES.Audio.ensureContext().currentTime, st.motif.style, st.motif.vol);
            SIXEYES.Piano.highlightNotes([midi], true);
          }
          SIXEYES.Store.saveSongMaker();
          renderMotifRoll(activeStep);
        };
        row.appendChild(cell);
      }
      grid.appendChild(row);
    }
  }

  function renderMotifControls() {
    const styleSel = document.getElementById("motifStyleSelect");
    const syncBtn = document.getElementById("motifSyncStudioBtn");
    const transformBar = document.getElementById("motifTransformBar");
    const st = SIXEYES.Store.state;

    if (styleSel) {
      styleSel.innerHTML = LEAD_STYLES.map(
        (s) => `<option value="${s.id}" ${s.id === st.motif.style ? "selected" : ""}>${s.label}</option>`
      ).join("");
      styleSel.onchange = (e) => {
        st.motif.style = e.target.value;
        SIXEYES.Store.saveSongMaker();
        SIXEYES.Audio.auditionMotif(st.motif.steps, st.motif.previewTransform, st.motif.style);
      };
    }

    if (syncBtn) {
      syncBtn.classList.toggle("btn-cobalt", !!st.motif.onInStudio);
      syncBtn.textContent = st.motif.onInStudio ? "✦ 叠加到拼贴台: ON" : "✦ 叠加到拼贴台: OFF";
    }

    if (transformBar) {
      transformBar.innerHTML = "";
      MOTIF_TRANSFORMS.filter((t) => t.id !== "off").forEach((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-sm btn-pill" + (st.motif.previewTransform === t.id ? " btn-cobalt" : "");
        btn.textContent = t.label;
        btn.title = t.desc;
        btn.onclick = () => {
          st.motif.previewTransform = t.id;
          renderMotifControls();
          renderMotifRoll();
          SIXEYES.Audio.auditionMotif(st.motif.steps, t.id, st.motif.style);
          SIXEYES.UI.toast(`动机变形：${t.label} — ${t.desc}`);
        };
        transformBar.appendChild(btn);
      });
    }
  }

  function renderArrangementTimeline() {
    const timeline = document.getElementById("arrangementTimeline");
    const metaEl = document.getElementById("songTotalMeta");
    const playSongBtn = document.getElementById("playFullSongBtn");
    if (!timeline) return;

    const st = SIXEYES.Store.state;
    const totalBars = st.arrangement.reduce((s, sec) => s + (sec.bars || 2), 0);
    const totalSec = Math.round((totalBars * 4 * 60) / st.bpm);
    const mins = Math.floor(totalSec / 60);
    const secs = String(totalSec % 60).padStart(2, "0");

    if (metaEl) {
      metaEl.textContent = `总计 ${st.arrangement.length} 段落 · ${totalBars} 小节 · 约 ${mins}:${secs} (${st.bpm} BPM)`;
    }

    if (playSongBtn) {
      const playingFull = st.isPlaying && st.playMode === "song";
      playSongBtn.classList.toggle("playing", playingFull);
      playSongBtn.textContent = playingFull ? "■ 停止整曲播放" : "▶ 播放整首歌";
    }

    timeline.innerHTML = "";
    st.arrangement.forEach((sec, idx) => {
      const isSelected = st.selectedSectionIdx === idx;
      const isPlayingThis = st.isPlaying && st.playMode === "song" && st.songPlayhead.sectionIdx === idx;
      const energyObj = ENERGY_MODES.find((e) => e.id === sec.energy) || ENERGY_MODES[0];

      const card = document.createElement("div");
      card.className = "section-block"
        + (isSelected ? " selected" : "")
        + (isPlayingThis ? " playing-now" : "");
      card.style.flex = `${sec.bars || 2} 1 135px`;
      card.dataset.secIdx = idx;

      const stemDots = [
        { k: "drums",  l: "鼓" },
        { k: "bass",   l: "贝" },
        { k: "chords", l: "和" },
        { k: "arp",    l: "琶" },
        { k: "motif",  l: "动" }
      ].map((item) => `<span class="sec-stem-dot ${sec.stems[item.k] ? "on" : ""}">${item.l}</span>`).join("");

      card.innerHTML = `
        <div class="sec-energy-bar" style="height:${energyObj.height}%;"></div>
        <div class="sec-top">
          <span class="sec-type">${sec.type}</span>
          <span class="sec-bars">${sec.bars}小节</span>
        </div>
        <div class="sec-label">${sec.label}</div>
        <div class="sec-motif-badge">♪ ${getTransformLabel(sec.motifTransform).split(" ")[0]}</div>
        <div class="sec-stems-row">${stemDots}</div>
      `;

      card.onclick = () => {
        st.selectedSectionIdx = idx;
        renderArrangementTimeline();
        renderSectionInspector();
      };

      timeline.appendChild(card);
    });
  }

  function renderSectionInspector() {
    const box = document.getElementById("sectionInspector");
    if (!box) return;
    const st = SIXEYES.Store.state;
    if (st.selectedSectionIdx >= st.arrangement.length) {
      st.selectedSectionIdx = Math.max(0, st.arrangement.length - 1);
    }
    const sec = st.arrangement[st.selectedSectionIdx];
    if (!sec) return;

    const stemNames = [
      { key: "drums",  label: "🥁 鼓组 Drums" },
      { key: "bass",   label: "🎸 贝斯 Bass" },
      { key: "chords", label: "🎹 和弦 Chords" },
      { key: "arp",    label: "✨ 琶音 Arp" },
      { key: "motif",  label: "🎵 动机主音 Motif" }
    ];

    box.innerHTML = `
      <div class="section-header">
        <span class="tag-label cobalt">段落编排设置 // PART 0${st.selectedSectionIdx + 1} · ${sec.label}</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-sm btn-pill" id="secMoveLeft" ${st.selectedSectionIdx === 0 ? "disabled" : ""}>← 左移</button>
          <button class="btn btn-sm btn-pill" id="secMoveRight" ${st.selectedSectionIdx === st.arrangement.length - 1 ? "disabled" : ""}>右移 →</button>
          <button class="btn btn-sm btn-pill" id="secDuplicate">+ 复制此段</button>
          <button class="btn btn-sm btn-pill btn-ghost" id="secDelete" ${st.arrangement.length <= 2 ? "disabled" : ""}>删除</button>
        </div>
      </div>

      <div class="inspector-grid">
        <div class="form-field">
          <label>段落名称 &amp; 类型</label>
          <div style="display:flex; gap:6px;">
            <select class="field-select" id="secTypeSel" style="width:110px;">
              ${["INTRO", "VERSE", "PRE", "CHORUS", "BRIDGE", "OUTRO"].map((t) => `<option value="${t}" ${sec.type === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            <input class="field-input" id="secLabelInp" value="${sec.label}" />
          </div>
        </div>

        <div class="form-field">
          <label>段落小节长度</label>
          <div style="display:flex; gap:6px;">
            ${[2, 4, 8].map((b) => `<button type="button" class="btn btn-sm btn-pill ${sec.bars === b ? "btn-cobalt" : ""}" data-sec-bars="${b}">${b} 小节</button>`).join("")}
          </div>
        </div>

        <div class="form-field">
          <label>本段落「动机发展手法」</label>
          <select class="field-select" id="secMotifSel">
            ${MOTIF_TRANSFORMS.map((t) => `<option value="${t.id}" ${sec.motifTransform === t.id ? "selected" : ""}>${t.label} — ${t.desc}</option>`).join("")}
          </select>
        </div>

        <div class="form-field">
          <label>滤波与空间能量自动化</label>
          <select class="field-select" id="secEnergySel">
            ${ENERGY_MODES.map((e) => `<option value="${e.id}" ${sec.energy === e.id ? "selected" : ""}>${e.label}</option>`).join("")}
          </select>
        </div>
      </div>

      <div style="margin-top:12px;">
        <div style="font-family:var(--font-mono); font-size:10.5px; font-weight:700; color:var(--ink-secondary); margin-bottom:7px;">
          本段落参与演奏的声部（点击开关自由做加减法编曲）：
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${stemNames.map((item) => `
            <button type="button" class="btn btn-sm btn-pill ${sec.stems[item.key] ? "btn-cobalt" : "btn-ghost"}" data-sec-stem="${item.key}">
              ${item.label} ${sec.stems[item.key] ? "✓" : ""}
            </button>
          `).join("")}
        </div>
      </div>
    `;

    // Bindings
    box.querySelector("#secTypeSel").onchange = (e) => {
      sec.type = e.target.value;
      SIXEYES.Store.saveSongMaker();
      renderArrangementTimeline();
    };
    box.querySelector("#secLabelInp").oninput = (e) => {
      sec.label = e.target.value;
      SIXEYES.Store.saveSongMaker();
      renderArrangementTimeline();
    };
    box.querySelectorAll("[data-sec-bars]").forEach((btn) => {
      btn.onclick = () => {
        sec.bars = Number(btn.dataset.secBars);
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    });
    box.querySelector("#secMotifSel").onchange = (e) => {
      sec.motifTransform = e.target.value;
      if (sec.motifTransform !== "off") sec.stems.motif = true;
      SIXEYES.Store.saveSongMaker();
      renderArrangementTimeline();
      renderSectionInspector();
    };
    box.querySelector("#secEnergySel").onchange = (e) => {
      sec.energy = e.target.value;
      SIXEYES.Store.saveSongMaker();
      renderArrangementTimeline();
    };
    box.querySelectorAll("[data-sec-stem]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.secStem;
        sec.stems[k] = !sec.stems[k];
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    });

    const leftBtn = box.querySelector("#secMoveLeft");
    const rightBtn = box.querySelector("#secMoveRight");
    const dupBtn = box.querySelector("#secDuplicate");
    const delBtn = box.querySelector("#secDelete");

    if (leftBtn) {
      leftBtn.onclick = () => {
        if (st.selectedSectionIdx <= 0) return;
        const i = st.selectedSectionIdx;
        [st.arrangement[i - 1], st.arrangement[i]] = [st.arrangement[i], st.arrangement[i - 1]];
        st.selectedSectionIdx = i - 1;
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    }
    if (rightBtn) {
      rightBtn.onclick = () => {
        const i = st.selectedSectionIdx;
        if (i >= st.arrangement.length - 1) return;
        [st.arrangement[i + 1], st.arrangement[i]] = [st.arrangement[i], st.arrangement[i + 1]];
        st.selectedSectionIdx = i + 1;
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    }
    if (dupBtn) {
      dupBtn.onclick = () => {
        const copy = JSON.parse(JSON.stringify(sec));
        copy.id = "sec_" + Date.now();
        copy.label = sec.label + " II";
        st.arrangement.splice(st.selectedSectionIdx + 1, 0, copy);
        st.selectedSectionIdx += 1;
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
        SIXEYES.UI.toast(`已复制段落「${copy.label}」`);
      };
    }
    if (delBtn) {
      delBtn.onclick = () => {
        if (st.arrangement.length <= 2) return;
        st.arrangement.splice(st.selectedSectionIdx, 1);
        st.selectedSectionIdx = Math.max(0, st.selectedSectionIdx - 1);
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    }
  }

  function updatePlayhead(payload) {
    // Highlight 16-step playhead on motif piano roll
    document.querySelectorAll("#motifPianoRoll .motif-cell").forEach((c) => {
      c.classList.toggle("playhead", Number(c.dataset.step) === payload.stepInBar);
    });

    // Update Full Song progress bar & active section glow
    const fill = document.getElementById("songProgressFill");
    const status = document.getElementById("songProgressText");
    const st = SIXEYES.Store.state;

    if (payload.isSongMode && payload.totalSongBars > 0) {
      const pct = Math.min(100, ((payload.globalBar * 16 + payload.stepInBar + 1) / (payload.totalSongBars * 16)) * 100);
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      const sec = st.arrangement[payload.sectionIdx];
      if (status && sec) {
        status.textContent = `正在演奏：${sec.label}（第 ${payload.globalBar + 1} / ${payload.totalSongBars} 小节 · 动机：${getTransformLabel(sec.motifTransform).split(" ")[0]}）`;
      }
      document.querySelectorAll("#arrangementTimeline .section-block").forEach((el, idx) => {
        el.classList.toggle("playing-now", idx === payload.sectionIdx);
      });
    }
  }

  function init() {
    const st = SIXEYES.Store.state;

    // Motif Preset buttons
    document.querySelectorAll("[data-motif-preset]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.motifPreset;
        if (key === "random") {
          st.motif.steps = generateRandomMotif();
          SIXEYES.UI.toast("🎲 已生成新的防跑调灵感动机！");
        } else if (key === "clear") {
          st.motif.steps = new Array(16).fill(null);
          SIXEYES.UI.toast("已清空动机画布");
        } else if (MOTIF_PRESETS[key]) {
          st.motif.steps = [...MOTIF_PRESETS[key].steps];
          st.motif.style = MOTIF_PRESETS[key].style;
          SIXEYES.UI.toast(`已载入动机种子：${MOTIF_PRESETS[key].name}`);
        }
        st.motif.previewTransform = "original";
        SIXEYES.Store.saveSongMaker();
        renderAll();
        if (key !== "clear") {
          SIXEYES.Audio.auditionMotif(st.motif.steps, "original", st.motif.style);
        }
      };
    });

    const audBtn = document.getElementById("auditionMotifBtn");
    if (audBtn) {
      audBtn.onclick = () => {
        SIXEYES.Audio.auditionMotif(st.motif.steps, st.motif.previewTransform, st.motif.style);
      };
    }

    const syncBtn = document.getElementById("motifSyncStudioBtn");
    if (syncBtn) {
      syncBtn.onclick = () => {
        st.motif.onInStudio = !st.motif.onInStudio;
        SIXEYES.Store.saveSongMaker();
        renderMotifControls();
        SIXEYES.UI.toast(st.motif.onInStudio ? "动机主音已叠加到主拼贴台！" : "已暂停在主拼贴台叠加动机");
      };
    }

    // Arrangement Template buttons
    document.querySelectorAll("[data-arr-tpl]").forEach((btn) => {
      btn.onclick = () => {
        const tpl = ARRANGEMENT_TEMPLATES[btn.dataset.arrTpl];
        if (!tpl) return;
        st.arrangement = JSON.parse(JSON.stringify(tpl));
        st.selectedSectionIdx = 0;
        SIXEYES.Store.saveSongMaker();
        renderAll();
        SIXEYES.UI.toast(`已切换整曲编排模板：${btn.textContent}`);
      };
    });

    const addSecBtn = document.getElementById("addSectionBtn");
    if (addSecBtn) {
      addSecBtn.onclick = () => {
        st.arrangement.push({
          id: "sec_" + Date.now(),
          type: "CHORUS",
          label: "新段落 PART",
          bars: 2,
          stems: { drums: true, bass: true, chords: true, arp: true, motif: true },
          motifTransform: "original",
          energy: "peak"
        });
        st.selectedSectionIdx = st.arrangement.length - 1;
        SIXEYES.Store.saveSongMaker();
        renderArrangementTimeline();
        renderSectionInspector();
      };
    }

    // Full Song Play & Record buttons
    const playSongBtn = document.getElementById("playFullSongBtn");
    if (playSongBtn) {
      playSongBtn.onclick = () => {
        SIXEYES.Audio.toggleFullSongPlay();
      };
    }

    const recSongBtn = document.getElementById("recordFullSongBtn");
    if (recSongBtn) {
      recSongBtn.onclick = () => {
        const stNow = SIXEYES.Store.state;
        if (stNow.isPlaying) SIXEYES.Audio.stop();
        const started = SIXEYES.Audio.toggleRecording(() => {
          recSongBtn.classList.remove("recording");
          recSongBtn.textContent = "● 录制整首歌并导出";
          SIXEYES.UI.toast("✦ 整首歌曲录制完成，已自动下载音频文件！");
        });
        if (started) {
          recSongBtn.classList.add("recording");
          recSongBtn.textContent = "● 正在录制整曲...";
          SIXEYES.Audio.start("song");
          SIXEYES.UI.toast("开始从前奏录制整首歌曲，尾奏结束后自动下载！");
        }
      };
    }
  }

  function renderAll() {
    renderMotifControls();
    renderMotifRoll();
    renderArrangementTimeline();
    renderSectionInspector();

    // Reset progress bar when stopped
    const st = SIXEYES.Store.state;
    if (!st.isPlaying || st.playMode !== "song") {
      const fill = document.getElementById("songProgressFill");
      const status = document.getElementById("songProgressText");
      if (fill) fill.style.width = "0%";
      if (status) status.textContent = "准备就绪 — 点击「▶ 播放整首歌」从前奏一路听到尾奏";
    }
  }

  SIXEYES.SongStudio = {
    init,
    renderAll,
    updatePlayhead
  };
})(window);
