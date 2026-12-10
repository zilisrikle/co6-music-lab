/* ==========================================================================
   SIX EYES // Polarise Light Visualizer & Interactive XY Kaoss FX Pad
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  function initVisualizer() {
    const card = document.getElementById("visualizerCard");
    const canvas = document.getElementById("polarCanvas");
    const cursor = document.getElementById("xyCursor");
    const hudReadout = document.getElementById("xyReadout");
    if (!card || !canvas) return;

    const c = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dragging = false;
    let phase = 0;

    function resize() {
      const rect = card.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || 600;
      height = rect.height || 240;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function applyXY(clientX, clientY) {
      const rect = card.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));

      // Logarithmic cutoff 260 Hz .. 9000 Hz
      const freq = Math.round(260 * Math.pow(9000 / 260, nx));
      const qVal = +(0.8 + ny * 9.5).toFixed(1);
      const delayVal = +(0.08 + ny * 0.48).toFixed(2);

      const st = SIXEYES.Store.state;
      st.filterFreq = freq;
      st.filterQ = qVal;
      st.delayWet = delayVal;
      SIXEYES.Audio.updateFxParams();

      const filterSlider = document.getElementById("filterSlider");
      const filterVal = document.getElementById("filterVal");
      const delaySlider = document.getElementById("delaySlider");
      const delayValEl = document.getElementById("delayVal");
      if (filterSlider) filterSlider.value = freq;
      if (filterVal) filterVal.textContent = `${freq} Hz`;
      if (delaySlider) delaySlider.value = Math.round(delayVal * 100);
      if (delayValEl) delayValEl.textContent = `${Math.round(delayVal * 100)}%`;

      if (cursor) {
        cursor.style.left = `${nx * 100}%`;
        cursor.style.top = `${(1 - ny) * 100}%`;
        cursor.style.opacity = "1";
      }
      if (hudReadout) {
        hudReadout.textContent = `CUTOFF ${freq}Hz // Q ${qVal} // SPACE ${Math.round(delayVal * 100)}%`;
      }
    }

    card.addEventListener("pointerdown", (e) => {
      dragging = true;
      SIXEYES.Audio.ensureContext();
      card.setPointerCapture(e.pointerId);
      applyXY(e.clientX, e.clientY);
    });

    card.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      applyXY(e.clientX, e.clientY);
    });

    card.addEventListener("pointerup", () => {
      dragging = false;
    });

    function draw() {
      requestAnimationFrame(draw);
      if (!width || !height) resize();

      phase += 0.018;
      const data = SIXEYES.Audio.getAnalyserData();
      const kickPulse = data ? data.kickPulse : 0;

      // Deep Klein Cobalt Riso canvas with soft persistence
      c.fillStyle = "rgba(18, 34, 152, 0.34)";
      c.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;

      // Subtle dotted cream crosshairs
      c.strokeStyle = "rgba(250, 249, 239, 0.14)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, cy);
      c.lineTo(width, cy);
      c.moveTo(cx, 0);
      c.lineTo(cx, height);
      c.stroke();

      // Orchid-Lavender & Cream airbrush radial glow
      const baseR = Math.min(width, height) * 0.24 + kickPulse * 18;
      const grad = c.createRadialGradient(cx, cy, baseR * 0.12, cx, cy, baseR * 2.3);
      grad.addColorStop(0, "rgba(235, 179, 234, 0.62)");
      grad.addColorStop(0.4, "rgba(223, 148, 222, 0.28)");
      grad.addColorStop(0.75, "rgba(23, 50, 232, 0.08)");
      grad.addColorStop(1, "rgba(14, 24, 112, 0)");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(cx, cy, baseR * 2.3, 0, Math.PI * 2);
      c.fill();

      // Polar spectrum ring (64 rays in orchid lavender & warm cream)
      const bins = 64;
      for (let i = 0; i < bins; i++) {
        const angle = (i / bins) * Math.PI * 2 - Math.PI / 2 + phase * 0.2;
        const amp = data ? data.freq[i % data.freq.length] / 255 : (Math.sin(phase * 2 + i * 0.4) * 0.5 + 0.5) * 0.16;
        const inner = baseR * 0.72;
        const outer = baseR * 0.82 + amp * 58;

        const x1 = cx + Math.cos(angle) * inner;
        const y1 = cy + Math.sin(angle) * inner;
        const x2 = cx + Math.cos(angle) * outer;
        const y2 = cy + Math.sin(angle) * outer;

        c.strokeStyle = amp > 0.45 ? "rgba(250, 249, 239, 0.94)" : "rgba(235, 179, 234, 0.72)";
        c.lineWidth = amp > 0.45 ? 2 : 1.25;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }

      // Inner crisp cream vinyl ring
      c.strokeStyle = "rgba(250, 249, 239, 0.74)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(cx, cy, baseR * 0.7, 0, Math.PI * 2);
      c.stroke();

      // Horizontal waveform ribbon in warm cream with orchid glow
      c.beginPath();
      const waveLen = data ? data.wave.length : 96;
      for (let i = 0; i < waveLen; i++) {
        const x = (i / (waveLen - 1)) * width;
        const sample = data
          ? (data.wave[i] - 128) / 128
          : Math.sin(i * 0.18 + phase * 3) * 0.08;
        const y = cy + sample * (height * 0.34);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = "rgba(250, 249, 239, 0.9)";
      c.lineWidth = 1.8;
      c.shadowColor = "#ebb3ea";
      c.shadowBlur = 14;
      c.stroke();
      c.shadowBlur = 0;
    }

    window.addEventListener("resize", resize);
    resize();
    draw();
  }

  SIXEYES.Visualizer = { init: initVisualizer };
})(window);
