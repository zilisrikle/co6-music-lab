/* ==========================================================================
   SIX EYES // Main Application Bootstrap & Controller
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let toastTimer = null;

  function toast(msg) {
    const el = document.getElementById("toastEl");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  SIXEYES.UI = { toast };

  function switchTab(tabId) {
    SIXEYES.Store.state.activeTab = tabId;
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${tabId}`);
    });
    document.querySelectorAll(".rail-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    // Ensure Circle of Fifths, X-Ray & Song Studio are fresh when switching tabs
    SIXEYES.CircleOfFifths.renderAll();
    SIXEYES.SequencerUI.renderAll();
    if (SIXEYES.SongStudio) SIXEYES.SongStudio.renderAll();
  }

  function syncTransportUI() {
    const st = SIXEYES.Store.state;
    const playBtn = document.getElementById("playBtn");
    if (playBtn) {
      playBtn.textContent = st.isPlaying ? "■ 停止播放" : "▶ 启动拼贴播放";
      playBtn.classList.toggle("playing", st.isPlaying);
    }

    const bpmSlider = document.getElementById("bpmSlider");
    const bpmVal = document.getElementById("bpmVal");
    if (bpmSlider) bpmSlider.value = st.bpm;
    if (bpmVal) bpmVal.textContent = `${st.bpm}`;

    const filterSlider = document.getElementById("filterSlider");
    const filterVal = document.getElementById("filterVal");
    if (filterSlider) filterSlider.value = st.filterFreq;
    if (filterVal) filterVal.textContent = `${st.filterFreq} Hz`;

    const delaySlider = document.getElementById("delaySlider");
    const delayVal = document.getElementById("delayVal");
    if (delaySlider) delaySlider.value = Math.round(st.delayWet * 100);
    if (delayVal) delayVal.textContent = `${Math.round(st.delayWet * 100)}%`;

    const swingSlider = document.getElementById("swingSlider");
    const swingVal = document.getElementById("swingVal");
    if (swingSlider) swingSlider.value = Math.round(st.swing * 100);
    if (swingVal) swingVal.textContent = `${Math.round(st.swing * 100)}%`;

    const scBtn = document.getElementById("sidechainBtn");
    if (scBtn) {
      scBtn.classList.toggle("btn-cobalt", st.sidechain);
      scBtn.textContent = st.sidechain ? "PUMP: ON" : "PUMP: OFF";
    }

    const vinylBtn = document.getElementById("vinylBtn");
    if (vinylBtn) {
      vinylBtn.classList.toggle("btn-cobalt", st.vinylNoise);
      vinylBtn.textContent = st.vinylNoise ? "VINYL: ON" : "VINYL: OFF";
    }
  }

  function bindGlobalControls() {
    // Rail navigation
    document.querySelectorAll(".rail-nav-btn").forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });

    const heroImportBtn = document.getElementById("heroImportBtn");
    if (heroImportBtn) heroImportBtn.onclick = () => switchTab("ingest");

    // Play / Stop
    const playBtn = document.getElementById("playBtn");
    if (playBtn) playBtn.onclick = () => SIXEYES.Audio.togglePlay();

    // BPM Slider
    const bpmSlider = document.getElementById("bpmSlider");
    if (bpmSlider) {
      bpmSlider.oninput = (e) => {
        SIXEYES.Store.state.bpm = Number(e.target.value);
        document.getElementById("bpmVal").textContent = e.target.value;
        document.getElementById("specBpm").textContent = `${e.target.value} BPM`;
        SIXEYES.Audio.updateFxParams();
        SIXEYES.Audio.restartTimer();
      };
    }

    // Filter Slider
    const filterSlider = document.getElementById("filterSlider");
    if (filterSlider) {
      filterSlider.oninput = (e) => {
        SIXEYES.Store.state.filterFreq = Number(e.target.value);
        document.getElementById("filterVal").textContent = `${e.target.value} Hz`;
        SIXEYES.Audio.updateFxParams();
      };
    }

    // Space Delay Slider
    const delaySlider = document.getElementById("delaySlider");
    if (delaySlider) {
      delaySlider.oninput = (e) => {
        SIXEYES.Store.state.delayWet = Number(e.target.value) / 100;
        document.getElementById("delayVal").textContent = `${e.target.value}%`;
        SIXEYES.Audio.updateFxParams();
      };
    }

    // Swing Slider
    const swingSlider = document.getElementById("swingSlider");
    if (swingSlider) {
      swingSlider.oninput = (e) => {
        SIXEYES.Store.state.swing = Number(e.target.value) / 100;
        document.getElementById("swingVal").textContent = `${e.target.value}%`;
      };
    }

    // Sidechain Pump Toggle
    const scBtn = document.getElementById("sidechainBtn");
    if (scBtn) {
      scBtn.onclick = () => {
        SIXEYES.Store.state.sidechain = !SIXEYES.Store.state.sidechain;
        syncTransportUI();
        toast(SIXEYES.Store.state.sidechain ? "Sidechain 舞池抽吸已开启" : "Sidechain 抽吸已关闭");
      };
    }

    // Vinyl Texture Toggle
    const vinylBtn = document.getElementById("vinylBtn");
    if (vinylBtn) {
      vinylBtn.onclick = () => {
        SIXEYES.Audio.ensureContext();
        SIXEYES.Store.state.vinylNoise = !SIXEYES.Store.state.vinylNoise;
        SIXEYES.Audio.updateFxParams();
        syncTransportUI();
        toast(SIXEYES.Store.state.vinylNoise ? "已开启黑胶温暖底噪" : "已关闭黑胶底噪");
      };
    }

    // Record Audio Export Toggle
    const recBtn = document.getElementById("recordBtn");
    if (recBtn) {
      recBtn.onclick = () => {
        const active = SIXEYES.Audio.toggleRecording(() => {
          toast("拼贴音频录制完成，已自动下载 .webm 文件！");
        });
        recBtn.classList.toggle("recording", active);
        recBtn.textContent = active ? "● 停止并导出音频" : "● 录制导出";
        if (active) toast("开始实时录制你的声音拼贴（再次点击导出下载）");
      };
    }
  }

  function bootstrap() {
    bindGlobalControls();
    SIXEYES.SequencerUI.init();
    SIXEYES.Piano.init();
    SIXEYES.SongIngest.init();
    SIXEYES.EarGym.init();
    if (SIXEYES.SongStudio) SIXEYES.SongStudio.init();
    SIXEYES.Visualizer.init();

    // Subscribe to Store changes
    SIXEYES.Store.subscribe((state, reason) => {
      syncTransportUI();
      SIXEYES.SequencerUI.renderAll();
      SIXEYES.Piano.render();
      SIXEYES.CircleOfFifths.renderAll();
      if (SIXEYES.SongStudio) SIXEYES.SongStudio.renderAll();
      if (!state.isPlaying) {
        SIXEYES.Piano.highlightNotes([]);
      }
    });

    // Subscribe to real-time sequencer step ticks
    SIXEYES.Audio.onStep((payload) => {
      SIXEYES.SequencerUI.updatePlayheadStep(payload.bar, payload.stepInBar);
      const notes = payload.motifPlayedMidi
        ? [...payload.chord.midi, payload.motifPlayedMidi]
        : payload.chord.midi;
      SIXEYES.Piano.highlightNotes(notes);
      if (SIXEYES.SongStudio) SIXEYES.SongStudio.updatePlayhead(payload);
    });

    // Initial full paint
    syncTransportUI();
    SIXEYES.SequencerUI.renderAll();
    SIXEYES.Piano.render();
    SIXEYES.CircleOfFifths.renderAll();
    if (SIXEYES.SongStudio) SIXEYES.SongStudio.renderAll();
  }

  SIXEYES.App = { switchTab };
  document.addEventListener("DOMContentLoaded", bootstrap);
})(window);
