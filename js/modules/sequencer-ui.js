/* ==========================================================================
   SIX EYES // Studio Workbench UI: Song Catalog, 4-Stem Collage,
   Editable Chord Progression, Chord X-Ray Alchemy & 16-Step Drum Matrix
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let editingBarIndex = 0;

  function renderSongCatalog() {
    const grid = document.getElementById("songGrid");
    const pills = document.getElementById("genrePills");
    if (!grid) return;

    const st = SIXEYES.Store.state;
    const T = SIXEYES.Theory;

    if (pills) {
      const genres = ["ALL", "JAZZ/NEO-SOUL", "ELECTRONIC", "DISCO/HOUSE", "AMBIENT/OST", "INDIE/POP", "LATIN/URBANO", "MY TRACKS"];
      pills.innerHTML = "";
      genres.forEach((g) => {
        const btn = document.createElement("button");
        btn.className = "genre-pill" + (st.genreFilter === g ? " active" : "");
        btn.textContent = g === "MY TRACKS" ? "★ 我的曲库" : g;
        btn.onclick = () => {
          st.genreFilter = g;
          renderSongCatalog();
        };
        pills.appendChild(btn);
      });
    }

    const filtered = st.songs.filter((s) => {
      if (st.genreFilter === "ALL") return true;
      if (st.genreFilter === "MY TRACKS") return !!s.isCustom;
      return s.genre === st.genreFilter;
    });

    grid.innerHTML = "";
    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1; padding:18px; border:1px dashed var(--bg-silver-400); text-align:center; font-family:var(--font-mono); font-size:11.5px; color:var(--ink-muted);">暂无该分类曲目 — 点击右上角「+ 导入我喜欢的歌」添加你的第一首拆解母带</div>`;
      return;
    }

    filtered.forEach((song) => {
      const card = document.createElement("div");
      card.className = "song-card" + (song.id === st.currentSongId ? " active" : "");
      const rootName = T.pcToName(song.rootPc, [5, 10, 3, 8, 1].includes(song.rootPc));
      const modeShort = (T.MODES[song.modeId] || T.MODES.ionian).name.split(" ")[1] || song.modeId;
      card.innerHTML = `
        <div class="song-card-no">
          <span>${song.catalogNo || "No-000"}</span>
          <span>${song.genre}</span>
        </div>
        <div class="song-card-title">${song.title}</div>
        <div class="song-card-artist">${song.artist}</div>
        <div class="song-card-meta">
          <span>${rootName} ${modeShort}</span>
          <span>${song.bpm} BPM</span>
        </div>
      `;

      if (song.isCustom) {
        const del = document.createElement("button");
        del.className = "song-card-delete";
        del.title = "删除自定义歌曲";
        del.textContent = "×";
        del.onclick = (e) => {
          e.stopPropagation();
          SIXEYES.Store.deleteCustomSong(song.id);
          SIXEYES.UI.toast(`已移除自定义曲目 "${song.title}"`);
        };
        card.appendChild(del);
      }

      card.onclick = () => {
        SIXEYES.Store.loadSong(song.id);
        if (st.isPlaying) SIXEYES.Audio.restartTimer();
        SIXEYES.UI.toast(`已加载母带：${song.artist} — ${song.title}`);
      };

      grid.appendChild(card);
    });
  }

  function renderProgressionRow() {
    const row = document.getElementById("progressionRow");
    if (!row) return;
    const st = SIXEYES.Store.state;
    row.innerHTML = "";

    st.chords.forEach((ch, idx) => {
      const div = document.createElement("div");
      div.className = "chord-slot"
        + (st.activeBar === idx ? " active-step" : "")
        + (st.inspectedBar === idx ? " selected-inspect" : "");
      div.dataset.barIdx = idx;
      div.innerHTML = `
        <span class="bar-idx">BAR 0${idx + 1}</span>
        <div class="roman">${ch.roman || "I"}</div>
        <div class="cname">${ch.name}</div>
        <div class="cnotes">${ch.notes.join(" · ")}</div>
        <button class="cedit-btn" type="button">编辑和弦</button>
      `;

      div.onclick = () => {
        st.inspectedBar = idx;
        SIXEYES.Audio.ensureContext();
        SIXEYES.Audio.playChord(ch.midi, SIXEYES.Audio.ensureContext().currentTime, st.stems.chords.style, st.stems.chords.vol);
        SIXEYES.Piano.highlightNotes(ch.midi);
        renderProgressionRow();
        renderChordXRay();
      };

      div.querySelector(".cedit-btn").onclick = (e) => {
        e.stopPropagation();
        openChordModal(idx);
      };

      row.appendChild(div);
    });
  }

  function openChordModal(barIdx) {
    editingBarIndex = barIdx;
    const modal = document.getElementById("chordEditModal");
    const input = document.getElementById("chordEditInput");
    const label = document.getElementById("chordEditBarLabel");
    if (!modal || !input) return;
    label.textContent = `BAR 0${barIdx + 1}`;
    input.value = SIXEYES.Store.state.chords[barIdx].name;
    modal.classList.add("open");
    input.focus();
    input.select();
  }

  function closeChordModal() {
    const modal = document.getElementById("chordEditModal");
    if (modal) modal.classList.remove("open");
  }

  function renderChordXRay() {
    const container = document.getElementById("chordXRayBox");
    if (!container) return;
    const st = SIXEYES.Store.state;
    const T = SIXEYES.Theory;
    const ch = st.chords[st.inspectedBar] || st.chords[0];
    if (!ch) return;

    const pillsHtml = (ch.intervals || []).map((iv) => `
      <div class="interval-pill">
        <div class="inote">${iv.note}</div>
        <div class="ideg">${iv.label}</div>
      </div>
    `).join("");

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <span class="tag-label cobalt">BAR 0${st.inspectedBar + 1} · X-RAY</span>
          <strong style="font-size:17px; margin-left:8px;">${ch.name}</strong>
          <span style="font-family:var(--font-mono); font-size:11px; color:var(--ink-muted); margin-left:6px;">${ch.roman} · ${ch.color || ""}</span>
        </div>
        <button class="btn btn-sm" id="xrayAuditionBtn">▶ 试听该和弦</button>
      </div>
      <div class="interval-pills">${pillsHtml}</div>
      <div style="font-size:11px; font-family:var(--font-mono); color:var(--ink-secondary); margin-top:4px;">一键和弦炼金术（实时改写当前小节）：</div>
      <div class="alchemy-bar">
        <button class="btn btn-sm" data-alchemy="add7">+7音 变爵士</button>
        <button class="btn btn-sm" data-alchemy="add9">+9音 变CityPop</button>
        <button class="btn btn-sm" data-alchemy="sus4">挂四悬浮 sus4</button>
        <button class="btn btn-sm" data-alchemy="invert">和弦转位</button>
        <button class="btn btn-sm" data-alchemy="relativeSub">关系大小调代理</button>
      </div>
    `;

    container.querySelector("#xrayAuditionBtn").onclick = () => {
      const ctx = SIXEYES.Audio.ensureContext();
      SIXEYES.Audio.playChord(ch.midi, ctx.currentTime, st.stems.chords.style, st.stems.chords.vol);
      SIXEYES.Piano.highlightNotes(ch.midi);
    };

    container.querySelectorAll("[data-alchemy]").forEach((btn) => {
      btn.onclick = () => {
        const act = btn.dataset.alchemy;
        const transformed = T.applyChordAlchemy(ch, act);
        SIXEYES.Store.updateChordAt(st.inspectedBar, transformed);
        const ctx = SIXEYES.Audio.ensureContext();
        SIXEYES.Audio.playChord(transformed.midi, ctx.currentTime, st.stems.chords.style, st.stems.chords.vol);
        SIXEYES.Piano.highlightNotes(transformed.midi);
        SIXEYES.UI.toast(`BAR 0${st.inspectedBar + 1} 已魔改为 ${transformed.name}`);
      };
    });
  }

  function renderStemsConsole() {
    const grid = document.getElementById("stemsGrid");
    if (!grid) return;
    const st = SIXEYES.Store.state;
    const opts = SIXEYES.Recipes.STEM_OPTIONS;

    const defs = [
      { key: "drums", code: "TRACK A", title: "律动鼓组 DRUMS" },
      { key: "bass",  code: "TRACK B", title: "低音贝斯 BASSLINE" },
      { key: "chords",code: "TRACK C", title: "和弦织体 CHORDS" },
      { key: "arp",   code: "TRACK D", title: "高频琶音 ARP / TOP" }
    ];

    grid.innerHTML = "";
    defs.forEach((d) => {
      const unitState = st.stems[d.key];
      const div = document.createElement("div");
      div.className = "stem-unit"
        + (!unitState.on ? " muted" : "")
        + (unitState.solo ? " soloed" : "");

      const optionsHtml = opts[d.key]
        .map((o) => `<option value="${o.id}" ${o.id === unitState.style ? "selected" : ""}>${o.label}</option>`)
        .join("");

      div.innerHTML = `
        <div class="stem-header">
          <div>
            <div class="stem-subtitle">${d.code}</div>
            <div class="stem-title">${d.title}</div>
          </div>
          <div class="stem-btns">
            <button class="stem-chip ${unitState.solo ? "solo-active" : "off"}" data-act="solo">S</button>
            <button class="stem-chip ${unitState.on ? "" : "off"}" data-act="toggle">${unitState.on ? "ON" : "MUTE"}</button>
          </div>
        </div>
        <select class="stem-select">${optionsHtml}</select>
        <div class="slider-field">
          <label><span>GAIN</span><strong>${Math.round(unitState.vol * 100)}%</strong></label>
          <input type="range" min="10" max="100" value="${Math.round(unitState.vol * 100)}" />
        </div>
      `;

      div.querySelector('[data-act="toggle"]').onclick = () => {
        unitState.on = !unitState.on;
        renderStemsConsole();
      };

      div.querySelector('[data-act="solo"]').onclick = () => {
        unitState.solo = !unitState.solo;
        renderStemsConsole();
      };

      div.querySelector("select").onchange = (e) => {
        unitState.style = e.target.value;
        if (d.key === "drums") {
          st.drumPattern = SIXEYES.Store.cloneDrumPreset(e.target.value);
          renderDrumMatrix();
        }
        if (SIXEYES.Sampler) {
          SIXEYES.Audio.ensureContext();
          SIXEYES.Sampler.preloadForCurrentSong();
        }
      };

      const range = div.querySelector('input[type="range"]');
      const labelVal = div.querySelector("label strong");
      range.oninput = (e) => {
        unitState.vol = Number(e.target.value) / 100;
        labelVal.textContent = `${e.target.value}%`;
      };

      grid.appendChild(div);
    });
  }

  function renderDrumMatrix(activeStep = -1) {
    const wrap = document.getElementById("drumMatrix");
    if (!wrap || !SIXEYES.Store.state.drumPattern) return;
    const pattern = SIXEYES.Store.state.drumPattern;
    const rows = [
      { key: "kick", label: "KICK" },
      { key: "clap", label: "CLAP" },
      { key: "ch",   label: "CL-HAT" },
      { key: "oh",   label: "OP-HAT" }
    ];

    wrap.innerHTML = "";
    rows.forEach((r) => {
      const rowEl = document.createElement("div");
      rowEl.className = "drum-row";
      rowEl.innerHTML = `<div class="drum-label">${r.label}</div>`;
      for (let i = 0; i < 16; i++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "drum-cell"
          + (i % 4 === 0 ? " beat-start" : "")
          + (pattern[r.key][i] ? " on" : "")
          + (activeStep === i ? " playhead" : "");
        cell.dataset.drumKey = r.key;
        cell.dataset.step = i;
        cell.onclick = () => {
          pattern[r.key][i] = pattern[r.key][i] ? 0 : 1;
          cell.classList.toggle("on", !!pattern[r.key][i]);
        };
        rowEl.appendChild(cell);
      }
      wrap.appendChild(rowEl);
    });
  }

  function updatePlayheadStep(bar, stepInBar) {
    document.querySelectorAll("#progressionRow .chord-slot").forEach((el, idx) => {
      el.classList.toggle("active-step", idx === bar);
    });
    document.querySelectorAll("#drumMatrix .drum-cell").forEach((cell) => {
      cell.classList.toggle("playhead", Number(cell.dataset.step) === stepInBar);
    });
  }

  function renderTheoryPanels() {
    const st = SIXEYES.Store.state;
    const T = SIXEYES.Theory;
    const song = st.songs.find((s) => s.id === st.currentSongId);
    const rootName = T.pcToName(st.rootPc, [5, 10, 3, 8, 1].includes(st.rootPc));
    const mode = T.MODES[st.modeId] || T.MODES.ionian;

    const analysis = song && song.analysis
      ? song.analysis
      : T.generateAutoAnalysis(song ? song.title : "Custom Collage", song ? song.artist : "DIY", st.bpm, {
          rootPc: st.rootPc,
          modeId: st.modeId,
          label: `${rootName} ${mode.name}`
        }, st.chords);

    const html = `
      <h3>${analysis.headline}</h3>
      <div class="theory-chips">
        ${(analysis.tags || []).map((t, i) => `<span class="theory-chip ${i === 0 ? "cobalt" : ""}">${t}</span>`).join("")}
      </div>
      <p>${analysis.modeText}</p>
      <p style="margin-top:8px;">${analysis.progressionText}</p>
    `;

    document.querySelectorAll(".js-theory-analysis").forEach((el) => {
      el.innerHTML = html;
    });

    // Mode Mood Lens selector
    const modeGrid = document.getElementById("modeLensGrid");
    if (modeGrid) {
      modeGrid.innerHTML = "";
      Object.values(T.MODES).forEach((m) => {
        const btn = document.createElement("button");
        btn.className = "mode-card" + (st.modeId === m.id ? " active" : "");
        btn.innerHTML = `<div class="mname">${m.name}</div><div class="mvibe">${m.vibe}</div>`;
        btn.onclick = () => {
          SIXEYES.Store.setMode(m.id);
          SIXEYES.Audio.playScalePreview(SIXEYES.Store.state.scaleMidi);
          SIXEYES.UI.toast(`已切换调式透镜：${rootName} ${m.name}`);
        };
        modeGrid.appendChild(btn);
      });
    }

    // Update telemetry spec sticker
    const specKey = document.getElementById("specKey");
    const specBpm = document.getElementById("specBpm");
    const specProg = document.getElementById("specProg");
    if (specKey) specKey.textContent = `${rootName} ${st.modeId.toUpperCase()}`;
    if (specBpm) specBpm.textContent = `${st.bpm} BPM`;
    if (specProg) specProg.textContent = st.chords.map((c) => c.name).join("-");
  }

  function renderSnapshots() {
    const wrap = document.getElementById("snapshotList");
    if (!wrap) return;
    const snaps = SIXEYES.Store.state.snapshots;
    if (!snaps.length) {
      wrap.innerHTML = `<span style="font-family:var(--font-mono); font-size:11px; color:var(--ink-muted);">暂无已保存的 DIY 拼贴快照 — 混搭满意后点「保存拼贴」即可收藏</span>`;
      return;
    }
    wrap.innerHTML = "";
    snaps.forEach((snap) => {
      const pill = document.createElement("div");
      pill.className = "snapshot-pill";
      pill.innerHTML = `<span>◈ ${snap.name} (${snap.bpm} BPM)</span><button type="button" style="border:none;background:none;cursor:pointer;color:inherit;font-weight:700;">×</button>`;
      pill.onclick = () => {
        SIXEYES.Store.loadCollageSnapshot(snap.id);
        if (SIXEYES.Store.state.isPlaying) SIXEYES.Audio.restartTimer();
        SIXEYES.UI.toast(`已加载拼贴快照：${snap.name}`);
      };
      pill.querySelector("button").onclick = (e) => {
        e.stopPropagation();
        SIXEYES.Store.deleteSnapshot(snap.id);
      };
      wrap.appendChild(pill);
    });
  }

  function surpriseMashup() {
    const st = SIXEYES.Store.state;
    const opts = SIXEYES.Recipes.STEM_OPTIONS;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;

    // Cross-pollinate random stems + slight BPM vibe
    st.stems.drums.style = pick(opts.drums);
    st.stems.bass.style = pick(opts.bass);
    st.stems.chords.style = pick(opts.chords);
    st.stems.arp.style = pick(opts.arp);
    st.drumPattern = SIXEYES.Store.cloneDrumPreset(st.stems.drums.style);

    // Also randomly apply 1 alchemy twist to a random bar
    const randBar = Math.floor(Math.random() * st.chords.length);
    const acts = ["add7", "add9", "invert"];
    const twist = acts[Math.floor(Math.random() * acts.length)];
    const newCh = SIXEYES.Theory.applyChordAlchemy(st.chords[randBar], twist);
    SIXEYES.Store.updateChordAt(randBar, newCh);

    SIXEYES.Store.emit("mashup");
    SIXEYES.UI.toast(`🎲 基因杂交完成：${st.stems.drums.style} 鼓 + ${st.stems.chords.style} 和弦 + ${st.stems.arp.style} 琶音`);
    if (!st.isPlaying) SIXEYES.Audio.start();
  }

  function init() {
    // Modal bindings
    const saveChordBtn = document.getElementById("chordEditSave");
    const cancelChordBtn = document.getElementById("chordEditCancel");
    const input = document.getElementById("chordEditInput");

    if (saveChordBtn) {
      saveChordBtn.onclick = () => {
        const val = (input.value || "").trim();
        if (!val) return;
        const parsed = SIXEYES.Theory.parseChordSymbol(val);
        SIXEYES.Store.updateChordAt(editingBarIndex, parsed);
        closeChordModal();
        SIXEYES.UI.toast(`BAR 0${editingBarIndex + 1} 已更新为 ${parsed.name}`);
      };
    }
    if (cancelChordBtn) cancelChordBtn.onclick = closeChordModal;
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") saveChordBtn.click();
        if (e.key === "Escape") closeChordModal();
      });
    }

    // Surprise Collage & Snapshot buttons
    const mashupBtn = document.getElementById("surpriseMashupBtn");
    if (mashupBtn) mashupBtn.onclick = surpriseMashup;

    const saveSnapBtn = document.getElementById("saveSnapshotBtn");
    if (saveSnapBtn) {
      saveSnapBtn.onclick = () => {
        const st = SIXEYES.Store.state;
        const song = st.songs.find((s) => s.id === st.currentSongId);
        const defaultName = `${song ? song.title : "DIY"} × ${st.stems.drums.style}`;
        const name = prompt("给你的 DIY 声音拼贴快照起个名字：", defaultName);
        if (name !== null) {
          SIXEYES.Store.saveCollageSnapshot(name.trim() || defaultName);
          SIXEYES.UI.toast("已保存拼贴快照至本地磁带库");
        }
      };
    }
  }

  function renderAll() {
    renderSongCatalog();
    renderProgressionRow();
    renderChordXRay();
    renderStemsConsole();
    renderDrumMatrix();
    renderTheoryPanels();
    renderSnapshots();
  }

  SIXEYES.SequencerUI = {
    init,
    renderAll,
    updatePlayheadStep
  };
})(window);
