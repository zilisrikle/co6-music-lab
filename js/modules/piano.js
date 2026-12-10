/* ==========================================================================
   SIX EYES // 2-Octave Luminous Piano + Scale Lock Solo Mode + QWERTY Mapping
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const KEY_MAP = {
    a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66,
    g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ";": 76
  };

  const MIDI_TO_HINT = Object.fromEntries(
    Object.entries(KEY_MAP).map(([k, m]) => [m, k.toUpperCase()])
  );

  function snapToScale(midi) {
    const scale = SIXEYES.Store.state.scaleMidi;
    if (!SIXEYES.Store.state.scaleLock || !scale.length) return midi;
    if (scale.includes(midi)) return midi;
    // Find nearest in-scale note
    let best = scale[0];
    let bestDist = Infinity;
    for (const s of scale) {
      const d = Math.abs(s - midi);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  function playKeyNote(rawMidi) {
    const midi = snapToScale(rawMidi);
    SIXEYES.Audio.triggerSingleNote(midi);
    highlightNotes([midi], true);
    setTimeout(() => {
      if (!SIXEYES.Store.state.isPlaying) {
        highlightNotes([]);
      }
    }, 280);
  }

  function renderPiano() {
    const container = document.getElementById("pianoKeys");
    if (!container) return;
    container.innerHTML = "";

    const T = SIXEYES.Theory;
    const st = SIXEYES.Store.state;
    const scaleSet = new Set(st.scaleMidi);

    const whiteMidis = [];
    for (let m = 60; m <= 83; m++) {
      if (![1, 3, 6, 8, 10].includes(m % 12)) whiteMidis.push(m);
    }

    whiteMidis.forEach((m) => {
      const wk = document.createElement("div");
      wk.className = "white-key" + (scaleSet.has(m) ? " in-scale" : "");
      wk.dataset.midi = m;
      const hint = MIDI_TO_HINT[m] ? `<span class="key-hint">${MIDI_TO_HINT[m]}</span>` : "";
      wk.innerHTML = `${hint}<span>${T.NOTE_SHARPS[m % 12]}</span>`;
      wk.addEventListener("pointerdown", () => playKeyNote(m));
      container.appendChild(wk);
    });

    const blackPositions = [
      { m: 61, left: 5.0 }, { m: 63, left: 12.1 },
      { m: 66, left: 26.4 }, { m: 68, left: 33.6 }, { m: 70, left: 40.7 },
      { m: 73, left: 55.0 }, { m: 75, left: 62.1 },
      { m: 78, left: 76.4 }, { m: 80, left: 83.6 }, { m: 82, left: 90.7 }
    ];

    blackPositions.forEach((bp) => {
      const bk = document.createElement("div");
      bk.className = "black-key" + (scaleSet.has(bp.m) ? " in-scale" : "");
      bk.style.left = bp.left + "%";
      bk.dataset.midi = bp.m;
      bk.textContent = T.NOTE_SHARPS[bp.m % 12];
      bk.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        playKeyNote(bp.m);
      });
      container.appendChild(bk);
    });
  }

  function highlightNotes(midiArr, merge = false) {
    const activeSet = new Set(midiArr);
    document.querySelectorAll("#pianoKeys [data-midi]").forEach((el) => {
      const m = Number(el.dataset.midi);
      if (merge) {
        if (activeSet.has(m)) el.classList.add("active-note");
      } else {
        el.classList.toggle("active-note", activeSet.has(m));
      }
    });
  }

  function initKeyboardListeners() {
    window.addEventListener("keydown", (e) => {
      // Don't hijack typing inside inputs/textareas
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        SIXEYES.Audio.togglePlay();
        return;
      }
      const m = KEY_MAP[e.key.toLowerCase()];
      if (m && !e.repeat) {
        playKeyNote(m);
      }
    });

    const lockBtn = document.getElementById("scaleLockBtn");
    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        SIXEYES.Store.state.scaleLock = !SIXEYES.Store.state.scaleLock;
        lockBtn.classList.toggle("btn-cobalt", SIXEYES.Store.state.scaleLock);
        lockBtn.textContent = SIXEYES.Store.state.scaleLock
          ? "✦ 防跑调即兴: ON"
          : "✦ 防跑调即兴: OFF";
        SIXEYES.UI.toast(
          SIXEYES.Store.state.scaleLock
            ? "Scale Lock 已开启：随便按电脑键盘 A-L 都不会跑调！"
            : "Scale Lock 已关闭：恢复自由半音阶键盘"
        );
      });
    }

    const previewBtn = document.getElementById("previewScaleBtn");
    if (previewBtn) {
      previewBtn.addEventListener("click", () => {
        SIXEYES.Audio.playScalePreview(SIXEYES.Store.state.scaleMidi);
      });
    }
  }

  SIXEYES.Piano = {
    init: initKeyboardListeners,
    render: renderPiano,
    highlightNotes
  };
})(window);
