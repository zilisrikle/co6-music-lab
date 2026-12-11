/* ==========================================================================
   SIX EYES // Web Audio Polyphonic Synth, FX Rack, Recorder & MP3 DSP Analyzer
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let ctx = null;
  let masterFilter = null;
  let duckGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWetGain = null;
  let compressor = null;
  let analyser = null;
  let masterOut = null;
  let recordDest = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecording = false;
  let vinylSource = null;
  let vinylGain = null;

  let stepTimer = null;
  let stepCallbacks = new Set();
  let lastKickTime = 0;

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      ctx = new AudioCtx();

      // Master dynamics compressor
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;

      // Analyser for Polarise Visualizer
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      // Master DJ Lowpass Filter
      masterFilter = ctx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = SIXEYES.Store.state.filterFreq;
      masterFilter.Q.value = SIXEYES.Store.state.filterQ;

      // Sidechain Ducking Bus (chords, pad, bass route through here)
      duckGain = ctx.createGain();
      duckGain.gain.value = 1.0;

      // Stereo Delay FX send
      delayNode = ctx.createDelay(1.5);
      delayNode.delayTime.value = (60 / SIXEYES.Store.state.bpm) * 0.75; // dotted 8th
      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.34;
      const delayDamp = ctx.createBiquadFilter();
      delayDamp.type = "lowpass";
      delayDamp.frequency.value = 2600;
      delayWetGain = ctx.createGain();
      delayWetGain.gain.value = SIXEYES.Store.state.delayWet;

      delayNode.connect(delayDamp);
      delayDamp.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayDamp.connect(delayWetGain);
      delayWetGain.connect(compressor);

      // Master Output + Recording tap
      masterOut = ctx.createGain();
      masterOut.gain.value = 0.9;
      recordDest = ctx.createMediaStreamDestination();

      duckGain.connect(masterFilter);
      masterFilter.connect(compressor);
      masterFilter.connect(delayNode);

      compressor.connect(analyser);
      analyser.connect(masterOut);
      masterOut.connect(ctx.destination);
      masterOut.connect(recordDest);
    }

    if (ctx.state === "suspended") {
      ctx.resume();
    }
    return ctx;
  }

  function updateFxParams() {
    if (!ctx) return;
    const st = SIXEYES.Store.state;
    const now = ctx.currentTime;
    masterFilter.frequency.setTargetAtTime(st.filterFreq, now, 0.02);
    masterFilter.Q.setTargetAtTime(st.filterQ, now, 0.02);
    delayWetGain.gain.setTargetAtTime(st.delayWet, now, 0.03);
    delayNode.delayTime.setTargetAtTime((60 / st.bpm) * 0.75, now, 0.05);
    toggleVinylNoise(st.vinylNoise);
  }

  function toggleVinylNoise(enabled) {
    if (!ctx) return;
    if (enabled && !vinylSource) {
      const length = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const crackle = Math.random() > 0.9985 ? (Math.random() * 2 - 1) * 0.55 : 0;
        const hiss = (Math.random() * 2 - 1) * 0.015;
        data[i] = hiss + crackle;
      }
      vinylSource = ctx.createBufferSource();
      vinylSource.buffer = buf;
      vinylSource.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2200;
      bp.Q.value = 0.7;

      vinylGain = ctx.createGain();
      vinylGain.gain.value = 0.28;

      vinylSource.connect(bp);
      bp.connect(vinylGain);
      vinylGain.connect(masterOut);
      vinylSource.start();
    } else if (!enabled && vinylSource) {
      try { vinylSource.stop(); } catch {}
      vinylSource.disconnect();
      vinylSource = null;
    }
  }

  // ---- Drum Synthesizers ----
  function playKick(time, vol = 0.85) {
    const osc = ctx.createOscillator();
    const click = ctx.createOscillator();
    const gain = ctx.createGain();
    const clickGain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

    click.type = "triangle";
    click.frequency.setValueAtTime(920, time);
    click.frequency.exponentialRampToValueAtTime(120, time + 0.02);
    clickGain.gain.setValueAtTime(vol * 0.25, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

    osc.connect(gain);
    click.connect(clickGain);
    gain.connect(compressor);
    clickGain.connect(compressor);

    osc.start(time);
    click.start(time);
    osc.stop(time + 0.35);
    click.stop(time + 0.03);

    lastKickTime = performance.now();

    // Sidechain pump!
    if (SIXEYES.Store.state.sidechain && duckGain) {
      duckGain.gain.cancelScheduledValues(time);
      duckGain.gain.setValueAtTime(0.28, time);
      duckGain.gain.exponentialRampToValueAtTime(1.0, time + 0.2);
    }
  }

  function playClap(time, vol = 0.4) {
    const dur = 0.19;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Multi-tap clap envelope
      const t = i / ctx.sampleRate;
      const burst = (t < 0.012 || (t > 0.018 && t < 0.028) || t > 0.034) ? 1 : 0.25;
      d[i] = (Math.random() * 2 - 1) * burst;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1450;
    bp.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(masterFilter);
    noise.start(time);
  }

  function playHat(time, open = false, vol = 0.2) {
    const dur = open ? 0.24 : 0.048;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = open ? 6200 : 7800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(open ? vol : vol * 0.65, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(masterFilter);
    noise.start(time);
  }

  // ---- Bass Synthesizer ----
  function playBass(midi, time, style = "octave", dur = 0.18, vol = 0.42) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freq = midiToFreq(midi);
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq, time);
    sub.type = "sine";

    if (style === "slap") {
      osc.type = "square";
      filter.type = "lowpass";
      filter.Q.value = 3.5;
      filter.frequency.setValueAtTime(1600, time);
      filter.frequency.exponentialRampToValueAtTime(220, time + dur);
    } else if (style === "acidBass") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 10.5;
      filter.frequency.setValueAtTime(1900, time);
      filter.frequency.exponentialRampToValueAtTime(190, time + dur);
    } else if (style === "warmSub") {
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, time);
    } else {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(680, time);
      filter.frequency.exponentialRampToValueAtTime(160, time + dur);
    }

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(duckGain);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.03);
    sub.stop(time + dur + 0.03);
  }

  // ---- Chord / Polyphonic Synthesizer ----
  function playChord(midiNotes, time, style = "ep", volScale = 0.78) {
    ensureContext();
    const dur = style === "pad" ? 1.8 : style === "feltPiano" ? 1.25 : style === "lofiKeys" ? 0.76 : style === "clav" ? 0.22 : 0.44;

    midiNotes.forEach((m) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const freq = midiToFreq(m);
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * (style === "lofiKeys" ? 1.0055 : style === "feltPiano" ? 1.0015 : 1.003), time);

      if (style === "ep") {
        osc.type = "triangle";
        osc2.type = "sine";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(2600, time);
        filter.frequency.exponentialRampToValueAtTime(1050, time + dur);
      } else if (style === "feltPiano") {
        // Warm, intimate Sakamoto / Brian Eno muted felt piano
        osc.type = "sine";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1450, time);
        filter.frequency.exponentialRampToValueAtTime(580, time + dur);
      } else if (style === "ravePiano") {
        osc.type = "sawtooth";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(4000, time);
        filter.frequency.exponentialRampToValueAtTime(1350, time + dur);
      } else if (style === "pad") {
        osc.type = "sawtooth";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1300, time);
      } else if (style === "clav") {
        osc.type = "square";
        osc2.type = "sawtooth";
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1750, time);
        filter.Q.value = 1.4;
      } else {
        // lofiKeys
        osc.type = "triangle";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1550, time);
      }

      const perVoice = ((style === "pad" ? 0.068 : style === "feltPiano" ? 0.095 : 0.1) * volScale) / Math.max(1, Math.sqrt(midiNotes.length / 3));
      const atk = style === "pad" ? 0.32 : style === "feltPiano" ? 0.025 : style === "lofiKeys" ? 0.03 : 0.012;

      gain.gain.setValueAtTime(0.0008, time);
      gain.gain.linearRampToValueAtTime(perVoice, time + atk);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(duckGain);

      osc.start(time);
      osc2.start(time);
      osc.stop(time + dur + 0.06);
      osc2.stop(time + dur + 0.06);
    });
  }

  // ---- Arp / Lead Synthesizer ----
  function playArp(midi, time, style = "pluck", volScale = 0.65) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    let pitch = midi + 12;
    let dur = 0.16;

    if (style === "acid") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 9.5;
      filter.frequency.setValueAtTime(2900, time);
      filter.frequency.exponentialRampToValueAtTime(310, time + 0.15);
    } else if (style === "bell") {
      osc.type = "sine";
      dur = 0.35;
      filter.type = "highshelf";
      filter.frequency.value = 2400;
      filter.gain.value = 5;
    } else if (style === "shimmer") {
      pitch = midi + 24;
      osc.type = "triangle";
      dur = 0.28;
      filter.type = "bandpass";
      filter.frequency.value = 3400;
      filter.Q.value = 1.2;
    } else {
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(2200, time);
      filter.frequency.exponentialRampToValueAtTime(420, time + 0.14);
    }

    osc.frequency.setValueAtTime(midiToFreq(pitch), time);
    gain.gain.setValueAtTime(0.18 * volScale, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterFilter);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  // ---- Motif Lead Synthesizer (5 Expressive Melodic Lead Patches) ----
  function playMotifLead(midi, time, style = "bell", volScale = 0.78) {
    ensureContext();
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freq = midiToFreq(midi);
    let dur = 0.34;
    let atk = 0.014;

    if (style === "bell") {
      // Crystal Sakamoto / YMO glassy bell
      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 2, time);
      filter.type = "highshelf";
      filter.frequency.value = 2600;
      filter.gain.value = 4;
      dur = 0.46;
    } else if (style === "warmLead") {
      // Silky FKJ / analog synth lead
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.004, time);
      filter.type = "lowpass";
      filter.Q.value = 2.6;
      filter.frequency.setValueAtTime(2200, time);
      filter.frequency.exponentialRampToValueAtTime(680, time + 0.36);
      dur = 0.4;
      atk = 0.025;
    } else if (style === "pluckLead") {
      // Punchy French House / Fred again.. melodic pluck
      osc.type = "triangle";
      osc2.type = "square";
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.002, time);
      filter.type = "lowpass";
      filter.Q.value = 3.2;
      filter.frequency.setValueAtTime(3400, time);
      filter.frequency.exponentialRampToValueAtTime(420, time + 0.24);
      dur = 0.26;
    } else if (style === "airyFlute") {
      // Dreamy Brian Eno / Glass Animals breathy flute
      osc.type = "sine";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 0.998, time);
      filter.type = "lowpass";
      filter.frequency.value = 1800;
      dur = 0.56;
      atk = 0.06;
    } else {
      // acidLead (Nicolas Jaar / HVOB resonant lead)
      osc.type = "sawtooth";
      osc2.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 0.997, time);
      filter.type = "lowpass";
      filter.Q.value = 8.5;
      filter.frequency.setValueAtTime(2800, time);
      filter.frequency.exponentialRampToValueAtTime(360, time + 0.28);
      dur = 0.3;
    }

    const peak = 0.21 * volScale;
    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + atk);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterFilter);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
  }

  /**
   * Build an 8-note scale palette (degrees 0..7) starting from rootPc around octave 4
   */
  function getMotifScalePalette(rootPc, modeId) {
    const T = SIXEYES.Theory;
    const mode = T.MODES[modeId] || T.MODES.ionian;
    let base = 60 + rootPc; // C4..B4
    if (base > 67) base -= 12; // keep melody comfortable around F3..G5
    const notes = mode.intervals.map((iv) => base + iv);
    notes.push(base + 12); // degree 7 = octave root
    return notes;
  }

  /**
   * Transform a 16-step motif array (values 0..7 or null) using classical/electronic motif development!
   */
  function transformMotifSteps(steps, transform = "original") {
    const base = steps || [];
    if (transform === "off") return new Array(16).fill(null);
    if (transform === "original") return [...base];
    if (transform === "seqUp") {
      return base.map((deg) => (deg === null ? null : Math.min(7, deg + 2)));
    }
    if (transform === "seqDown") {
      return base.map((deg) => (deg === null ? null : Math.max(0, deg - 1)));
    }
    if (transform === "invert") {
      return base.map((deg) => (deg === null ? null : 7 - deg));
    }
    if (transform === "retrograde") {
      return [...base].reverse();
    }
    if (transform === "sparse") {
      return base.map((deg, idx) => (idx % 4 === 0 || idx === 6 || idx === 10 ? deg : null));
    }
    if (transform === "octUp") {
      // handled at pitch level (+12 semitones)
      return [...base];
    }
    return [...base];
  }

  function auditionMotif(steps, transform = "original", style = "bell") {
    ensureContext();
    const st = SIXEYES.Store.state;
    const palette = getMotifScalePalette(st.rootPc, st.modeId);
    const transformed = transformMotifSteps(steps, transform);
    const sixteenthSec = 60 / st.bpm / 4;
    const octShift = transform === "octUp" ? 12 : 0;
    const startTime = ctx.currentTime + 0.04;

    transformed.forEach((deg, i) => {
      if (deg !== null && palette[deg] !== undefined) {
        playMotifLead(palette[deg] + octShift, startTime + i * sixteenthSec, style, st.motif.vol);
      }
    });
  }

  function triggerSingleNote(midi) {
    ensureContext();
    playChord([midi], ctx.currentTime, SIXEYES.Store.state.stems.chords.style || "ep", 0.95);
  }

  function playScalePreview(midiNotes) {
    ensureContext();
    const now = ctx.currentTime;
    midiNotes.slice(0, 8).forEach((m, i) => {
      playArp(m - 12, now + i * 0.11, "bell", 0.8);
    });
  }

  // ---- Sequencer Engine (Supports both 4-bar Loop & Full Song Arranger!) ----
  function isStemAudible(name, sectionOverride = null) {
    if (sectionOverride) {
      return !!sectionOverride[name];
    }
    const stems = SIXEYES.Store.state.stems;
    const anySolo = Object.values(stems).some((s) => s.solo);
    if (anySolo) return stems[name].solo;
    return stems[name].on;
  }

  function getSongSectionAtBar(arrangement, globalBar) {
    let cursor = 0;
    for (let i = 0; i < arrangement.length; i++) {
      const len = arrangement[i].bars || 2;
      if (globalBar < cursor + len) {
        return { section: arrangement[i], sectionIdx: i, barInSection: globalBar - cursor };
      }
      cursor += len;
    }
    return null;
  }

  function runStep() {
    const st = SIXEYES.Store.state;
    if (!st.chords.length) return;

    const isSongMode = st.playMode === "song" && st.arrangement && st.arrangement.length > 0;
    let section = null;
    let sectionIdx = -1;
    let barInSection = 0;
    let totalSongBars = 0;
    let globalBar = Math.floor(st.currentStep / 16);
    const stepInBar = st.currentStep % 16;

    if (isSongMode) {
      totalSongBars = st.arrangement.reduce((sum, s) => sum + (s.bars || 2), 0);
      const loc = getSongSectionAtBar(st.arrangement, globalBar);
      if (!loc) {
        // Reached end of full song! Stop cleanly & finalize recording if active
        stop();
        if (isRecording) {
          toggleRecording();
        }
        if (SIXEYES.UI) SIXEYES.UI.toast("✦ 整首歌曲播放完成！");
        return;
      }
      section = loc.section;
      sectionIdx = loc.sectionIdx;
      barInSection = loc.barInSection;
      st.songPlayhead = {
        sectionIdx,
        barInSection,
        stepInBar,
        totalBars: totalSongBars,
        elapsedBars: globalBar
      };
    }

    const bar = globalBar % st.chords.length;
    const chord = st.chords[bar];
    st.activeBar = bar;

    // Swing offset on odd 16th steps
    const sixteenthSec = 60 / st.bpm / 4;
    const swingOffset = stepInBar % 2 === 1 ? sixteenthSec * st.swing * 0.45 : 0;
    const now = ctx.currentTime + swingOffset;

    // Apply per-section Energy / Filter Automation in Full Song Mode
    if (isSongMode && section && masterFilter && delayWetGain) {
      const progressInSection = (barInSection * 16 + stepInBar) / ((section.bars || 2) * 16);
      if (section.energy === "warm") {
        masterFilter.frequency.setTargetAtTime(1600, now, 0.08);
        delayWetGain.gain.setTargetAtTime(Math.max(st.delayWet, 0.24), now, 0.08);
      } else if (section.energy === "build") {
        const sweepFreq = 950 + progressInSection * 6200;
        masterFilter.frequency.setTargetAtTime(sweepFreq, now, 0.06);
        delayWetGain.gain.setTargetAtTime(0.32, now, 0.08);
      } else if (section.energy === "peak") {
        masterFilter.frequency.setTargetAtTime(7600, now, 0.06);
        delayWetGain.gain.setTargetAtTime(st.delayWet, now, 0.08);
      } else if (section.energy === "space") {
        masterFilter.frequency.setTargetAtTime(2200, now, 0.08);
        delayWetGain.gain.setTargetAtTime(0.48, now, 0.08);
      }
    }

    const sectionStems = isSongMode && section ? section.stems : null;

    // 1. Drums
    if (isStemAudible("drums", sectionStems) && st.drumPattern) {
      const v = st.stems.drums.vol;
      if (st.drumPattern.kick[stepInBar]) playKick(now, 0.85 * v);
      if (st.drumPattern.clap[stepInBar]) playClap(now, 0.42 * v);
      if (st.drumPattern.ch[stepInBar]) playHat(now, false, 0.2 * v);
      if (st.drumPattern.oh[stepInBar]) playHat(now, true, 0.24 * v);
    }

    // 2. Bass
    if (isStemAudible("bass", sectionStems)) {
      const bStyle = st.stems.bass.style;
      const v = st.stems.bass.vol * 0.5;
      if (bStyle === "octave") {
        if (stepInBar % 4 === 0) playBass(chord.bass, now, bStyle, 0.16, v);
        if (stepInBar % 4 === 2) playBass(chord.bass + 12, now, bStyle, 0.16, v);
      } else if (bStyle === "rolling") {
        if (stepInBar % 4 !== 0) playBass(chord.bass, now, bStyle, 0.12, v);
      } else if (bStyle === "slap") {
        if ([0, 3, 6, 8, 10, 14].includes(stepInBar)) {
          const note = stepInBar === 6 || stepInBar === 14 ? chord.bass + 12 : chord.bass;
          playBass(note, now, bStyle, 0.14, v);
        }
      } else if (bStyle === "acidBass") {
        if ([0, 2, 3, 6, 8, 11, 14].includes(stepInBar)) {
          const note = stepInBar === 11 ? chord.bass + 7 : chord.bass;
          playBass(note, now, bStyle, 0.15, v);
        }
      } else {
        if (stepInBar === 0 || stepInBar === 10) playBass(chord.bass, now, bStyle, 0.52, v);
      }
    }

    // 3. Chords
    if (isStemAudible("chords", sectionStems)) {
      const cStyle = st.stems.chords.style;
      const v = st.stems.chords.vol;
      if (cStyle === "pad") {
        if (stepInBar === 0) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "feltPiano") {
        if (stepInBar === 0 || stepInBar === 10) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "ravePiano") {
        if ([0, 3, 6, 10, 12].includes(stepInBar)) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "clav") {
        if ([0, 2, 6, 8, 11, 14].includes(stepInBar)) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "lofiKeys") {
        if (stepInBar === 0 || stepInBar === 10) playChord(chord.midi, now, cStyle, v);
      } else {
        if ([0, 6, 10, 14].includes(stepInBar)) playChord(chord.midi, now, cStyle, v);
      }
    }

    // 4. Arp
    if (isStemAudible("arp", sectionStems)) {
      const aStyle = st.stems.arp.style;
      const v = st.stems.arp.vol;
      const arpNote = chord.midi[stepInBar % chord.midi.length];
      if (aStyle === "acid") {
        if (stepInBar % 2 === 0 || stepInBar === 7 || stepInBar === 15) playArp(arpNote, now, aStyle, v);
      } else if (aStyle === "bell") {
        if ([0, 4, 7, 12, 14].includes(stepInBar)) playArp(arpNote, now, aStyle, v);
      } else if (aStyle === "shimmer") {
        if ([2, 6, 10, 14].includes(stepInBar)) playArp(arpNote, now, aStyle, v);
      } else {
        if (stepInBar % 2 === 1) playArp(arpNote, now, aStyle, v);
      }
    }

    // 5. Motif Lead Track!
    let motifPlayedMidi = null;
    const playMotifNow = isSongMode
      ? (section && section.stems.motif && section.motifTransform !== "off")
      : (st.motif && st.motif.onInStudio);

    if (playMotifNow && st.motif && Array.isArray(st.motif.steps)) {
      const transform = isSongMode ? section.motifTransform : (st.motif.previewTransform || "original");
      const activeSteps = transformMotifSteps(st.motif.steps, transform);
      const deg = activeSteps[stepInBar];
      if (deg !== null && deg !== undefined) {
        const palette = getMotifScalePalette(st.rootPc, st.modeId);
        const octShift = transform === "octUp" ? 12 : 0;
        const mMidi = palette[deg] + octShift;
        playMotifLead(mMidi, now, st.motif.style || "bell", st.motif.vol || 0.78);
        motifPlayedMidi = mMidi;
      }
    }

    stepCallbacks.forEach((cb) =>
      cb({ bar, stepInBar, chord, isSongMode, sectionIdx, barInSection, totalSongBars, globalBar, motifPlayedMidi })
    );

    if (isSongMode) {
      st.currentStep += 1;
    } else {
      st.currentStep = (st.currentStep + 1) % (st.chords.length * 16);
    }
  }

  function start(mode = "loop") {
    ensureContext();
    const st = SIXEYES.Store.state;
    st.playMode = mode;
    updateFxParams();
    st.isPlaying = true;
    st.currentStep = 0;
    if (mode === "song") {
      st.songPlayhead = { sectionIdx: 0, barInSection: 0, stepInBar: 0, totalBars: st.arrangement.reduce((a, b) => a + (b.bars || 2), 0), elapsedBars: 0 };
    }
    document.body.classList.add("is-playing");
    restartTimer();
    SIXEYES.Store.emit("playStateChanged");
  }

  function stop() {
    clearInterval(stepTimer);
    stepTimer = null;
    const st = SIXEYES.Store.state;
    st.isPlaying = false;
    st.activeBar = -1;
    st.songPlayhead.sectionIdx = -1;
    updateFxParams();
    document.body.classList.remove("is-playing");
    SIXEYES.Store.emit("playStateChanged");
  }

  function togglePlay() {
    if (SIXEYES.Store.state.isPlaying) stop();
    else start("loop");
  }

  function toggleFullSongPlay() {
    const st = SIXEYES.Store.state;
    if (st.isPlaying && st.playMode === "song") stop();
    else start("song");
  }

  function restartTimer() {
    if (!SIXEYES.Store.state.isPlaying) return;
    clearInterval(stepTimer);
    const ms = (60 / SIXEYES.Store.state.bpm / 4) * 1000;
    runStep();
    stepTimer = setInterval(runStep, ms);
  }

  function onStep(cb) {
    stepCallbacks.add(cb);
    return () => stepCallbacks.delete(cb);
  }

  // ---- Audio Recording Export ----
  function toggleRecording(onFinished) {
    ensureContext();
    if (!isRecording) {
      if (typeof MediaRecorder === "undefined") {
        alert("当前浏览器不支持直接音频录制导出。");
        return false;
      }
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(recordDest.stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `sixeyes-collage-${Date.now()}.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (onFinished) onFinished();
      };
      mediaRecorder.start();
      isRecording = true;
      if (!SIXEYES.Store.state.isPlaying) start();
      return true;
    } else {
      isRecording = false;
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
      return false;
    }
  }

  // ---- Real Local Audio File DSP Analyzer (BPM + Chromagram Key Detection) ----
  async function analyzeAudioFile(file) {
    ensureContext();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

    const sr = audioBuffer.sampleRate;
    const channelData = audioBuffer.getChannelData(0);
    // Analyze up to first 25 seconds for snappy browser performance
    const maxSamples = Math.min(channelData.length, sr * 25);

    // 1. BPM Estimation via energy envelope autocorrelation
    const hop = Math.floor(sr * 0.02); // 20ms frame
    const energies = [];
    for (let i = 0; i < maxSamples - hop; i += hop) {
      let sum = 0;
      for (let j = 0; j < hop; j += 4) {
        const v = channelData[i + j];
        sum += v * v;
      }
      energies.push(Math.sqrt(sum / (hop / 4)));
    }
    // Onset novelty (half-wave rectified diff)
    const novelty = energies.map((e, i) => (i > 0 ? Math.max(0, e - energies[i - 1]) : 0));

    let bestBpm = 120;
    let bestCorr = -1;
    const framesPerSec = sr / hop;
    for (let bpm = 76; bpm <= 156; bpm++) {
      const lag = Math.round((60 / bpm) * framesPerSec);
      if (lag <= 2 || lag >= novelty.length / 2) continue;
      let corr = 0;
      for (let i = 0; i < novelty.length - lag; i++) {
        corr += novelty[i] * novelty[i + lag];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestBpm = bpm;
      }
    }

    // 2. Chromagram Key Estimation via Goertzel pitch-class energy across octaves 3..5
    const chroma = new Array(12).fill(0);
    const windowSize = 4096;
    const startOffset = Math.min(Math.floor(channelData.length * 0.25), Math.max(0, channelData.length - windowSize * 8));
    const numFrames = Math.min(8, Math.floor((channelData.length - startOffset) / windowSize));

    for (let f = 0; f < numFrames; f++) {
      const offset = startOffset + f * windowSize;
      for (let midi = 48; midi <= 83; midi++) {
        const targetFreq = midiToFreq(midi);
        const k = Math.round((windowSize * targetFreq) / sr);
        const omega = (2 * Math.PI * k) / windowSize;
        const coeff = 2 * Math.cos(omega);
        let s0 = 0, s1 = 0, s2 = 0;
        for (let n = 0; n < windowSize; n++) {
          s0 = channelData[offset + n] + coeff * s1 - s2;
          s2 = s1;
          s1 = s0;
        }
        const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
        chroma[midi % 12] += Math.sqrt(Math.max(0, power));
      }
    }

    // Krumhansl-Schmuckler major/minor profiles
    const majProf = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
    const minProf = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

    let bestKey = { rootPc: 0, modeId: "ionian", score: -Infinity };
    for (let r = 0; r < 12; r++) {
      let majScore = 0, minScore = 0;
      for (let i = 0; i < 12; i++) {
        majScore += chroma[(r + i) % 12] * majProf[i];
        minScore += chroma[(r + i) % 12] * minProf[i];
      }
      if (majScore > bestKey.score) bestKey = { rootPc: r, modeId: "ionian", score: majScore };
      if (minScore > bestKey.score) bestKey = { rootPc: r, modeId: "aeolian", score: minScore };
    }

    const T = SIXEYES.Theory;
    const rootName = T.pcToName(bestKey.rootPc);
    const suggestedChords = bestKey.modeId === "ionian"
      ? [
          `${rootName}maj7`,
          `${T.pcToName(bestKey.rootPc + 9)}m7`,
          `${T.pcToName(bestKey.rootPc + 5)}maj7`,
          `${T.pcToName(bestKey.rootPc + 7)}7sus4`
        ]
      : [
          `${rootName}m7`,
          `${T.pcToName(bestKey.rootPc + 8)}maj7`,
          `${T.pcToName(bestKey.rootPc + 3)}maj7`,
          `${T.pcToName(bestKey.rootPc + 10)}6`
        ];

    return {
      duration: audioBuffer.duration,
      bpm: bestBpm,
      rootPc: bestKey.rootPc,
      rootName,
      modeId: bestKey.modeId,
      keyLabel: `${rootName} ${T.MODES[bestKey.modeId].name}`,
      suggestedChords,
      chroma
    };
  }

  function getAnalyserData() {
    if (!analyser) return null;
    const freq = new Uint8Array(analyser.frequencyBinCount);
    const wave = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(freq);
    analyser.getByteTimeDomainData(wave);
    return { freq, wave, kickPulse: Math.max(0, 1 - (performance.now() - lastKickTime) / 260) };
  }

  SIXEYES.Audio = {
    ensureContext,
    updateFxParams,
    togglePlay,
    toggleFullSongPlay,
    start,
    stop,
    restartTimer,
    onStep,
    playChord,
    playMotifLead,
    getMotifScalePalette,
    transformMotifSteps,
    auditionMotif,
    triggerSingleNote,
    playScalePreview,
    toggleRecording,
    analyzeAudioFile,
    getAnalyserData
  };
})(window);
