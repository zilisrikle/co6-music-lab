/* ==========================================================================
   SIX EYES // Song Input, Smart Progression Parser, Tap Tempo,
   Local MP3/WAV Real DSP Analyzer & Extensible JSON Library Import/Export
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let tapTimes = [];

  function initSongIngest() {
    const titleEl = document.getElementById("ingestTitle");
    const artistEl = document.getElementById("ingestArtist");
    const genreEl = document.getElementById("ingestGenre");
    const bpmEl = document.getElementById("ingestBpm");
    const chordsEl = document.getElementById("ingestChords");
    const previewEl = document.getElementById("ingestLivePreview");
    const submitBtn = document.getElementById("ingestSubmitBtn");
    const tapBtn = document.getElementById("tapTempoBtn");
    const dropzone = document.getElementById("audioDropzone");
    const fileInput = document.getElementById("audioFileInput");
    const dspResult = document.getElementById("dspAnalysisResult");

    if (!chordsEl) return;

    function updateLivePreview() {
      const T = SIXEYES.Theory;
      const chords = T.parseProgressionText(chordsEl.value);
      const detected = T.detectKeyAndMode(chords);
      const romans = chords.map((c) => T.computeRoman(c, detected.rootPc, detected.modeId));

      previewEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <span class="tag-label cobalt">实时乐理推演 PREVIEW</span>
          <span style="font-family:var(--font-mono); font-size:11.5px; font-weight:700; color:var(--cobalt);">推演调式：${detected.label}</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
          ${chords.map((c, i) => `
            <div style="border:1px solid var(--border-glass); border-radius:10px; background:rgba(255,255,255,0.78); padding:8px; text-align:center;">
              <div style="font-family:var(--font-mono); font-size:10px; color:var(--cobalt); font-weight:700;">${romans[i]}</div>
              <div style="font-size:16px; font-weight:800;">${c.name}</div>
              <div style="font-family:var(--font-mono); font-size:9.5px; color:var(--ink-muted);">${c.notes.join("-")}</div>
            </div>
          `).join("")}
        </div>
      `;
    }

    chordsEl.addEventListener("input", updateLivePreview);
    updateLivePreview();

    // Quick chord progression template pills
    document.querySelectorAll("[data-quick-prog]").forEach((btn) => {
      btn.onclick = () => {
        chordsEl.value = btn.dataset.quickProg;
        if (btn.dataset.quickBpm) bpmEl.value = btn.dataset.quickBpm;
        updateLivePreview();
      };
    });

    // Interactive Tap Tempo
    if (tapBtn) {
      tapBtn.onclick = () => {
        const now = performance.now();
        if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2200) {
          tapTimes = [];
        }
        tapTimes.push(now);
        if (tapTimes.length > 6) tapTimes.shift();
        if (tapTimes.length >= 2) {
          let sum = 0;
          for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
          const avgMs = sum / (tapTimes.length - 1);
          const bpm = Math.max(60, Math.min(180, Math.round(60000 / avgMs)));
          bpmEl.value = bpm;
          tapBtn.textContent = `TAP TEMPO (${bpm} BPM)`;
        }
      };
    }

    // Submit & Deconstruct Song into Studio!
    if (submitBtn) {
      submitBtn.onclick = () => {
        const T = SIXEYES.Theory;
        const title = (titleEl.value || "").trim() || "未命名灵感曲目";
        const artist = (artistEl.value || "").trim() || "MY FAVORITE";
        const genre = genreEl.value || "DISCO/HOUSE";
        const bpm = Math.max(60, Math.min(180, Number(bpmEl.value) || 120));
        const chords = T.parseProgressionText(chordsEl.value);
        const detected = T.detectKeyAndMode(chords);
        chords.forEach((c) => { c.roman = T.computeRoman(c, detected.rootPc, detected.modeId); });

        // Pick fitting default stems by genre
        const stemMap = {
          "JAZZ/NEO-SOUL": { drums: "neojazz", bass: "warmSub", chords: "ep", arp: "shimmer" },
          "ELECTRONIC":    { drums: "minimal", bass: "rolling", chords: "pad", arp: "pluck" },
          "DISCO/HOUSE":   { drums: "disco", bass: "octave", chords: "ep", arp: "pluck" },
          "AMBIENT/OST":   { drums: "ambient", bass: "warmSub", chords: "feltPiano", arp: "bell" },
          "INDIE/POP":     { drums: "lofi", bass: "warmSub", chords: "lofiKeys", arp: "shimmer" },
          "LATIN/URBANO":  { drums: "dembow", bass: "warmSub", chords: "pad", arp: "pluck" }
        };

        const analysis = T.generateAutoAnalysis(title, artist, bpm, detected, chords);
        SIXEYES.Store.addCustomSong({
          title,
          artist,
          genre,
          bpm,
          rootPc: detected.rootPc,
          modeId: detected.modeId,
          chordSymbols: chords.map((c) => c.name),
          stems: stemMap[genre] || stemMap["DISCO/HOUSE"],
          analysis
        });

        SIXEYES.App.switchTab("studio");
        SIXEYES.Audio.start();
        SIXEYES.UI.toast(`已拆解并入库：${artist} — ${title}（${detected.label}）`);
      };
    }

    // Local Audio File Dropzone (Real Web Audio DSP BPM & Key Analysis)
    async function handleAudioFile(file) {
      if (!file) return;
      dspResult.innerHTML = `<div style="font-family:var(--font-mono); font-size:11.5px; color:var(--cobalt);">正在离线解码音频并进行 FFT 音高轮廓与节拍峰值计算，请稍候...</div>`;
      try {
        const res = await SIXEYES.Audio.analyzeAudioFile(file);
        const cleanTitle = file.name.replace(/\.[^.]+$/, "");
        titleEl.value = cleanTitle;
        artistEl.value = "LOCAL AUDIO DSP";
        bpmEl.value = res.bpm;
        chordsEl.value = res.suggestedChords.join(" - ");
        updateLivePreview();

        dspResult.innerHTML = `
          <div style="border:1px solid var(--cobalt); background:var(--cobalt-soft); padding:10px 12px; font-family:var(--font-mono); font-size:11px;">
            <div style="font-weight:800; color:var(--cobalt); margin-bottom:4px;">✦ DSP 音频基因扫描完成：${file.name}</div>
            <div>估算速度：<b>${res.bpm} BPM</b> · 估算调性：<b>${res.keyLabel}</b> · 时长：${Math.round(res.duration)}s</div>
            <div style="margin-top:4px;">已自动填入匹配和弦草稿 <code>${res.suggestedChords.join(" → ")}</code>，你可以微调后点击「拆解并送入拼贴台」！</div>
          </div>
        `;
        SIXEYES.UI.toast(`本地音频分析完成：${res.bpm} BPM / ${res.keyLabel}`);
      } catch (err) {
        dspResult.innerHTML = `<div style="color:var(--warn-accent); font-family:var(--font-mono); font-size:11px;">音频解码失败：请拖入标准 MP3 / WAV / M4A 音频文件。</div>`;
      }
    }

    if (dropzone && fileInput) {
      dropzone.onclick = () => fileInput.click();
      fileInput.onchange = (e) => handleAudioFile(e.target.files[0]);
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        handleAudioFile(e.dataTransfer.files[0]);
      });
    }

    // Export / Import JSON Song Packs (True Extensibility!)
    const exportBtn = document.getElementById("exportJsonBtn");
    const importBtn = document.getElementById("importJsonBtn");
    const importFile = document.getElementById("importJsonFile");

    if (exportBtn) {
      exportBtn.onclick = () => {
        const blob = new Blob([SIXEYES.Store.exportLibraryJSON()], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `sixeyes-song-pack-${Date.now()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        SIXEYES.UI.toast("已导出自定义曲库与拼贴快照 JSON 拓展包");
      };
    }

    if (importBtn && importFile) {
      importBtn.onclick = () => importFile.click();
      importFile.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          SIXEYES.Store.importLibraryJSON(text);
          SIXEYES.UI.toast("已成功导入曲库 JSON 拓展包！");
        } catch {
          SIXEYES.UI.toast("JSON 格式解析失败，请检查文件");
        }
      };
    }
  }

  SIXEYES.SongIngest = { init: initSongIngest };
})(window);
