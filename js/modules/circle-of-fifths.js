/* ==========================================================================
   SIX EYES // Interactive Transposing Circle of Fifths + Constellation Lines
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  function renderCircleOfFifths(svgEl) {
    if (!svgEl) return;
    const T = SIXEYES.Theory;
    const st = SIXEYES.Store.state;
    const activeIdx = st.cofIndex;

    // Map each chord's rootPc to its position index on the Circle of Fifths
    const chordCofIndices = st.chords.map((c) => {
      const idx = T.COF_MAJOR_PCS.indexOf(c.rootPc);
      return idx >= 0 ? idx : 0;
    });

    const getPos = (idx, radius) => {
      const angle = (idx * 30 - 90) * (Math.PI / 180);
      return {
        x: 110 + radius * Math.cos(angle),
        y: 110 + radius * Math.sin(angle)
      };
    };

    let html = `
      <defs>
        <radialGradient id="cofGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#df94de" stop-opacity="0.45"/>
          <stop offset="68%" stop-color="#df94de" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#faf9ef" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="110" cy="110" r="102" fill="rgba(250,249,239,0.82)" stroke="rgba(23,50,232,0.34)" stroke-width="1.4"/>
      <circle cx="110" cy="110" r="64" fill="url(#cofGlow)" stroke="rgba(23,50,232,0.2)" stroke-width="1"/>
      <circle cx="110" cy="110" r="24" fill="rgba(250,249,239,0.92)" stroke="rgba(23,50,232,0.22)" stroke-width="1"/>
    `;

    // Progression constellation lines connecting active chords on the wheel
    if (chordCofIndices.length >= 2) {
      let points = chordCofIndices.map((idx) => {
        const p = getPos(idx, 64);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      });
      html += `<polygon points="${points.join(" ")}" fill="rgba(223,148,222,0.22)" stroke="#1732e8" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    }

    // Center tonic readout
    const tonicName = T.pcToName(st.rootPc, [5, 10, 3, 8, 1].includes(st.rootPc));
    html += `
      <text x="110" y="108" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#1732e8">${tonicName}</text>
      <text x="110" y="120" text-anchor="middle" font-family="monospace" font-size="7.5" fill="#5f6db8">${st.modeId.toUpperCase()}</text>
    `;

    T.COF_MAJORS.forEach((maj, i) => {
      const pOuter = getPos(i, 83);
      const pInner = getPos(i, 46);
      const isAct = i === activeIdx;
      const inProg = chordCofIndices.includes(i);

      html += `<g class="cof-node" data-cof-idx="${i}">`;
      if (isAct) {
        html += `<circle cx="${pOuter.x}" cy="${pOuter.y}" r="14" fill="#1732e8"/>`;
        html += `<circle cx="${pInner.x}" cy="${pInner.y}" r="12" fill="#df94de"/>`;
      } else if (inProg) {
        html += `<circle cx="${pOuter.x}" cy="${pOuter.y}" r="12" fill="rgba(223,148,222,0.38)" stroke="#1732e8" stroke-width="1"/>`;
      }

      html += `<text x="${pOuter.x}" y="${pOuter.y + 4}" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="${isAct ? "#faf9ef" : "#1732e8"}">${maj}</text>`;
      html += `<text x="${pInner.x}" y="${pInner.y + 3}" text-anchor="middle" font-family="monospace" font-size="8.5" font-weight="700" fill="${isAct ? "#1732e8" : "#5f6db8"}">${T.COF_MINORS[i]}</text>`;
      html += `</g>`;
    });

    svgEl.innerHTML = html;

    // Bind click-to-transpose on every key slice
    svgEl.querySelectorAll(".cof-node").forEach((node) => {
      node.addEventListener("click", () => {
        const idx = Number(node.getAttribute("data-cof-idx"));
        SIXEYES.Store.transposeToCofIndex(idx);
        const newRoot = T.pcToName(SIXEYES.Store.state.rootPc);
        SIXEYES.UI.toast(`已实时移调至 ${newRoot} ${T.MODES[SIXEYES.Store.state.modeId].name}`);
      });
    });
  }

  function renderAll() {
    document.querySelectorAll(".js-cof-svg").forEach((el) => renderCircleOfFifths(el));
  }

  SIXEYES.CircleOfFifths = { renderAll };
})(window);
