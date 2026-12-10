/* ==========================================================================
   SIX EYES // Fun Theory Arcade: Ear Gym Game + Vibe Chord Alchemy Recipes
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const EAR_CHORDS = [
    { id: "maj",   label: "大三和弦 Major (明亮稳定)",   suffix: "" },
    { id: "min",   label: "小三和弦 Minor (深沉忧郁)",   suffix: "m" },
    { id: "maj7",  label: "大七和弦 Maj7 (透明治愈)",    suffix: "maj7" },
    { id: "m7",    label: "小七和弦 m7 (放克微醺)",      suffix: "m7" },
    { id: "dom7",  label: "属七和弦 Dom7 (蓝调张力)",    suffix: "7" },
    { id: "sus4",  label: "挂四和弦 Sus4 (悬浮开阔)",    suffix: "sus4" }
  ];

  let arcadeMode = "chordColor"; // chordColor | spotWrong
  let streak = 0;
  let bestStreak = 0;
  let currentQuestion = null;
  let answered = false;

  function renderRecipes() {
    const grid = document.getElementById("recipeGrid");
    if (!grid) return;
    grid.innerHTML = "";

    SIXEYES.Recipes.CHORD_RECIPES.forEach((rec) => {
      const card = document.createElement("div");
      card.className = "recipe-card";
      card.innerHTML = `
        <div>
          <span class="tag-label outline" style="margin-bottom:8px;">${rec.tag}</span>
          <div style="font-size:15px; font-weight:800; margin-bottom:5px;">${rec.title}</div>
          <div style="font-family:var(--font-mono); font-size:12px; font-weight:700; color:var(--cobalt); margin-bottom:6px;">
            ${rec.chords.join(" → ")}
          </div>
          <p style="font-size:12px; color:var(--ink-secondary); line-height:1.5;">${rec.desc}</p>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-hairline);">
          <span style="font-family:var(--font-mono); font-size:10.5px; color:var(--ink-muted);">${rec.bpm} BPM</span>
          <span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--cobalt);">▶ 注入工作台 →</span>
        </div>
      `;

      card.onclick = () => {
        SIXEYES.Store.applyRecipe(rec);
        SIXEYES.App.switchTab("studio");
        SIXEYES.Audio.start();
        SIXEYES.UI.toast(`已加载配方「${rec.title}」并启动播放！`);
      };
      grid.appendChild(card);
    });
  }

  function generateQuestion() {
    const T = SIXEYES.Theory;
    answered = false;

    if (arcadeMode === "chordColor") {
      const roots = ["C", "D", "E", "F", "G", "A", "Bb", "Eb"];
      const root = roots[Math.floor(Math.random() * roots.length)];
      const target = EAR_CHORDS[Math.floor(Math.random() * EAR_CHORDS.length)];
      const parsed = T.parseChordSymbol(root + target.suffix);

      // Pick 3 distractors + 1 correct
      const pool = EAR_CHORDS.filter((x) => x.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const options = [...pool, target].sort(() => Math.random() - 0.5);

      currentQuestion = {
        type: "chordColor",
        prompt: "仔细聆听这个和弦的情绪色彩，它属于哪一种和弦性质？",
        answerId: target.id,
        answerName: `${parsed.name}（${target.label}）`,
        chord: parsed,
        options: options.map((o) => ({ id: o.id, label: o.label }))
      };
    } else {
      // Spot the out-of-key note in a 5-note melody!
      const cMajor = [60, 62, 64, 65, 67, 69, 71, 72];
      const outNotes = [61, 63, 66, 68, 70];
      const melody = [];
      for (let i = 0; i < 5; i++) {
        melody.push(cMajor[Math.floor(Math.random() * cMajor.length)]);
      }
      const badIdx = Math.floor(Math.random() * 4) + 1; // index 1..4
      melody[badIdx] = outNotes[Math.floor(Math.random() * outNotes.length)];

      currentQuestion = {
        type: "spotWrong",
        prompt: "以下 5 个连续音符（C大调）中混入了一个「调外走音」，请找出是第几个音！",
        answerId: String(badIdx),
        answerName: `第 ${badIdx + 1} 个音 (${T.NOTE_SHARPS[melody[badIdx] % 12]})`,
        melody,
        options: [0, 1, 2, 3, 4].map((i) => ({ id: String(i), label: `第 ${i + 1} 个音` }))
      };
    }

    renderArcadeStage();
    playCurrentQuestion();
  }

  function playCurrentQuestion() {
    if (!currentQuestion) return;
    const ctx = SIXEYES.Audio.ensureContext();
    if (SIXEYES.Store.state.isPlaying) SIXEYES.Audio.stop();

    if (currentQuestion.type === "chordColor") {
      SIXEYES.Audio.playChord(currentQuestion.chord.midi, ctx.currentTime + 0.04, "ep", 0.95);
    } else {
      currentQuestion.melody.forEach((m, i) => {
        SIXEYES.Audio.playChord([m], ctx.currentTime + 0.05 + i * 0.34, "ep", 0.9);
      });
    }
  }

  function renderArcadeStage(feedbackText = "") {
    const stage = document.getElementById("arcadeStage");
    if (!stage) return;

    const scoreHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="display:flex; gap:8px;">
          <button class="btn btn-sm ${arcadeMode === "chordColor" ? "btn-cobalt" : ""}" id="modeChordBtn">盲听和弦色彩</button>
          <button class="btn btn-sm ${arcadeMode === "spotWrong" ? "btn-cobalt" : ""}" id="modeWrongBtn">音阶走音找茬</button>
        </div>
        <div style="font-family:var(--font-mono); font-size:12px;">
          COMBO <strong style="color:var(--cobalt); font-size:15px;">${streak}</strong>
          <span style="margin-left:10px; color:var(--ink-muted);">BEST ${bestStreak}</span>
        </div>
      </div>
    `;

    if (!currentQuestion) {
      stage.innerHTML = `
        ${scoreHtml}
        <div style="padding:26px 12px; text-align:center;">
          <div style="font-size:16px; font-weight:800; margin-bottom:8px;">EAR GYM // 六眼听音练耳挑战</div>
          <p style="font-size:12.5px; color:var(--ink-secondary); margin-bottom:16px;">用耳朵直接分辨大七、小七、属七的色彩情绪，或捕捉旋律中的调外音，建立真正的绝对乐感。</p>
          <button class="btn btn-cobalt btn-pill" id="startEarBtn">▶ 开始第一题</button>
        </div>
      `;
    } else {
      stage.innerHTML = `
        ${scoreHtml}
        <div style="font-size:14px; font-weight:700; margin-bottom:12px;">${currentQuestion.prompt}</div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="replayEarBtn">↺ 再听一遍</button>
          <button class="btn btn-sm" id="nextEarBtn">下一题 →</button>
        </div>
        <div class="arcade-options">
          ${currentQuestion.options.map((opt) => `
            <button class="arcade-opt" data-opt-id="${opt.id}">${opt.label}</button>
          `).join("")}
        </div>
        ${feedbackText ? `<div style="margin-top:14px; font-family:var(--font-mono); font-size:12px; font-weight:700; color:var(--cobalt);">${feedbackText}</div>` : ""}
      `;
    }

    // Bindings
    const mChord = stage.querySelector("#modeChordBtn");
    const mWrong = stage.querySelector("#modeWrongBtn");
    if (mChord) mChord.onclick = () => { arcadeMode = "chordColor"; generateQuestion(); };
    if (mWrong) mWrong.onclick = () => { arcadeMode = "spotWrong"; generateQuestion(); };

    const startBtn = stage.querySelector("#startEarBtn");
    if (startBtn) startBtn.onclick = generateQuestion;

    const replayBtn = stage.querySelector("#replayEarBtn");
    if (replayBtn) replayBtn.onclick = playCurrentQuestion;

    const nextBtn = stage.querySelector("#nextEarBtn");
    if (nextBtn) nextBtn.onclick = generateQuestion;

    stage.querySelectorAll(".arcade-opt").forEach((btn) => {
      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const chosen = btn.dataset.optId;
        const isRight = chosen === currentQuestion.answerId;

        if (isRight) {
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
          btn.classList.add("correct");
          if (currentQuestion.chord) SIXEYES.Piano.highlightNotes(currentQuestion.chord.midi);
          renderArcadeStage(`✦ 回答正确！答案正是 ${currentQuestion.answerName} — 连胜 ${streak}！`);
          const newBtn = stage.querySelector(`[data-opt-id="${chosen}"]`);
          if (newBtn) newBtn.classList.add("correct");
        } else {
          streak = 0;
          renderArcadeStage(`× 差一点！正确答案是 ${currentQuestion.answerName}，点「再听一遍」感受它的色彩吧。`);
          const wrongEl = stage.querySelector(`[data-opt-id="${chosen}"]`);
          const rightEl = stage.querySelector(`[data-opt-id="${currentQuestion.answerId}"]`);
          if (wrongEl) wrongEl.classList.add("wrong");
          if (rightEl) rightEl.classList.add("correct");
        }
      };
    });
  }

  function init() {
    renderRecipes();
    renderArcadeStage();
  }

  SIXEYES.EarGym = { init };
})(window);
