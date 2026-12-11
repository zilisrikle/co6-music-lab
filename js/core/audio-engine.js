/* ==========================================================================
   SIX EYES // Web Audio Polyphonic Synth, FX Rack, Recorder & MP3 DSP Analyzer
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  let ctx = null;
  let masterFilter = null;
  let duckGain = null;
  let reverbNode = null;
  let reverbWetGain = null;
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
  let textureSource = null;
  let textureLfo = null;
  let textureGain = null;
  let freesoundSource = null;
  let freesoundGain = null;
  let currentFreesoundName = "";

  let stepTimer = null;
  let stepCallbacks = new Set();
  let lastKickTime = 0;

  /**
   * Synthesize a lush, silky 2.6-second stereo studio hall reverb impulse response
   */
  function createHallImpulse(audioCtx, duration = 2.6, decay = 2.8) {
    const sr = audioCtx.sampleRate;
    const len = Math.floor(sr * duration);
    const impulse = audioCtx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        // Gentle early-reflection air + warm high-frequency damping
        const raw = (Math.random() * 2 - 1) * env;
        lp = lp * 0.62 + raw * 0.38;
        data[i] = lp * (i < sr * 0.03 ? 0.55 : 1.0);
      }
    }
    return impulse;
  }

  function humanJitter(rangeSec = 0.006) {
    if (!SIXEYES.Store.state.humanize) return 0;
    return (Math.random() * 2 - 1) * rangeSec;
  }

  function humanVel(base = 92, spread = 14) {
    if (!SIXEYES.Store.state.humanize) return base;
    return Math.max(24, Math.min(125, base + (Math.random() * 2 - 1) * spread));
  }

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

      // Lush Stereo Convolution Hall Reverb Send
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createHallImpulse(ctx, 2.7, 2.6);
      const reverbHp = ctx.createBiquadFilter();
      reverbHp.type = "highpass";
      reverbHp.frequency.value = 180;
      reverbWetGain = ctx.createGain();
      reverbWetGain.gain.value = SIXEYES.Store.state.reverbWet;

      reverbNode.connect(reverbHp);
      reverbHp.connect(reverbWetGain);
      reverbWetGain.connect(compressor);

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
      masterOut.gain.value = 0.92;
      recordDest = ctx.createMediaStreamDestination();

      duckGain.connect(masterFilter);
      masterFilter.connect(compressor);
      masterFilter.connect(reverbNode);
      masterFilter.connect(delayNode);

      compressor.connect(analyser);
      analyser.connect(masterOut);
      masterOut.connect(ctx.destination);
      masterOut.connect(recordDest);

      // Initialize smplr HD sampled instrument buses routing right into our Studio FX!
      if (SIXEYES.Sampler) {
        SIXEYES.Sampler.initBuses(ctx, {
          chords: duckGain,
          bass: duckGain,
          lead: masterFilter,
          drums: compressor
        });
        SIXEYES.Sampler.preloadForCurrentSong();
      }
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
    if (reverbWetGain) reverbWetGain.gain.setTargetAtTime(st.reverbWet, now, 0.03);
    delayWetGain.gain.setTargetAtTime(st.delayWet, now, 0.03);
    delayNode.delayTime.setTargetAtTime((60 / st.bpm) * 0.75, now, 0.05);
    toggleVinylNoise(st.vinylNoise);
    if (textureGain) textureGain.gain.setTargetAtTime(st.textureVol * 0.45, now, 0.05);
    if (freesoundGain) freesoundGain.gain.setTargetAtTime(st.textureVol * 0.7, now, 0.05);
  }

  // ---- Built-in Procedural Ambient Textures (Rain / Ocean / Club Air) ----
  function setAmbientTexture(mode) {
    ensureContext();
    SIXEYES.Store.state.ambientTexture = mode;

    if (textureSource) {
      try { textureSource.stop(); } catch {}
      textureSource.disconnect();
      textureSource = null;
    }
    if (textureLfo) {
      try { textureLfo.stop(); } catch {}
      textureLfo.disconnect();
      textureLfo = null;
    }
    if (mode === "none") return;

    // Create 4-second seamless pink/brown stereo atmospheric buffer
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        let sample = (b0 + b1 + b2) * 0.45;
        if (mode === "rain" && Math.random() > 0.996) {
          sample += (Math.random() * 2 - 1) * 0.25;
        }
        d[i] = sample;
      }
    }

    textureSource = ctx.createBufferSource();
    textureSource.buffer = buf;
    textureSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = mode === "rain" ? "bandpass" : "lowpass";
    filter.frequency.value = mode === "rain" ? 1600 : mode === "ocean" ? 420 : 280;
    filter.Q.value = mode === "rain" ? 0.6 : 1.1;

    textureGain = ctx.createGain();
    textureGain.gain.value = SIXEYES.Store.state.textureVol * 0.45;

    if (mode === "ocean") {
      // Gentle 0.14 Hz wave breathing modulation
      textureLfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      textureLfo.frequency.value = 0.14;
      lfoGain.gain.value = 260;
      textureLfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      textureLfo.start();
    }

    textureSource.connect(filter);
    filter.connect(textureGain);
    textureGain.connect(reverbNode);
    textureGain.connect(masterOut);
    textureSource.start();
  }

  // ---- Freesound.org Public Sample Loop Layer ----
  async function loadFreesoundLoop(previewUrl, name = "Freesound Texture") {
    ensureContext();
    stopFreesoundLoop();
    const res = await fetch(previewUrl);
    if (!res.ok) throw new Error("Audio fetch failed");
    const arr = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);

    freesoundSource = ctx.createBufferSource();
    freesoundSource.buffer = decoded;
    freesoundSource.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5200;

    freesoundGain = ctx.createGain();
    freesoundGain.gain.value = SIXEYES.Store.state.textureVol * 0.7;

    freesoundSource.connect(lp);
    lp.connect(freesoundGain);
    freesoundGain.connect(reverbNode);
    freesoundGain.connect(compressor);
    freesoundSource.start();
    currentFreesoundName = name;
    return name;
  }

  function stopFreesoundLoop() {
    if (freesoundSource) {
      try { freesoundSource.stop(); } catch {}
      freesoundSource.disconnect();
      freesoundSource = null;
    }
    currentFreesoundName = "";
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

  // ---- Bass Synthesizer (Hybrid HD Sampler + Warm Analog Fallback) ----
  function playBass(midi, time, style = "octave", dur = 0.18, vol = 0.42) {
    const t = Math.max(ctx.currentTime, time + humanJitter(0.004));
    if (SIXEYES.Sampler && ["uprightBass", "slap", "fingerBass"].includes(style)) {
      const ok = SIXEYES.Sampler.playNote(style, midi, t, Math.max(0.26, dur * 1.4), humanVel(Math.round(vol * 195), 10));
      if (ok) return;
    }

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freq = midiToFreq(midi);
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq, t);
    sub.type = "sine";

    if (style === "slap") {
      osc.type = "square";
      filter.type = "lowpass";
      filter.Q.value = 3.2;
      filter.frequency.setValueAtTime(1500, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + dur);
    } else if (style === "acidBass") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 9.5;
      filter.frequency.setValueAtTime(1800, t);
      filter.frequency.exponentialRampToValueAtTime(190, t + dur);
    } else if (style === "warmSub" || style === "uprightBass" || style === "fingerBass") {
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(360, t);
    } else {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(640, t);
      filter.frequency.exponentialRampToValueAtTime(160, t + dur);
    }

    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(duckGain);

    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.03);
    sub.stop(t + dur + 0.03);
  }

  // ---- Chord / Polyphonic Instrument (Hybrid HD smplr Samples + Humanized Strum!) ----
  function playChord(midiNotes, time, style = "ep", volScale = 0.78) {
    ensureContext();
    const dur = style === "pad" || style === "mellotron" ? 1.95
      : style === "grand" || style === "feltPiano" ? 1.35
      : style === "lofiKeys" || style === "jazzGuitar" ? 0.85
      : style === "clav" ? 0.28 : 0.62;

    const doHuman = SIXEYES.Store.state.humanize;
    const strumStep = doHuman
      ? (style === "jazzGuitar" ? 0.022 : style === "grand" || style === "feltPiano" || style === "ep" ? 0.014 : 0.007)
      : 0;

    // Try HD Studio Sampled Instrument first!
    if (SIXEYES.Sampler && SIXEYES.Sampler.PATCH_CATALOG[style]) {
      let playedAll = true;
      midiNotes.forEach((m, idx) => {
        const noteTime = Math.max(ctx.currentTime, time + idx * strumStep + humanJitter(0.004));
        const baseVel = (style === "feltPiano" ? 68 : style === "pad" || style === "mellotron" ? 76 : 90) * volScale;
        const ok = SIXEYES.Sampler.playNote(style, m, noteTime, dur, humanVel(baseVel, 12));
        if (!ok) playedAll = false;
      });
      if (playedAll) return;
    }

    // Warm Synth Fallback (while CDN sample finishes initial 0.8s load or if offline)
    midiNotes.forEach((m, idx) => {
      const noteTime = Math.max(ctx.currentTime, time + idx * strumStep + humanJitter(0.004));
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const freq = midiToFreq(m);
      osc.frequency.setValueAtTime(freq, noteTime);
      osc2.frequency.setValueAtTime(freq * (style === "lofiKeys" ? 1.005 : 1.0025), noteTime);

      if (style === "ep" || style === "jazzGuitar") {
        osc.type = "triangle";
        osc2.type = "sine";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(2200, noteTime);
        filter.frequency.exponentialRampToValueAtTime(920, noteTime + dur);
      } else if (style === "feltPiano" || style === "grand") {
        osc.type = "sine";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1400, noteTime);
        filter.frequency.exponentialRampToValueAtTime(520, noteTime + dur);
      } else if (style === "ravePiano" || style === "cp80") {
        osc.type = "sawtooth";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(3400, noteTime);
        filter.frequency.exponentialRampToValueAtTime(1150, noteTime + dur);
      } else if (style === "pad" || style === "mellotron") {
        osc.type = "sawtooth";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1150, noteTime);
      } else if (style === "clav") {
        osc.type = "square";
        osc2.type = "sawtooth";
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1650, noteTime);
        filter.Q.value = 1.4;
      } else {
        osc.type = "triangle";
        osc2.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1450, noteTime);
      }

      const perVoice = ((style === "pad" || style === "mellotron" ? 0.062 : 0.088) * volScale) / Math.max(1, Math.sqrt(midiNotes.length / 3));
      const atk = style === "pad" || style === "mellotron" ? 0.34 : style === "feltPiano" || style === "grand" ? 0.022 : 0.015;

      gain.gain.setValueAtTime(0.0008, noteTime);
      gain.gain.linearRampToValueAtTime(perVoice, noteTime + atk);
      gain.gain.exponentialRampToValueAtTime(0.0008, noteTime + dur);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(duckGain);

      osc.start(noteTime);
      osc2.start(noteTime);
      osc.stop(noteTime + dur + 0.06);
      osc2.stop(noteTime + dur + 0.06);
    });
  }

  // ---- Arp / Texture Instrument (Hybrid HD Sampler + Synth) ----
  function playArp(midi, time, style = "vibraphone", volScale = 0.65) {
    const t = Math.max(ctx.currentTime, time + humanJitter(0.006));
    if (SIXEYES.Sampler && SIXEYES.Sampler.PATCH_CATALOG[style]) {
      const pitch = style === "harp" || style === "bell" ? midi + 12 : midi;
      const ok = SIXEYES.Sampler.playNote(style, pitch, t, 0.38, humanVel(Math.round(84 * volScale), 14));
      if (ok) return;
    }

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    let pitch = midi + 12;
    let dur = 0.18;

    if (style === "acid") {
      osc.type = "sawtooth";
      filter.type = "lowpass";
      filter.Q.value = 9.0;
      filter.frequency.setValueAtTime(2600, t);
      filter.frequency.exponentialRampToValueAtTime(310, t + 0.15);
    } else if (style === "bell" || style === "vibraphone" || style === "harp") {
      osc.type = "sine";
      dur = 0.38;
      filter.type = "highshelf";
      filter.frequency.value = 2400;
      filter.gain.value = 4;
    } else if (style === "shimmer") {
      pitch = midi + 24;
      osc.type = "triangle";
      dur = 0.3;
      filter.type = "bandpass";
      filter.frequency.value = 3200;
      filter.Q.value = 1.2;
    } else {
      osc.type = "triangle";
      filter.type = "lowpass";
      filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(2000, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.15);
    }

    osc.frequency.setValueAtTime(midiToFreq(pitch), t);
    gain.gain.setValueAtTime(0.16 * volScale, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterFilter);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // ---- Motif Lead Synthesizer (Hybrid HD Sampled Leads + Warm Synth) ----
  function playMotifLead(midi, time, style = "vibraphone", volScale = 0.78) {
    ensureContext();
    const t = Math.max(ctx.currentTime, time + humanJitter(0.005));

    if (SIXEYES.Sampler && SIXEYES.Sampler.PATCH_CATALOG[style]) {
      const dur = style === "mellotronFlute" || style === "airyFlute" ? 0.65 : 0.48;
      const ok = SIXEYES.Sampler.playNote(style, midi, t, dur, humanVel(Math.round(96 * volScale), 12));
      if (ok) return;
    }

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freq = midiToFreq(midi);
    let dur = 0.36;
    let atk = 0.016;

    if (style === "bell" || style === "vibraphone" || style === "harp") {
      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);
      filter.type = "highshelf";
      filter.frequency.value = 2600;
      filter.gain.value = 4;
      dur = 0.46;
    } else if (style === "warmLead" || style === "nylonGuitar") {
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.004, t);
      filter.type = "lowpass";
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(2100, t);
      filter.frequency.exponentialRampToValueAtTime(640, t + 0.36);
      dur = 0.42;
      atk = 0.025;
    } else if (style === "pluckLead" || style === "marimba") {
      osc.type = "triangle";
      osc2.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.002, t);
      filter.type = "lowpass";
      filter.Q.value = 2.8;
      filter.frequency.setValueAtTime(3000, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.24);
      dur = 0.28;
    } else if (style === "airyFlute" || style === "mellotronFlute") {
      osc.type = "sine";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 0.998, t);
      filter.type = "lowpass";
      filter.frequency.value = 1750;
      dur = 0.56;
      atk = 0.06;
    } else {
      osc.type = "sawtooth";
      osc2.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 0.997, t);
      filter.type = "lowpass";
      filter.Q.value = 8.0;
      filter.frequency.setValueAtTime(2600, t);
      filter.frequency.exponentialRampToValueAtTime(360, t + 0.28);
      dur = 0.3;
    }

    const peak = 0.19 * volScale;
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(peak, t + atk);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterFilter);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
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

    // 1. Drums (Hybrid Real Sampled DrumMachine + Punchy Analog Fallback!)
    if (isStemAudible("drums", sectionStems) && st.drumPattern) {
      const v = st.stems.drums.vol;
      const dStyle = st.stems.drums.style;
      if (st.drumPattern.kick[stepInBar]) {
        lastKickTime = performance.now();
        if (st.sidechain && duckGain) {
          duckGain.gain.cancelScheduledValues(now);
          duckGain.gain.setValueAtTime(0.32, now);
          duckGain.gain.exponentialRampToValueAtTime(1.0, now + 0.2);
        }
        if (!(SIXEYES.Sampler && SIXEYES.Sampler.playDrumHit(dStyle, "kick", now, humanVel(104 * v, 6)))) {
          playKick(now, 0.85 * v);
        }
      }
      if (st.drumPattern.clap[stepInBar]) {
        const t = Math.max(ctx.currentTime, now + humanJitter(0.004));
        if (!(SIXEYES.Sampler && SIXEYES.Sampler.playDrumHit(dStyle, "clap", t, humanVel(94 * v, 10)))) {
          playClap(t, 0.42 * v);
        }
      }
      if (st.drumPattern.ch[stepInBar]) {
        const t = Math.max(ctx.currentTime, now + humanJitter(0.006));
        const vel = stepInBar % 4 === 0 ? 78 * v : 54 * v;
        if (!(SIXEYES.Sampler && SIXEYES.Sampler.playDrumHit(dStyle, "ch", t, humanVel(vel, 12)))) {
          playHat(t, false, 0.2 * v);
        }
      }
      if (st.drumPattern.oh[stepInBar]) {
        const t = Math.max(ctx.currentTime, now + humanJitter(0.005));
        if (!(SIXEYES.Sampler && SIXEYES.Sampler.playDrumHit(dStyle, "oh", t, humanVel(76 * v, 10)))) {
          playHat(t, true, 0.24 * v);
        }
      }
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
          playBass(note, now, bStyle, 0.18, v);
        }
      } else if (bStyle === "acidBass") {
        if ([0, 2, 3, 6, 8, 11, 14].includes(stepInBar)) {
          const note = stepInBar === 11 ? chord.bass + 7 : chord.bass;
          playBass(note, now, bStyle, 0.15, v);
        }
      } else {
        // warmSub, uprightBass, fingerBass
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
          const note = stepInBar === 6 ? chord.bass + 7 : chord.bass;
          playBass(note, now, bStyle, 0.48, v);
        }
      }
    }

    // 3. Chords
    if (isStemAudible("chords", sectionStems)) {
      const cStyle = st.stems.chords.style;
      const v = st.stems.chords.vol;
      if (cStyle === "pad" || cStyle === "mellotron") {
        if (stepInBar === 0) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "feltPiano" || cStyle === "grand") {
        if (stepInBar === 0 || stepInBar === 10) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "ravePiano" || cStyle === "cp80") {
        if ([0, 3, 6, 10, 12].includes(stepInBar)) playChord(chord.midi, now, cStyle, v);
      } else if (cStyle === "clav" || cStyle === "jazzGuitar") {
        if ([0, 3, 6, 10, 14].includes(stepInBar)) playChord(chord.midi, now, cStyle, v);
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
      } else if (aStyle === "bell" || aStyle === "vibraphone" || aStyle === "marimba" || aStyle === "nylonGuitar") {
        if ([0, 4, 7, 12, 14].includes(stepInBar)) playArp(arpNote, now, aStyle, v);
      } else if (aStyle === "shimmer" || aStyle === "harp" || aStyle === "mellotronFlute") {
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
    setAmbientTexture,
    loadFreesoundLoop,
    stopFreesoundLoop,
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
