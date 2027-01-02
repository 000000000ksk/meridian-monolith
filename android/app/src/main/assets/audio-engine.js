'use strict';
  /* =========================================================================
   * 4. Web Audio API + Native Bridge Hook
   * ========================================================================= */
  const audioEl = new Audio();
  audioEl.loop = true;
  audioEl.crossOrigin = 'anonymous';
  let currentAudioUrl = null;
  let currentThumbUrl = null;

  let audioCtx = null, analyser = null, splitter = null, analyserL = null, analyserR = null;
  let mediaSrc = null, micStream = null, micSrc = null, fftBuf = null, waveBuf = null, fftBufL = null, fftBufR = null;
  const nativeFftRing = [];
  const audioMetrics = {
    bass: 0, mid: 0, treble: 0, onset: 0,
    peakBass: 0.24, peakMid: 0.22, peakTreble: 0.18, peakVocal: 0.18, bassAvg: 0.10,
    avgEnergy: 0.12, prevMT: 0, relPeak: 0, shock: -1.0, shockCooldown: 0, flowTime: 0,
    onsetTimes: [], lastPeakSec: -10, lastStrikeSec: -10, strikeRate: 1.0,
    estBpm: 112.0, bpmConf: 0.0, beatPhase: 0.0, beatIndex: 0, beatPulse: 0.0, barAccent: 0.0,
    shortEnergy: 0.10, longEnergy: 0.14, valleyEnergy: 0.14, climaxActive: false, climax: 0.0, pitch: 0.50,
    // Phase 3.9: 3-Layer Spatial Soundstage (Vocal Sustain + Hybrid Stereo/Virtual Panning + Coupled Wind)
    vocal: 0.0, prevVocal: 0.0, sustain: 0.0,
    drumPan: 0.0, drumHit: 0.0, drumSide: 1.0,
    vocalPan: 0.0, vocalSweepPhase: 0.0,
    highPan: 0.0, highSpark: 0.0,
    windX: 0.22, windVelX: 0.0,
    // Phase 3.11-3.12: Fluid Phase-Transition, Break Freeze/Release, Full-Canvas Expansion & Stage Lighting
    laminar: 0.0, turbulence: 0.0, quietGate: 0.0, impactZoom: 0.0,
    breakFreeze: 0.0, releaseBurst: 0.0, expand: 0.0, stageLight: 0.0,
    zoomSpring: 0.0, zoomVel: 0.0,
    // Phase 3.14: Psychoacoustic Tonality, Attack Slope, Reverb Tail & Silk Drift
    tonality: 0.50, attackSlope: 0.0, reverbTail: 0.0, silk: 0.0,
    prevEnergy: 0.0, prevFftMags: null,
    // Phase 3.16-3.17: Zero-latency pluck + Adaptive Beat-Locked Rhythm Engine
    pluck: 0.0, waveRmsAvg: 0.04,
    kickPulse: 0.0, snarePulse: 0.0, beatClock: 0.0, rhythmLock: 0.0,
    kickFluxAvg: 0.025, snareFluxAvg: 0.025,
    // Phase 3.18: Physical Acoustic Pressure Wavefront
    wavePhase: -1.0, waveAmp: 0.0, waveCooldown: 0.0,
    // Phase 3.19: Physical Momentum, Acoustic Suspension, 3D Orbital Shift & Air Tremor
    angularVel: 0.14, orbitPhase: 0.0, airViscosity: 0.18, tempoNorm: 0.35, geoExpand: 0.25, quietGlide: 0.0, timbrePiano: 0.25, timbreStrings: 0.25, timbreGuitar: 0.20, timbreDrums: 0.20,
    orbitMode: 0.30, orbitTilt: 0.22, orbitDir: 1.0, orbitDirTarget: 1.0, dirFlipCooldown: 0.0,
    hammer: 0.0, instPitch: 0.5, prevInstPitch: 0.5, pitchVel: 0.0, ostinato: 0.0, lastHammerSec: -10.0, prevRawEnergy: 0.0, genreWeights: [0.25, 0.25, 0.25, 0.25],
    inhale: 0.0, gravity: 0.0, heatHaze: 0.0, shimmer: 0.0,
    // Phase 3.20: Kick 3-Point Impact, Vacuum Freeze, Dolly-Zoom FOV, Color Temp & Hall Afterglow
    kickFlare: 0.0, vacuumFreeze: 0.0, dollyFov: 0.0, colorTemp: 0.0, afterglow: 0.0,
    lowBass: 0.0, crest: 0.35, zcr: 0.20, rolloff: 0.50,
    // Phase 3.36: 6-Slot Instant Photonic Sound-Cluster Ring Buffer (Kick / Snare / Hi-Hat / Pitch-Pluck / Vocal)
    evPos: new Float32Array(24),
    evMeta: new Float32Array(24),
    evSlots: Array.from({ length: 6 }, () => ({ x: 0, y: 0.08, z: 0, rad: 0.22, peak: 0, age: 9.0, dur: 0.14, type: 0, hue: 0.5 })),
    evCursor: 0,
    evCd: [0, 0, 0, 0, 0],
    evPrevBass: 0, evPrevMid: 0, evPrevTreble: 0, evPrevVocal: 0,
    evAvgBass: 0.08, evAvgMid: 0.08, evAvgTreble: 0.06, evSideFlip: 1.0,
    visStrength: 0.70,
    // Phase 3.44: Song-wide Peak Dynamic Range & 3D Acoustic Wave Undulation
    trackMaxEnergy: 0.56, trackPeakKey: '', trackPeakSaved: 0.56,
    songRange: 0.35, waveUndulate: 0.0, waveFreq: 0.45,
    // Phase 3.45: Continuous CPU-integrated wave phase + log-compressed sparse event envelope
    wavePhasePos: 0.0, waveSparseEnv: 0.0, waveEventCd: 0.0, waveEnergyAvg: 0.14,
    // Phase 3.47: 12-Semitone Pitch & Harmony Engine (chord transition, harmonic tension, pitch contour)
    chromaFlux: 0.0, harmonicTension: 0.0, pitchContour: 0.0, pitchBaseline: 0.50,
    chromaAvg: new Float32Array(12), chromaInit: false,
    // Phase 3.48: Chladni acoustic nodal pattern morphing state
    chladniIdxA: 0, chladniIdxB: 0, chladniMorph: 1.0, chladniCd: 2.0,
    chladniM: 2.0, chladniN: 3.0, chladniLift: 0.0
  };

  const SONG_PEAK_STORAGE_KEY = 'meridian_song_peaks';
  function normalizePeakKey(rawKey) {
    return String(rawKey || '').trim().toLowerCase().slice(0, 120);
  }
  function loadSongPeakCache() {
    try {
      const raw = localStorage.getItem(SONG_PEAK_STORAGE_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (_) { return {}; }
  }
  function saveSongPeakCache(normKey, peakVal) {
    if (!normKey || !(peakVal > 0.42)) return;
    try {
      const cache = loadSongPeakCache();
      const rounded = Math.round(Math.max(0.56, Math.min(1.25, peakVal)) * 1000) / 1000;
      if (cache[normKey] && cache[normKey] >= rounded) return;
      cache[normKey] = rounded;
      const keys = Object.keys(cache);
      if (keys.length > 120) {
        for (let i = 0; i < keys.length - 120; i++) delete cache[keys[i]];
      }
      localStorage.setItem(SONG_PEAK_STORAGE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }
  function resetSongDynamicRange(rawKey) {
    const normKey = normalizePeakKey(rawKey);
    const cache = loadSongPeakCache();
    const cached = normKey && typeof cache[normKey] === 'number' ? cache[normKey] : 0;
    const initPeak = (cached >= 0.42 && cached <= 1.25) ? Math.max(0.56, cached) : 0.56;
    audioMetrics.trackPeakKey = normKey;
    audioMetrics.trackMaxEnergy = initPeak;
    audioMetrics.trackPeakSaved = initPeak;
    audioMetrics.songRange = Math.min(audioMetrics.songRange, 0.35);
  }
  function prescanAudioFilePeak(file, rawKey) {
    if (!file || file.size > 48 * 1024 * 1024) return;
    const normKey = normalizePeakKey(rawKey);
    if (!normKey) return;
    const ctx = ensureAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return;
    file.arrayBuffer().then((ab) => ctx.decodeAudioData(ab.slice(0))).then((audioBuf) => {
      if (!audioBuf || audioMetrics.trackPeakKey !== normKey) return;
      const sr = audioBuf.sampleRate || 44100;
      const ch0 = audioBuf.getChannelData(0);
      const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : null;
      const winLen = Math.max(256, Math.floor(sr * 0.05));
      const stride = 4;
      const rmsList = [];
      for (let off = 0; off + winLen <= ch0.length; off += winLen) {
        let sum = 0.0, cnt = 0;
        for (let i = off; i < off + winLen; i += stride) {
          const s = ch1 ? 0.5 * (ch0[i] + ch1[i]) : ch0[i];
          sum += s * s;
          cnt++;
        }
        if (cnt > 0) rmsList.push(Math.sqrt(sum / cnt));
      }
      if (rmsList.length < 4) return;
      rmsList.sort((a, b) => a - b);
      const p98 = rmsList[Math.min(rmsList.length - 1, Math.floor(rmsList.length * 0.98))];
      const scannedPeak = Math.max(0.56, Math.min(1.15, p98 * 2.25));
      if (audioMetrics.trackPeakKey === normKey) {
        audioMetrics.trackMaxEnergy = Math.max(audioMetrics.trackMaxEnergy, scannedPeak);
        audioMetrics.trackPeakSaved = audioMetrics.trackMaxEnergy;
        saveSongPeakCache(normKey, audioMetrics.trackPeakSaved);
      }
    }).catch(() => {});
  }

  function spawnPhotonicCluster(typeId, strength, x, y, z, rad, dur, hue) {
    const idx = audioMetrics.evCursor;
    audioMetrics.evCursor = (idx + 1) % 6;
    const s = audioMetrics.evSlots[idx];
    s.x = x; s.y = y; s.z = z; s.rad = rad;
    s.peak = Math.max(0.18, Math.min(1.0, strength));
    s.age = 0.0;
    s.dur = dur;
    s.type = typeId;
    s.hue = hue;
  }

  // Phase 3.20: Split-Complementary (~162 deg) hue computation with monochrome silver/indigo fallback
  function computeSplitCompColor(rgb) {
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
    const d = maxC - minC;
    const sat = maxC > 0.001 ? d / maxC : 0.0;
    if (sat < 0.14) return [0.58, 0.76, 0.98]; // Monochrome fallback: luminous cool ice-indigo
    let h = 0;
    if (d > 0.0001) {
      if (maxC === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (maxC === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    const ch = (h + 0.45) % 1.0; // ~162 deg split-complementary (refined gallery contrast)
    const cs = Math.max(0.72, Math.min(0.95, sat * 1.12));
    const cv = 0.96;
    const i = Math.floor(ch * 6), f = ch * 6 - i;
    const p = cv * (1 - cs), q = cv * (1 - f * cs), t = cv * (1 - (1 - f) * cs);
    const m = i % 6;
    return m === 0 ? [cv, t, p] : m === 1 ? [q, cv, p] : m === 2 ? [p, cv, t] : m === 3 ? [p, q, cv] : m === 4 ? [t, p, cv] : [cv, p, q];
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.52;
      fftBuf = new Uint8Array(analyser.frequencyBinCount);
      waveBuf = new Uint8Array(analyser.fftSize);
      splitter = audioCtx.createChannelSplitter(2);
      analyserL = audioCtx.createAnalyser();
      analyserR = audioCtx.createAnalyser();
      analyserL.fftSize = 512;
      analyserR.fftSize = 512;
      analyserL.smoothingTimeConstant = 0.74;
      analyserR.smoothingTimeConstant = 0.74;
      fftBufL = new Uint8Array(analyserL.frequencyBinCount);
      fftBufR = new Uint8Array(analyserR.frequencyBinCount);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function connectMediaElementOnce() {
    const ctx = ensureAudioContext();
    if (!ctx || mediaSrc) return;
    mediaSrc = ctx.createMediaElementSource(audioEl);
    mediaSrc.connect(analyser);
    if (splitter) mediaSrc.connect(splitter);
    analyser.connect(ctx.destination);
  }

  function stopMic() {
    if (micSrc) { try { micSrc.disconnect(); } catch (_) {} micSrc = null; }
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    state.micActive = false;
    // Mic button removed in Phase 3.7 (internal Android audio active)
  }

  async function toggleMic() {
    if (state.micActive) { stopMic(); showToast('Mic Off'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast('Mic Unavailable'); return; }
    try {
      if (state.isPlaying) { audioEl.pause(); state.isPlaying = false; syncPlayUI(); }
      const ctx = ensureAudioContext();
      if (!ctx) { showToast('Audio Unavailable'); return; }
      try { analyser.disconnect(ctx.destination); } catch (_) {}
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      micStream = stream;
      micSrc = ctx.createMediaStreamSource(stream);
      micSrc.connect(analyser);
      state.micActive = true;
      // Mic active
      showToast('Mic Live');
    } catch (_) {
      stopMic();
      showToast('Mic Unavailable');
    }
  }

  function handleAudioFile(file) {
    if (!file) return;
    stopMic();
    const ctx = ensureAudioContext();
    connectMediaElementOnce();
    if (ctx && analyser) { try { analyser.connect(ctx.destination); } catch (_) {} }
    if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = URL.createObjectURL(file);
    audioEl.src = currentAudioUrl;
    state.hasAudioFile = true;
    state.audioTitle = file.name.replace(/\.[^.]+$/, '');
    resetSongDynamicRange(state.audioTitle);
    prescanAudioFilePeak(file, state.audioTitle);
    syncUIState();
    audioEl.play().then(() => { state.isPlaying = true; syncPlayUI(); })
      .catch(() => { state.isPlaying = false; syncPlayUI(); });
  }

  function togglePlay() {
    if (state.nativeConnected && window.MeridianAndroid && typeof window.MeridianAndroid.togglePlayPause === 'function') {
      window.MeridianAndroid.togglePlayPause();
      return;
    }
    if (!state.hasAudioFile) { inputAud.click(); return; }
    if (state.micActive) stopMic();
    const ctx = ensureAudioContext();
    connectMediaElementOnce();
    if (ctx && analyser) { try { analyser.connect(ctx.destination); } catch (_) {} }
    if (state.isPlaying) { audioEl.pause(); state.isPlaying = false; }
    else { audioEl.play().catch(() => {}); state.isPlaying = true; }
    syncPlayUI();
  }

  function syncPlayUI() {
    icoPlay.style.display = state.isPlaying ? 'none' : 'block';
    icoPause.style.display = state.isPlaying ? 'block' : 'none';
    btnPlay.classList.toggle('is-active', state.isPlaying);
  }

  function updateAudioMetrics(dt) {
    let nBass = 0, nMid = 0, nTreble = 0, rawOnset = 0, rawPitch = 0.50;
    let nVocal = 0, rawSustain = -1;
    let rawTonality = -1, rawAttackSlope = -1, rawReverbTail = -1;
    let hasStereo = false, realDrumPan = 0, realVocalPan = 0, realHighPan = 0;
    let hasSignal = false;
    const effSen = 0.42 + state.sen * 0.95;
    const sens = 0.45 + effSen * 1.25;

    // Phase 3.16: Lower gentle-note floor so acoustic guitar & soft piano trigger instantaneously
    let rawPluck = 0.0, rawKickHit = 0.0, rawSnareHit = 0.0, rawLowBass = -1, rawCrest = -1, rawZcr = -1, rawRolloff = -1;
    let rawChromaFlux = -1, rawHarmonicTension = -1;
    const dynExp = 1.64 - state.sen * 0.30;
    const dynBoost = 0.88 + state.sen * 0.44;
    const shapeBand = (v) => {
      const gated = Math.max(0.0, ((v || 0) - 0.042) / 0.958);
      return Math.min(1.0, Math.pow(gated, dynExp) * dynBoost);
    };

    if (state.nativeFftOverride) {
      let nf = state.nativeFftOverride;
      if (state.syncMs > 5 && nativeFftRing.length > 1) {
        const targetT = performance.now() - state.syncMs;
        let best = nativeFftRing[0];
        for (let i = nativeFftRing.length - 1; i >= 0; i--) {
          if (nativeFftRing[i].t <= targetT) { best = nativeFftRing[i]; break; }
        }
        nf = best;
      }
      nBass = shapeBand(nf.bass);
      nMid = shapeBand(nf.mid);
      nTreble = shapeBand(nf.treble);
      rawOnset = Math.min(1.0, Math.pow(Math.max(0.0, nf.onset || 0), 1.15) * (0.86 + state.sen * 0.52));
      nVocal = typeof nf.vocal === 'number'
        ? shapeBand(nf.vocal)
        : Math.min(1.0, nMid * 0.85 + nTreble * 0.15);
      if (typeof nf.sustain === 'number') rawSustain = Math.max(0.0, Math.min(1.0, nf.sustain));
      if (typeof nf.tonality === 'number') rawTonality = Math.max(0.0, Math.min(1.0, nf.tonality));
      if (typeof nf.attackSlope === 'number') rawAttackSlope = Math.max(0.0, Math.min(1.0, nf.attackSlope));
      if (typeof nf.reverbTail === 'number') rawReverbTail = Math.max(0.0, Math.min(1.0, nf.reverbTail));
      if (typeof nf.pluck === 'number') rawPluck = Math.max(0.0, Math.min(1.0, nf.pluck * (0.82 + state.sen * 0.45)));
      if (typeof nf.kickHit === 'number') rawKickHit = Math.max(0.0, Math.min(1.0, nf.kickHit * (0.85 + state.sen * 0.45)));
      if (typeof nf.snareHit === 'number') rawSnareHit = Math.max(0.0, Math.min(1.0, nf.snareHit * (0.85 + state.sen * 0.45)));
      if (typeof nf.lowBass === 'number') rawLowBass = shapeBand(nf.lowBass);
      if (typeof nf.crest === 'number') rawCrest = Math.max(0.0, Math.min(1.0, nf.crest));
      if (typeof nf.zcr === 'number') rawZcr = Math.max(0.0, Math.min(1.0, nf.zcr));
      if (typeof nf.rolloff === 'number') rawRolloff = Math.max(0.0, Math.min(1.0, nf.rolloff));
      if (typeof nf.chromaFlux === 'number') rawChromaFlux = Math.max(0.0, Math.min(1.0, nf.chromaFlux));
      if (typeof nf.harmonicTension === 'number') rawHarmonicTension = Math.max(0.0, Math.min(1.0, nf.harmonicTension));
      rawPitch = typeof nf.pitch === 'number'
        ? Math.max(0.0, Math.min(1.0, nf.pitch))
        : Math.max(0.0, Math.min(1.0, (nMid * 0.50 + nTreble * 1.0) / Math.max(0.01, nBass + nMid + nTreble)));
      hasSignal = (nBass + nMid + nTreble + rawOnset + rawPluck) > 0.006;
    } else if (analyser && fftBuf && (state.isPlaying || state.micActive)) {
      analyser.getByteFrequencyData(fftBuf);
      const sr = audioCtx ? audioCtx.sampleRate : 44100;
      const binHz = sr / analyser.fftSize;
      const maxBin = fftBuf.length - 1;
      const avgBand = (buf, bHz, mBin, loHz, hiHz) => {
        const b0 = Math.max(1, Math.floor(loHz / bHz));
        const b1 = Math.min(mBin, Math.ceil(hiHz / bHz));
        let sum = 0, count = 0;
        for (let i = b0; i <= b1; i++) { sum += buf[i]; count++; }
        return count > 0 ? (sum / (count * 255)) : 0;
      };
      const rawBass = avgBand(fftBuf, binHz, maxBin, 20, 160);
      const rawMid = avgBand(fftBuf, binHz, maxBin, 160, 2200);
      const rawTreble = avgBand(fftBuf, binHz, maxBin, 2200, 12000);
      // Phase 3.47: Web Audio 12-semitone chromaFlux & harmonicTension
      const chromaW = new Float32Array(12);
      const cStart = Math.max(1, Math.floor(80 / binHz));
      const cEnd = Math.min(maxBin, Math.ceil(2600 / binHz));
      for (let i = cStart; i <= cEnd; i++) {
        const hz = i * binHz;
        const m = fftBuf[i] / 255.0;
        const semi = Math.floor(12.0 * (Math.log(hz / 440.0) / 0.69314718056) + 69.5);
        const pc = ((semi % 12) + 12) % 12;
        chromaW[pc] += m * m;
      }
      let cwSq = 0.0;
      for (let k = 0; k < 12; k++) cwSq += chromaW[k] * chromaW[k];
      if (cwSq > 1e-6) {
        const invN = 1.0 / Math.sqrt(cwSq);
        for (let k = 0; k < 12; k++) chromaW[k] *= invN;
        if (!audioMetrics.chromaInit) {
          audioMetrics.chromaAvg.set(chromaW);
          audioMetrics.chromaInit = true;
          rawChromaFlux = 0.0;
        } else {
          let dot = 0.0, avgSq = 0.0;
          for (let k = 0; k < 12; k++) {
            dot += chromaW[k] * audioMetrics.chromaAvg[k];
            avgSq += audioMetrics.chromaAvg[k] * audioMetrics.chromaAvg[k];
          }
          const cosSim = avgSq > 1e-6 ? Math.max(0.0, Math.min(1.0, dot / Math.sqrt(avgSq))) : 1.0;
          rawChromaFlux = Math.max(0.0, Math.min(1.0, (1.0 - cosSim) * 2.2));
          const cAlpha = Math.min(1.0, dt * 1.4);
          for (let k = 0; k < 12; k++) audioMetrics.chromaAvg[k] += (chromaW[k] - audioMetrics.chromaAvg[k]) * cAlpha;
        }
        let tRaw = 0.0;
        for (let k = 0; k < 12; k++) {
          tRaw += chromaW[k] * chromaW[(k + 1) % 12] * 1.35 + chromaW[k] * chromaW[(k + 6) % 12] * 0.95;
        }
        rawHarmonicTension = Math.max(0.0, Math.min(1.0, tRaw * 2.2));
      }
      const rawVocal = avgBand(fftBuf, binHz, maxBin, 350, 2800);
      audioMetrics.peakBass = Math.max(rawBass, audioMetrics.peakBass * 0.9965, 0.24);
      audioMetrics.peakMid = Math.max(rawMid, audioMetrics.peakMid * 0.9965, 0.22);
      audioMetrics.peakTreble = Math.max(rawTreble, audioMetrics.peakTreble * 0.9965, 0.16);
      audioMetrics.peakVocal = Math.max(rawVocal, audioMetrics.peakVocal * 0.9965, 0.20);
      nBass = shapeBand(rawBass / audioMetrics.peakBass);
      nMid = shapeBand(rawMid / audioMetrics.peakMid);
      nTreble = shapeBand(rawTreble / audioMetrics.peakTreble);
      nVocal = shapeBand(rawVocal / audioMetrics.peakVocal);
      audioMetrics.bassAvg = audioMetrics.bassAvg * 0.90 + nBass * 0.10;
      const delta = nBass - audioMetrics.bassAvg;
      if (delta > 0.15) rawOnset = Math.min(1.0, delta * 2.6);

      // Web Audio true L/R stereo per-band panning
      if (analyserL && analyserR && fftBufL && fftBufR && state.isPlaying && !state.micActive) {
        analyserL.getByteFrequencyData(fftBufL);
        analyserR.getByteFrequencyData(fftBufR);
        const sBinHz = sr / analyserL.fftSize;
        const sMax = fftBufL.length - 1;
        const bandPan = (lo, hi) => {
          const l = avgBand(fftBufL, sBinHz, sMax, lo, hi);
          const r = avgBand(fftBufR, sBinHz, sMax, lo, hi);
          const tot = l + r;
          return tot > 0.015 ? Math.max(-1.0, Math.min(1.0, ((r - l) / tot) * 2.6)) : 0.0;
        };
        realDrumPan = bandPan(40, 260) * 0.65 + bandPan(260, 1200) * 0.35;
        realVocalPan = bandPan(350, 2800);
        realHighPan = bandPan(2800, 12000);
        hasStereo = true;
      }

      // Web Audio log spectral centroid + tonality (1 - flatness) + positive spectral flux
      let wLog = 0, wE = 0, geoLogSum = 0, arithSum = 0, flatCnt = 0, posFlux = 0;
      let kickFlux = 0, kickCnt = 0, snareFlux = 0, snareCnt = 0;
      const pEnd = Math.min(maxBin, Math.floor(8000 / binHz));
      const fStart = Math.max(2, Math.floor(120 / binHz));
      const fEnd = Math.min(maxBin, Math.floor(5800 / binHz));
      const kEnd = Math.max(2, Math.min(maxBin, Math.floor(180 / binHz)));
      const sStart = Math.max(3, Math.floor(1100 / binHz));
      const sEnd = Math.min(maxBin, Math.floor(6200 / binHz));
      if (!audioMetrics.prevFftMags || audioMetrics.prevFftMags.length <= pEnd) {
        audioMetrics.prevFftMags = new Float32Array(pEnd + 1);
      }
      const pm = audioMetrics.prevFftMags;
      for (let i = 1; i <= pEnd; i++) {
        const m = fftBuf[i] / 255;
        const e = m * m;
        wLog += Math.log(Math.max(40, i * binHz)) * e;
        wE += e;
        const diff = m - pm[i];
        if (diff > 0) {
          posFlux += diff;
          if (i <= kEnd) kickFlux += diff;
          if (i >= sStart && i <= sEnd) snareFlux += diff;
        }
        if (i <= kEnd) kickCnt++;
        if (i >= sStart && i <= sEnd) snareCnt++;
        pm[i] = pm[i] * 0.42 + m * 0.58;
        if (i >= fStart && i <= fEnd) {
          const pwr = e + 1e-6;
          geoLogSum += Math.log(pwr);
          arithSum += pwr;
          flatCnt++;
        }
      }
      const kNorm = kickCnt > 0 ? kickFlux / kickCnt : 0;
      const sNorm = snareCnt > 0 ? snareFlux / snareCnt : 0;
      audioMetrics.kickFluxAvg = Math.max(0.008, audioMetrics.kickFluxAvg * 0.86 + kNorm * 0.14);
      audioMetrics.snareFluxAvg = Math.max(0.006, audioMetrics.snareFluxAvg * 0.86 + sNorm * 0.14);
      const kRat = kNorm / audioMetrics.kickFluxAvg;
      const sRat = sNorm / audioMetrics.snareFluxAvg;
      if (kRat > 1.22 && nBass > 0.12) rawKickHit = Math.min(1.0, (kRat - 1.15) * 1.15 * (0.45 + nBass * 0.65));
      if (sRat > 1.20 && (nMid + nTreble) > 0.16) rawSnareHit = Math.min(1.0, (sRat - 1.12) * 1.10 * (0.45 + nMid * 0.40 + nTreble * 0.40));
      rawOnset = Math.max(rawOnset, rawKickHit, rawSnareHit);
      if (wE > 1e-5) {
        rawPitch = Math.max(0, Math.min(1, (wLog / wE - Math.log(80)) / (Math.log(5400) - Math.log(80))));
      }
      if (flatCnt > 4 && arithSum > 1e-4) {
        const flatness = Math.max(0, Math.min(1, Math.exp(geoLogSum / flatCnt) / (arithSum / flatCnt)));
        rawTonality = 1.0 - flatness;
      }
      rawAttackSlope = Math.max(0, Math.min(1, posFlux / Math.max(4.0, pEnd * 0.060)));
      if (waveBuf) {
        analyser.getByteTimeDomainData(waveBuf);
        let sumSq = 0, wPeak = 0;
        for (let i = 0; i < waveBuf.length; i++) {
          const s = (waveBuf[i] - 128) / 128;
          const a = Math.abs(s);
          if (a > wPeak) wPeak = a;
          sumSq += s * s;
        }
        const rms = Math.sqrt(sumSq / waveBuf.length);
        const wDelta = rms - audioMetrics.waveRmsAvg;
        audioMetrics.waveRmsAvg = audioMetrics.waveRmsAvg * 0.82 + rms * 0.18;
        if (wDelta > 0.014) rawPluck = Math.min(1.0, wDelta * 9.5 + wPeak * 0.28);
      }
      hasSignal = true;
    }

    const pitchTarget = hasSignal ? rawPitch : 0.50;
    const prevPitch = audioMetrics.pitch;
    audioMetrics.pitch += (pitchTarget - audioMetrics.pitch) * Math.min(1.0, dt * 6.5);
    const pitchVel = (audioMetrics.pitch - prevPitch) / Math.max(0.008, dt);

    // Vocal envelope & Legato Sustain (native sustain when provided, JS flux fallback for Web)
    audioMetrics.vocal += ((hasSignal ? nVocal : 0) - audioMetrics.vocal) * Math.min(1.0, dt * (nVocal > audioMetrics.vocal ? 7.5 : 3.2));
    if (rawSustain < 0) {
      const vFlux = Math.abs(nVocal - audioMetrics.prevVocal);
      audioMetrics.prevVocal = audioMetrics.prevVocal * 0.72 + nVocal * 0.28;
      if (hasSignal && nVocal > 0.22 && vFlux < 0.16 && rawOnset < 0.34) {
        rawSustain = Math.min(1.0, audioMetrics.sustain + dt * (0.95 + nVocal * 0.90));
      } else {
        rawSustain = audioMetrics.sustain * Math.exp(-dt * (nVocal < 0.14 ? 3.8 : 1.65));
      }
    }
    const susTarget = hasSignal ? rawSustain : 0.0;
    audioMetrics.sustain += (susTarget - audioMetrics.sustain) * Math.min(1.0, dt * (susTarget > audioMetrics.sustain ? 3.8 : 2.1));

    const mode = state.motionMode; // 0: PULSE, 1: ORBIT, 2: STILL

    // Phase 3.20: Human-Ear Psychoacoustic Weighting (Weber-Fechner log loudness + 1-4kHz presence boost)
    const earLog = (v) => Math.log(1.0 + Math.max(0.0, v) * 4.2) / Math.log(5.2);
    const pBass = earLog(nBass);
    const pMid = earLog(nMid);
    const pTreble = earLog(nTreble);
    const energy = pBass * 0.34 + pMid * 0.44 + pTreble * 0.22;
    audioMetrics.avgEnergy += (energy - audioMetrics.avgEnergy) * Math.min(1.0, dt * 0.55);
    const rel = Math.max(0.0, Math.min(1.0, (energy - audioMetrics.avgEnergy * 0.88) * 3.4));

    // Cue 1: Dual time-window (0.8s short block vs 15s verse/song baseline)
    audioMetrics.shortEnergy += (energy - audioMetrics.shortEnergy) * Math.min(1.0, dt * 1.45);
    audioMetrics.longEnergy += (energy - audioMetrics.longEnergy) * Math.min(1.0, dt * 0.075);
    const ratioLift = Math.max(0.0, Math.min(1.0, (audioMetrics.shortEnergy / Math.max(0.09, audioMetrics.longEnergy) - 1.06) * 1.85));

    // Cue 2: Full-spectrum density (geometric mean: bass + mid + treble firing simultaneously)
    const specFull = Math.cbrt(Math.max(0.0, nBass * nMid * nTreble));
    const fullDensity = Math.max(0.0, Math.min(1.0, (specFull - 0.24) * 2.2));

    // Cue 3: Post-break drop surge (recent ~1.6s energy valley -> sharp expansion)
    if (audioMetrics.shortEnergy < audioMetrics.valleyEnergy) {
      audioMetrics.valleyEnergy += (audioMetrics.shortEnergy - audioMetrics.valleyEnergy) * Math.min(1.0, dt * 2.8);
    } else {
      audioMetrics.valleyEnergy += (audioMetrics.shortEnergy - audioMetrics.valleyEnergy) * Math.min(1.0, dt * 0.42);
    }
    const dropSurge = Math.max(0.0, Math.min(1.0, (audioMetrics.shortEnergy - audioMetrics.valleyEnergy - 0.10) * 3.6));

    // Cue 4: Schmitt-trigger hysteresis + 2.5s cinematic release (zero flicker)
    const climaxScore = hasSignal ? (ratioLift * 0.44 + fullDensity * 0.36 + dropSurge * 0.20) : 0.0;
    if (!audioMetrics.climaxActive && climaxScore > 0.56) audioMetrics.climaxActive = true;
    else if (audioMetrics.climaxActive && climaxScore < 0.34) audioMetrics.climaxActive = false;

    const climaxTarget = audioMetrics.climaxActive ? Math.min(1.0, 0.45 + climaxScore * 0.65) : 0.0;
    const climaxRate = climaxTarget > audioMetrics.climax ? Math.min(1.0, dt * 2.6) : Math.min(1.0, dt * 0.42);
    audioMetrics.climax += (climaxTarget - audioMetrics.climax) * climaxRate;

    // Piano / minimalist key-strike accent on mid+treble transient + adaptive strike interval pacing
    const mtNow = nMid * 0.65 + nTreble * 0.55;
    const mtStrike = Math.max(0.0, (mtNow - audioMetrics.prevMT) * 4.2);
    audioMetrics.prevMT = audioMetrics.prevMT * 0.72 + mtNow * 0.28;

    if (hasSignal && mtStrike > 0.26 && (elapsedSec - audioMetrics.lastStrikeSec) > 0.16) {
      const strikeGap = elapsedSec - audioMetrics.lastStrikeSec;
      audioMetrics.lastStrikeSec = elapsedSec;
      if (strikeGap > 0.16 && strikeGap < 3.0) {
        const targetRate = Math.max(0.45, Math.min(2.15, 0.65 / strikeGap));
        audioMetrics.strikeRate += (targetRate - audioMetrics.strikeRate) * 0.25;
      }
    } else if (!hasSignal || (elapsedSec - audioMetrics.lastStrikeSec) > 2.5) {
      audioMetrics.strikeRate += (0.65 - audioMetrics.strikeRate) * Math.min(1.0, dt * 0.6);
    }

    // Under-the-hood Real-Time BPM Estimation (72-192 BPM, kick+snare IOI) & Predictive Phase-Lead PLL
    const beatPeakHit = hasSignal && (rawOnset > 0.28 || mtStrike > 0.38 || rel > 0.38) && (elapsedSec - audioMetrics.lastPeakSec) > 0.21;
    if (beatPeakHit) {
      audioMetrics.lastPeakSec = elapsedSec;
      const ot = audioMetrics.onsetTimes;
      ot.push(elapsedSec);
      while (ot.length > 12 || (ot.length > 1 && elapsedSec - ot[0] > 8.5)) ot.shift();

      if (ot.length >= 4) {
        const bpms = [];
        for (let i = 1; i < ot.length; i++) {
          const gap = ot[i] - ot[i - 1];
          if (gap >= 0.20 && gap <= 2.2) {
            let b = 60.0 / gap;
            while (b < 72.0) b *= 2.0;
            while (b > 192.0) b *= 0.5;
            bpms.push(b);
          }
        }
        if (bpms.length >= 3) {
          bpms.sort((a, b) => a - b);
          const med = bpms[bpms.length >> 1];
          let inliers = 0;
          for (let i = 0; i < bpms.length; i++) {
            if (Math.abs(bpms[i] - med) < med * 0.11) inliers++;
          }
          const conf = inliers / bpms.length;
          audioMetrics.estBpm += (med - audioMetrics.estBpm) * (0.18 + conf * 0.16);
          audioMetrics.bpmConf += (conf - audioMetrics.bpmConf) * 0.26;
        }
      }
      // Soft PLL phase lock toward beat 0.0
      const err = audioMetrics.beatPhase < 0.5 ? -audioMetrics.beatPhase : (1.0 - audioMetrics.beatPhase);
      audioMetrics.beatPhase = (audioMetrics.beatPhase + err * 0.32 + 1.0) % 1.0;
    } else if (!hasSignal || (elapsedSec - audioMetrics.lastPeakSec) > 2.2) {
      audioMetrics.bpmConf *= Math.exp(-dt * 0.55);
    }

    const beatsPerSec = audioMetrics.estBpm / 60.0;
    audioMetrics.beatPhase += dt * beatsPerSec;
    if (audioMetrics.beatPhase >= 1.0) {
      audioMetrics.beatPhase -= Math.floor(audioMetrics.beatPhase);
      audioMetrics.beatIndex = (audioMetrics.beatIndex + 1) & 3;
      if (audioMetrics.beatIndex === 0 && hasSignal && audioMetrics.bpmConf > 0.35) {
        audioMetrics.barAccent = Math.min(1.0, Math.max(audioMetrics.barAccent, 0.82 * audioMetrics.bpmConf));
      }
    }
    audioMetrics.barAccent *= Math.exp(-dt * 2.2);

    // 72ms predictive phase lead offsets Android Visualizer & audio output buffer latency
    const leadPhase = (audioMetrics.beatPhase + 0.072 * beatsPerSec) % 1.0;
    const beatPush = Math.pow(Math.max(0.0, 1.0 - leadPhase), 2.5);
    audioMetrics.beatPulse = hasSignal ? (beatPush * audioMetrics.bpmConf) : 0.0;
    const barWave = 0.5 + 0.5 * Math.sin((audioMetrics.beatIndex + leadPhase) * Math.PI * 0.5);

    const stillRelScale = Math.max(0.6, Math.min(1.8, audioMetrics.strikeRate));
    // Phase 3.16: Asymmetric instant-attack / silky-release envelopes (eliminates sluggish rise lag)
    const atkB = mode === 0 ? 0.94 : (mode === 1 ? 0.58 : 0.72);
    const relB = mode === 0 ? 0.15 : (mode === 1 ? 0.055 : 0.032 * stillRelScale);
    const atkM = mode === 0 ? 0.84 : (mode === 1 ? 0.52 : 0.76);
    const relM = mode === 0 ? 0.10 : (mode === 1 ? 0.050 : 0.028 * stillRelScale);
    const atkT = mode === 0 ? 0.88 : (mode === 1 ? 0.58 : 0.80);
    const relT = mode === 0 ? 0.14 : (mode === 1 ? 0.062 : 0.034 * stillRelScale);
    const env = (c, t, a, r) => c + (t - c) * (t > c ? a : r);

    audioMetrics.bass = env(audioMetrics.bass, nBass, atkB, relB);
    audioMetrics.mid = env(audioMetrics.mid, nMid, atkM, relM);
    audioMetrics.treble = env(audioMetrics.treble, nTreble, atkT, relT);
    audioMetrics.relPeak = env(audioMetrics.relPeak, rel, mode === 0 ? 0.55 : 0.28, mode === 2 ? 0.032 * stillRelScale : 0.10);

    const effOnset = mode === 2
      ? Math.min(1.0, Math.max(mtStrike, rawOnset * 0.65))
      : Math.min(1.0, Math.max(rawOnset, rel * 0.85));
    const onsetDecay = mode === 2 ? Math.max(0.86, 0.945 - (stillRelScale - 0.6) * 0.04) : (mode === 1 ? 0.89 : 0.83);
    audioMetrics.onset = Math.max(audioMetrics.onset * onsetDecay, effOnset);

    // Phase 3.28: Permanently disabled legacy center-out shockRing on album cover
    audioMetrics.shock = -1.0;

    // Phase 3.9: 3-Layer Spatial Soundstage (Hybrid Real L/R Stereo on Web / Virtual Soundstage on Android)
    const sharpDrum = hasSignal && (rawOnset > 0.25 || (mtStrike > 0.42 && nBass > 0.32));
    if (sharpDrum) {
      const hitStr = Math.min(1.0, Math.max(rawOnset, mtStrike * 0.80));
      audioMetrics.drumHit = Math.max(audioMetrics.drumHit, hitStr);
      if (hasStereo && Math.abs(realDrumPan) > 0.10) {
        audioMetrics.drumPan += (realDrumPan - audioMetrics.drumPan) * 0.72;
      } else {
        // Organic non-repeating stage placement: snare/high hits swing wider, deep kicks anchor closer to center
        audioMetrics.drumSide = -audioMetrics.drumSide;
        const spread = 0.28 + Math.min(0.60, nTreble * 0.42 + Math.abs(audioMetrics.pitch - 0.45) * 0.55);
        const jitter = Math.sin(elapsedSec * 7.3 + nMid * 5.1) * 0.18;
        audioMetrics.drumPan = Math.max(-0.92, Math.min(0.92, audioMetrics.drumSide * spread + jitter));
      }
      // Drum-to-Wind Coupling: a drum hit on the right physically pushes the mid-layer airflow leftward
      audioMetrics.windVelX -= audioMetrics.drumPan * hitStr * (mode === 2 ? 0.55 : 1.38);
    }
    audioMetrics.drumHit *= Math.exp(-dt * (mode === 2 ? 4.2 : 6.4));

    // Coupled Macro Airflow Vector (windX) smoothly bridges independent drum hits into sweeping vocal drift
    const windRest = hasStereo ? realVocalPan * 0.75 : Math.sin(elapsedSec * 0.23) * 0.28;
    audioMetrics.windVelX += (windRest - audioMetrics.windX) * dt * 1.45;
    audioMetrics.windVelX *= Math.exp(-dt * 2.2);
    audioMetrics.windX = Math.max(-1.0, Math.min(1.0, audioMetrics.windX + audioMetrics.windVelX * dt));

    // Vocal / Melody Sweep Pan (glides across stage with wind + pitch contour, or follows true L/R on Web)
    if (hasStereo && Math.abs(realVocalPan) > 0.08) {
      audioMetrics.vocalPan += (realVocalPan - audioMetrics.vocalPan) * Math.min(1.0, dt * 5.5);
    } else {
      const sweepSpeed = (0.38 + audioMetrics.sustain * 0.72 + audioMetrics.vocal * 0.35) * (mode === 2 ? 0.55 : 1.0);
      audioMetrics.vocalSweepPhase += dt * sweepSpeed;
      const targetVocalPan = Math.max(-0.92, Math.min(0.92,
        audioMetrics.windX * 0.68 +
        Math.sin(audioMetrics.vocalSweepPhase) * (0.28 + audioMetrics.sustain * 0.38) +
        Math.max(-0.32, Math.min(0.32, pitchVel * 0.22))
      ));
      audioMetrics.vocalPan += (targetVocalPan - audioMetrics.vocalPan) * Math.min(1.0, dt * 3.2);
    }

    // Upper-Layer High-Frequency Stardust Pan (independent shimmer across upper/outer sky)
    const hiTrans = Math.max(0.0, nTreble - audioMetrics.treble * 0.82);
    if (hasSignal && (hiTrans > 0.14 || nTreble > 0.42)) {
      audioMetrics.highSpark = Math.max(audioMetrics.highSpark, Math.min(1.0, nTreble * 0.75 + hiTrans * 1.6));
      if (hasStereo && Math.abs(realHighPan) > 0.08) {
        audioMetrics.highPan += (realHighPan - audioMetrics.highPan) * 0.58;
      } else {
        const hiTarget = Math.sin(elapsedSec * 1.9 + audioMetrics.pitch * 9.4) * 0.85;
        audioMetrics.highPan += (hiTarget - audioMetrics.highPan) * 0.32;
      }
    }
    audioMetrics.highSpark *= Math.exp(-dt * 4.2);

    // Phase 3.12: Sharp Quiet-vs-Loud Contrast, Pre-Chorus Break Freeze & Full-Canvas Liberation
    const rawEnergy = nBass * 0.46 + nMid * 0.34 + nTreble * 0.20;
    const qTarget = hasSignal ? Math.max(0.0, Math.min(1.0, (rawEnergy + rawPluck * 0.35 - 0.05) / 0.24)) : 0.0;
    audioMetrics.quietGate += (qTarget - audioMetrics.quietGate) * Math.min(1.0, dt * (qTarget > audioMetrics.quietGate ? 28.0 : 2.4));
    // Zero-latency pluck bypass (acoustic guitar / piano attacks hit GPU on exact millisecond)
    const pluckIn = hasSignal ? Math.min(1.0, Math.max(rawPluck, mtStrike * 0.75)) : 0.0;
    audioMetrics.pluck = Math.max(audioMetrics.pluck * Math.exp(-dt * 7.2), pluckIn);

    // Pre-Chorus / Dramatic Break Detector: sudden silence/dip after active music -> slow-mo inward tension
    const isBreakDip = hasSignal && audioMetrics.longEnergy > 0.14 && rawEnergy < audioMetrics.longEnergy * 0.56 && rawOnset < 0.22;
    const breakTarget = isBreakDip ? 1.0 : 0.0;
    audioMetrics.breakFreeze += (breakTarget - audioMetrics.breakFreeze) * Math.min(1.0, dt * (isBreakDip ? 6.5 : 8.5));

    // Phase 3.18: Monumental slow camera breath (zero jittery album twitching) + Physical Acoustic Wavefront
    const bigImpact = hasSignal && ((audioMetrics.breakFreeze > 0.22 && (rawOnset > 0.28 || rawEnergy > audioMetrics.longEnergy * 0.95)) || (dropSurge > 0.38 && rawOnset > 0.32));
    if (bigImpact) {
      audioMetrics.releaseBurst = 1.0;
    }
    audioMetrics.releaseBurst *= Math.exp(-dt * 1.25);

    // Phase 3.44: Song-wide Peak Memory + Hybrid Gradient Dynamic Range (72% song-wide + 28% local 1s accent)
    if (hasSignal) {
      const refPeak = Math.max(energy, audioMetrics.shortEnergy * 1.08);
      if (refPeak > audioMetrics.trackMaxEnergy) {
        audioMetrics.trackMaxEnergy += (refPeak - audioMetrics.trackMaxEnergy) * Math.min(1.0, dt * 6.0);
      } else {
        audioMetrics.trackMaxEnergy = Math.max(0.56, audioMetrics.trackMaxEnergy * Math.exp(-dt / 125.0));
      }
      if (audioMetrics.trackPeakKey && audioMetrics.trackMaxEnergy > audioMetrics.trackPeakSaved + 0.035) {
        audioMetrics.trackPeakSaved = audioMetrics.trackMaxEnergy;
        saveSongPeakCache(audioMetrics.trackPeakKey, audioMetrics.trackPeakSaved);
      }
      const logComp = (x, k) => Math.log(1.0 + Math.max(0.0, x) * k) / Math.log(1.0 + k);
      const songNorm = logComp(Math.max(0.0, Math.min(1.0, energy / Math.max(0.56, audioMetrics.trackMaxEnergy))), 5.5);
      const localAccent = logComp(Math.max(0.0, Math.min(1.0,
        (audioMetrics.shortEnergy - audioMetrics.longEnergy * 0.76) / Math.max(0.18, audioMetrics.longEnergy * 0.85)
      )), 4.0);
      const targetSongRange = Math.max(0.0, Math.min(1.0, songNorm * 0.74 + localAccent * 0.26));
      const rangeRate = targetSongRange > audioMetrics.songRange ? 3.4 : 1.15;
      audioMetrics.songRange += (targetSongRange - audioMetrics.songRange) * Math.min(1.0, dt * rangeRate);
    } else {
      audioMetrics.songRange += (0.18 - audioMetrics.songRange) * Math.min(1.0, dt * 1.2);
    }

    // Phase 3.21 + 3.44: PULSE (song-range graduated kick/drop spring punch) | ORBIT (calm grounded) | STILL (serene)
    if (mode === 0) {
      const rangeGain = 0.78 + audioMetrics.songRange * 0.44;
      const zoomRest = hasSignal
        ? (audioMetrics.climax * 0.095 + audioMetrics.releaseBurst * 0.095 + audioMetrics.kickPulse * 0.090 + pBass * 0.042) * rangeGain
        : 0.0;
      audioMetrics.zoomVel += (zoomRest - audioMetrics.zoomSpring) * 42.0 * dt;
      audioMetrics.zoomVel *= Math.exp(-dt * 8.2);
      audioMetrics.zoomSpring = Math.max(-0.025, Math.min(0.20, audioMetrics.zoomSpring + audioMetrics.zoomVel * dt));
      audioMetrics.impactZoom = audioMetrics.zoomSpring;
    } else if (mode === 1) {
      // ORBIT (1): Calm grounded monolith (subtle slow phrase breath only)
      const zoomRest = hasSignal ? (audioMetrics.climax * 0.018 + audioMetrics.releaseBurst * 0.008) : 0.0;
      audioMetrics.zoomSpring += (zoomRest - audioMetrics.zoomSpring) * Math.min(1.0, dt * 1.4);
      audioMetrics.zoomVel = 0.0;
      audioMetrics.impactZoom = audioMetrics.zoomSpring;
    } else {
      // STILL (2): Complete museum-frame stillness (zero zoom/scale movement)
      audioMetrics.zoomSpring += (0.0 - audioMetrics.zoomSpring) * Math.min(1.0, dt * 4.0);
      audioMetrics.zoomVel = 0.0;
      audioMetrics.impactZoom = audioMetrics.zoomSpring;
    }

    // Phase 3.27: Pure Arm/Ring Energy Pulse (strictly sound-gated, zero silent firing, no fixed minimum floor)
    audioMetrics.waveCooldown = Math.max(0.0, audioMetrics.waveCooldown - dt);
    const waveTrig = Math.max(rawKickHit, rawOnset * (nBass > 0.26 ? 0.90 : 0.40), rawPluck * 0.55);
    const soundOpen = hasSignal && audioMetrics.quietGate > 0.22;
    if (soundOpen && waveTrig > 0.33 && audioMetrics.waveCooldown <= 0.0) {
      audioMetrics.wavePhase = 0.0;
      audioMetrics.waveAmp = Math.min(1.0, (waveTrig - 0.22) * 1.45);
      audioMetrics.waveCooldown = 0.28 + (1.0 - Math.min(1.0, waveTrig)) * 0.22;
    }
    if (audioMetrics.wavePhase >= 0.0) {
      audioMetrics.wavePhase += dt * (0.85 + audioMetrics.climax * 0.32 + audioMetrics.tempoNorm * 0.18);
      // Fast natural fade if sound stops or goes quiet
      audioMetrics.waveAmp *= Math.exp(-dt * (soundOpen ? 1.75 : 4.8));
      if (audioMetrics.wavePhase > 1.30 || audioMetrics.waveAmp < 0.015) {
        audioMetrics.wavePhase = -1.0;
        audioMetrics.waveAmp = 0.0;
      }
    }

    // Virtual Reynolds number: surges into 3D curl turbulence on drops, climaxes & heavy percussion
    const turbRaw = hasSignal
      ? Math.max(0.0, Math.min(1.0,
          audioMetrics.climax * 0.68 +
          audioMetrics.releaseBurst * 0.65 +
          audioMetrics.drumHit * (0.24 + audioMetrics.relPeak * 0.52) +
          Math.max(0.0, rawEnergy - 0.46) * 1.35
        )) * (mode === 2 ? 0.42 : 1.0)
      : 0.0;
    audioMetrics.turbulence += (turbRaw - audioMetrics.turbulence) * Math.min(1.0, dt * (turbRaw > audioMetrics.turbulence ? 6.2 : 1.45));

    // Phase 3.19: Physical Momentum, Acoustic Suspension, 3D Orbital Shift & Air Tremor
    const energySlope = hasSignal ? Math.max(0.0, audioMetrics.shortEnergy - audioMetrics.longEnergy) * 3.4 : 0.0;
    const viscTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0,
          audioMetrics.breakFreeze * 0.96 +
          (1.0 - audioMetrics.quietGate) * 0.48 +
          audioMetrics.reverbTail * (1.0 - audioMetrics.rhythmLock) * 0.28
        ))
      : 0.78;
    audioMetrics.airViscosity += (viscTarget - audioMetrics.airViscosity) * Math.min(1.0, dt * (viscTarget > audioMetrics.airViscosity ? 7.2 : 3.2));

    // Phase 3.24: BPM/Tempo-synced rotational velocity with soft ceiling cap, beat-head torque & celestial flywheel inertia
    const bpmRatio = Math.max(0.55, Math.min(2.15, audioMetrics.estBpm / 108.0));
    const confTempo = 1.0 + (bpmRatio - 1.0) * Math.max(0.38, audioMetrics.bpmConf);
    const ostinatoBoost = Math.max(0.0, Math.min(0.46, (audioMetrics.strikeRate - 0.82) * 0.36));
    const rawTempoMul = confTempo + ostinatoBoost;
    // Soft tanh ceiling cap: ballad ~0.78x | mid ~1.22x | fast/accelerando capped safely at ~2.0x (never dizzying)
    const cappedTempoMul = 0.68 + 1.38 * Math.tanh((rawTempoMul - 0.55) * 0.78);
    const targetTempoNorm = hasSignal ? Math.max(0.0, Math.min(1.0, (cappedTempoMul - 0.72) / 1.25)) : 0.12;
    audioMetrics.tempoNorm += (targetTempoNorm - audioMetrics.tempoNorm) * Math.min(1.0, dt * 1.8);

    const impulseAccel = hasSignal
      ? (audioMetrics.snarePulse * 0.36 + audioMetrics.pluck * 0.28 + audioMetrics.attackSlope * 0.24 + energySlope * 0.55)
      : 0.0;
    // Tactile beat-head torque push (decays smoothly between beats)
    const beatTorque = hasSignal
      ? (audioMetrics.beatPulse * 0.15 + audioMetrics.kickFlare * 0.20 + audioMetrics.snarePulse * 0.09) * (1.0 - audioMetrics.airViscosity * 0.68)
      : 0.0;
    // Phase 3.32: Ultra-Agile Instant Hammer Strike (~10ms), Instant Pitch-Height & Ostinato Repetition Engine
    const rawEnergyNow = hasSignal
      ? (audioMetrics.bass * 0.24 + audioMetrics.mid * 0.40 + audioMetrics.treble * 0.36 + audioMetrics.onset * 0.55 + audioMetrics.pluck * 0.45 + audioMetrics.attackSlope * 0.42)
      : 0.0;
    const dEPos = Math.max(0.0, rawEnergyNow - audioMetrics.prevRawEnergy);
    audioMetrics.prevRawEnergy = rawEnergyNow;
    const rawHammer = hasSignal
      ? Math.min(1.0, dEPos * 3.8 + audioMetrics.attackSlope * 0.56 + audioMetrics.pluck * 0.48 + audioMetrics.snarePulse * 0.34 + audioMetrics.onset * 0.26)
      : 0.0;
    const hRate = rawHammer > audioMetrics.hammer ? 38.0 : 11.5;
    audioMetrics.hammer += (rawHammer - audioMetrics.hammer) * Math.min(1.0, dt * hRate);

    const bandSum = Math.max(0.001, audioMetrics.bass + audioMetrics.mid + audioMetrics.treble);
    const rawInstPitch = hasSignal
      ? Math.max(0.0, Math.min(1.0, ((audioMetrics.treble * 1.0 + audioMetrics.mid * 0.52 + audioMetrics.bass * 0.06) / bandSum) * 0.62 + audioMetrics.pitch * 0.38))
      : 0.5;
    audioMetrics.prevInstPitch = audioMetrics.instPitch;
    audioMetrics.instPitch += (rawInstPitch - audioMetrics.instPitch) * Math.min(1.0, dt * 18.0);
    const rawPitchVel = hasSignal ? Math.max(-1.0, Math.min(1.0, ((audioMetrics.instPitch - audioMetrics.prevInstPitch) / Math.max(0.008, dt)) * 0.32)) : 0.0;
    audioMetrics.pitchVel += (rawPitchVel - audioMetrics.pitchVel) * Math.min(1.0, dt * 14.0);

    // Ostinato / Repetitive Phrase Architecture Accumulator (tracks rapid repeated hammer strikes / bowed motifs)
    if (hasSignal && rawHammer > 0.22) {
      const gap = elapsedSec - audioMetrics.lastHammerSec;
      if (gap >= 0.055 && gap <= 0.68) {
        audioMetrics.ostinato = Math.min(1.0, audioMetrics.ostinato + 0.11);
      }
      if (gap >= 0.055) audioMetrics.lastHammerSec = elapsedSec;
    }
    const ostDecay = hasSignal ? 0.17 : 0.55;
    audioMetrics.ostinato = Math.max(0.0, audioMetrics.ostinato - dt * ostDecay);

    // Phase 3.32: Unidirectional High-Speed Celestial Spin Range (0.12 quiet -> up to 2.35 rad/s fast crescendo)
    const rawTargetVel = hasSignal
      ? ((0.14 + audioMetrics.climax * 0.48 + audioMetrics.rhythmLock * 0.28 + audioMetrics.turbulence * 0.26 + audioMetrics.ostinato * 0.62 + audioMetrics.hammer * 0.26 + impulseAccel * 0.34) * (0.85 + cappedTempoMul * 0.72) + beatTorque * 1.45) * (1.0 - audioMetrics.airViscosity * 0.58) * (mode === 2 ? 0.04 : 1.0)
      : (mode === 2 ? 0.004 : 0.045);
    const targetAngVel = Math.min(2.35, rawTargetVel);
    // Phase 3.25: Real-Time 4-Timbre Flow & Viscosity Engine (Piano, Strings, Guitar, Drums) — zero added latency
    const tTon = audioMetrics.tonality || 0.0;
    const tSus = audioMetrics.sustain || 0.0;
    const tAtk = audioMetrics.attackSlope || 0.0;
    const tRev = audioMetrics.reverbTail || 0.0;
    const tPlk = audioMetrics.pluck || 0.0;
    const tKik = audioMetrics.kickFlare || 0.0;
    const tSnr = audioMetrics.snarePulse || 0.0;
    const rawPiano   = hasSignal ? Math.min(1.0, tTon * (0.42 + tAtk * 0.72 + tRev * 0.58) * (1.0 - tSus * 0.38) * (0.55 + audioMetrics.pitch * 0.45)) : 0.15;
    const rawStrings = hasSignal ? Math.min(1.0, tSus * (0.45 + tTon * 0.65) * (1.0 - tAtk * 0.55) * (0.62 + audioMetrics.vocal * 0.38)) : 0.20;
    const rawGuitar  = hasSignal ? Math.min(1.0, tPlk * (0.72 + audioMetrics.mid * 0.48) * (1.0 - tSus * 0.32)) : 0.08;
    const rawDrums   = hasSignal ? Math.min(1.0, (tKik * 0.68 + tSnr * 0.68 + audioMetrics.onset * 0.32) * (1.0 - tTon * 0.42)) : 0.05;
    audioMetrics.timbrePiano   += (rawPiano   - audioMetrics.timbrePiano)   * Math.min(1.0, dt * (rawPiano   > audioMetrics.timbrePiano   ? 5.5 : 1.4));
    audioMetrics.timbreStrings += (rawStrings - audioMetrics.timbreStrings) * Math.min(1.0, dt * (rawStrings > audioMetrics.timbreStrings ? 3.2 : 1.1));
    audioMetrics.timbreGuitar  += (rawGuitar  - audioMetrics.timbreGuitar)  * Math.min(1.0, dt * (rawGuitar  > audioMetrics.timbreGuitar  ? 6.5 : 1.8));
    audioMetrics.timbreDrums   += (rawDrums   - audioMetrics.timbreDrums)   * Math.min(1.0, dt * (rawDrums   > audioMetrics.timbreDrums   ? 7.5 : 2.2));

    // Critically-damped macro radius & quiet glide (completely eliminates nervous contraction twitch on piano/drops!)
    const targetGeoExpand = hasSignal
      ? Math.max(0.0, Math.min(1.0, audioMetrics.stageLight * 0.36 + audioMetrics.climax * 0.42 + audioMetrics.expand * 0.20 + audioMetrics.reverbTail * 0.12 + audioMetrics.songRange * 0.34))
      : 0.08;
    const geoRate = targetGeoExpand > audioMetrics.geoExpand ? 2.2 : 0.38;
    audioMetrics.geoExpand += (targetGeoExpand - audioMetrics.geoExpand) * Math.min(1.0, dt * geoRate);

    const targetQuietGlide = hasSignal ? audioMetrics.vacuumFreeze : 0.85;
    const quietRate = targetQuietGlide > audioMetrics.quietGlide ? 0.34 : 1.35;
    audioMetrics.quietGlide += (targetQuietGlide - audioMetrics.quietGlide) * Math.min(1.0, dt * quietRate);

    // Timbre-modulated viscosity: Strings = silkier inertia, Drums/Piano = crisper low-viscosity reflex
    const timbreInertia = 1.0 + audioMetrics.timbreStrings * 0.35 - audioMetrics.timbreDrums * 0.22;
    const accelRate = targetAngVel > audioMetrics.angularVel
      ? (4.4 / timbreInertia)
      : ((0.44 + audioMetrics.airViscosity * 1.15) / timbreInertia);
    audioMetrics.angularVel += (targetAngVel - audioMetrics.angularVel) * Math.min(1.0, dt * accelRate);

    // Phase 3.32: Permanent Unidirectional Celestial Spin (ZERO mid-song reversal!)
    audioMetrics.orbitDirTarget = 1.0;
    audioMetrics.orbitDir = 1.0;
    audioMetrics.orbitPhase += dt * Math.max(0.04, audioMetrics.angularVel);

    // Phase 3.32: Real-Time Genre Expression Profile Weights [Classic, Band, Vocal, Electro]
    let gTgt = [0.25, 0.25, 0.25, 0.25];
    if (state.genreMode === 1) gTgt = [1.0, 0.0, 0.0, 0.0];
    else if (state.genreMode === 2) gTgt = [0.0, 1.0, 0.0, 0.0];
    else if (state.genreMode === 3) gTgt = [0.0, 0.0, 1.0, 0.0];
    else if (state.genreMode === 4) gTgt = [0.0, 0.0, 0.0, 1.0];
    else if (hasSignal) {
      const sClassic = Math.max(0.02, audioMetrics.timbrePiano * 0.95 + audioMetrics.timbreStrings * 0.92 + audioMetrics.ostinato * 0.55 + audioMetrics.tonality * 0.45 - audioMetrics.timbreDrums * 0.55);
      const sBand    = Math.max(0.02, audioMetrics.timbreGuitar * 0.95 + audioMetrics.timbreDrums * 0.85 + audioMetrics.snarePulse * 0.50 + audioMetrics.mid * 0.25);
      const sVocal   = Math.max(0.02, audioMetrics.vocal * 0.85 + audioMetrics.reverbTail * 0.78 + audioMetrics.silk * 0.65 - audioMetrics.timbreDrums * 0.45 - audioMetrics.ostinato * 0.22);
      const sElectro = Math.max(0.02, audioMetrics.rhythmLock * 0.75 + audioMetrics.kickFlare * 0.75 + audioMetrics.treble * 0.45 + audioMetrics.turbulence * 0.40 - audioMetrics.timbreStrings * 0.42);
      const gSum = sClassic + sBand + sVocal + sElectro;
      gTgt = [sClassic / gSum, sBand / gSum, sVocal / gSum, sElectro / gSum];
    }
    const gRate = state.genreMode === 0 ? 1.6 : 6.0;
    for (let gi = 0; gi < 4; gi++) {
      audioMetrics.genreWeights[gi] += (gTgt[gi] - audioMetrics.genreWeights[gi]) * Math.min(1.0, dt * gRate);
    }

    // 3D Orbital Mode: 0 = Thermal Rising Drift (piano/silk/high tonality) <-> 1 = Tilted Orbital Vortex (strings/rhythm/climax)
    const orbitModeTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0,
          audioMetrics.rhythmLock * 0.62 +
          audioMetrics.climax * 0.55 +
          audioMetrics.turbulence * 0.48 -
          audioMetrics.silk * 0.52 -
          Math.max(0.0, audioMetrics.tonality - 0.62) * 0.45
        ))
      : 0.15;
    audioMetrics.orbitMode += (orbitModeTarget - audioMetrics.orbitMode) * Math.min(1.0, dt * 1.35);

    const panBias = audioMetrics.vocalPan * 0.35 + audioMetrics.drumPan * 0.25;
    const tiltTarget = (0.18 + audioMetrics.orbitMode * 0.36 + (audioMetrics.pitch - 0.5) * 0.28) * audioMetrics.orbitDir + panBias * 0.22;
    audioMetrics.orbitTilt += (tiltTarget - audioMetrics.orbitTilt) * Math.min(1.0, dt * 1.2);

    // Inhale (pre-drop tension / break pull) <-> Exhale (climax / release Z-expansion)
    const inhaleTarget = hasSignal
      ? (audioMetrics.breakFreeze * 0.55 + Math.max(0.0, energySlope - 0.12) * (1.0 - audioMetrics.climax) * 0.42 - audioMetrics.releaseBurst * 0.85 - audioMetrics.climax * 0.48)
      : 0.0;
    audioMetrics.inhale += (inhaleTarget - audioMetrics.inhale) * Math.min(1.0, dt * 3.2);

    // Gravity shift: heavy bass sinks gently (+), high pitch/treble/climax lifts buoyantly (-)
    const gravTarget = hasSignal
      ? Math.max(-1.0, Math.min(1.0, audioMetrics.bass * 0.72 - (audioMetrics.pitch - 0.45) * 0.95 - audioMetrics.treble * 0.45 - audioMetrics.climax * 0.32))
      : -0.08;
    audioMetrics.gravity += (gravTarget - audioMetrics.gravity) * Math.min(1.0, dt * 1.8);

    // Real Air Tremor: Low-frequency Heat-Haze refraction + High-frequency Harmonic Tuning-Fork Shimmer
    // Smooth ~0.8s morphing weights between PULSE [0], ORBIT [1], STILL [2]
    if (state.cosmosMix < 1.0) state.cosmosMix = Math.min(1.0, state.cosmosMix + dt * 1.18);
    const mwAlpha = 1.0 - Math.exp(-dt * 4.6);
    for (let mi = 0; mi < 3; mi++) {
      const tgt = (mode === mi) ? 1.0 : 0.0;
      state.modeWeights[mi] += (tgt - state.modeWeights[mi]) * mwAlpha;
    }

    const hazeTarget = (hasSignal && mode !== 2)
      ? Math.max(0.0, Math.min(1.0, audioMetrics.bass * 0.52 + audioMetrics.kickPulse * 0.46 + audioMetrics.waveAmp * 0.40)) * (mode === 1 ? 0.55 : 1.0)
      : 0.0;
    audioMetrics.heatHaze += (hazeTarget - audioMetrics.heatHaze) * Math.min(1.0, dt * (hazeTarget > audioMetrics.heatHaze ? 8.5 : 3.2));

    const shimTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0,
          audioMetrics.treble * 0.65 +
          Math.max(0.0, audioMetrics.pitch - 0.48) * 0.75 * audioMetrics.tonality +
          audioMetrics.snarePulse * 0.45 +
          audioMetrics.pluck * 0.38
        )) * (mode === 2 ? 0.35 : 1.0)
      : 0.0;
    audioMetrics.shimmer += (shimTarget - audioMetrics.shimmer) * Math.min(1.0, dt * (shimTarget > audioMetrics.shimmer ? 10.0 : 4.0));

    // Phase 3.20: Kick 3-Point Impact Flare, Vacuum Freeze, Dolly-Zoom FOV, Color Temp & Hall Afterglow
    const kickTrig = hasSignal ? Math.max(audioMetrics.kickPulse, rawKickHit * 1.25) : 0.0;
    if (kickTrig > audioMetrics.kickFlare) {
      audioMetrics.kickFlare = Math.min(1.0, kickTrig * 1.25);
    } else {
      audioMetrics.kickFlare *= Math.exp(-dt * 3.8);
    }
    const lbTarget = hasSignal ? (rawLowBass >= 0 ? rawLowBass : Math.min(1.0, nBass * 0.72 + nMid * 0.28)) : 0.0;
    audioMetrics.lowBass += (lbTarget - audioMetrics.lowBass) * Math.min(1.0, dt * (lbTarget > audioMetrics.lowBass ? 8.0 : 3.2));
    const crTarget = hasSignal ? (rawCrest >= 0 ? rawCrest : Math.max(0.15, Math.min(1.0, 0.32 + rawOnset * 0.55 - audioMetrics.sustain * 0.22))) : 0.30;
    audioMetrics.crest += (crTarget - audioMetrics.crest) * Math.min(1.0, dt * 6.5);
    const zcrTarget = hasSignal ? (rawZcr >= 0 ? rawZcr : Math.min(1.0, nTreble * 0.75 + rawOnset * 0.25)) : 0.15;
    audioMetrics.zcr += (zcrTarget - audioMetrics.zcr) * Math.min(1.0, dt * 7.5);
    const roTarget = hasSignal ? (rawRolloff >= 0 ? rawRolloff : Math.max(0.15, Math.min(1.0, 0.28 + nMid * 0.36 + nTreble * 0.42))) : 0.42;
    audioMetrics.rolloff += (roTarget - audioMetrics.rolloff) * Math.min(1.0, dt * 2.8);

    // Phase 3.45: Log-compressed Sparse Feature Wave + Continuous CPU-Integrated Phase (zero jitter)
    const logWave = (x, k) => Math.log(1.0 + Math.max(0.0, x) * k) / Math.log(1.0 + k);
    audioMetrics.waveEventCd = Math.max(0.0, audioMetrics.waveEventCd - dt);
    if (hasSignal) {
      audioMetrics.waveEnergyAvg += (energy - audioMetrics.waveEnergyAvg) * Math.min(1.0, dt * 1.1);
      const prom = Math.max(0.0, energy - audioMetrics.waveEnergyAvg * 1.14);
      const featureHit = Math.max(
        rawKickHit * 1.15,
        audioMetrics.barAccent * 0.92,
        audioMetrics.releaseBurst * 1.10,
        logWave(prom * 2.8, 6.0)
      );
      if (featureHit > 0.28 && audioMetrics.waveEventCd <= 0.0) {
        const impulse = Math.min(1.0, logWave((featureHit - 0.18) * 1.55, 4.5));
        audioMetrics.waveSparseEnv = Math.max(audioMetrics.waveSparseEnv, impulse);
        audioMetrics.waveEventCd = 0.26;
      }
    }
    audioMetrics.waveSparseEnv *= Math.exp(-dt * (mode === 1 ? 0.95 : 1.25));
    const waveMaster = Math.max(0.0, Math.min(1.5, typeof state.wav === 'number' ? state.wav : 0.50));
    const subSwell = hasSignal ? logWave(Math.max(0.0, audioMetrics.lowBass - 0.26) * 1.4, 4.0) * 0.32 : 0.0;
    const waveTarget = hasSignal
      ? Math.min(1.5, (audioMetrics.waveSparseEnv * 0.88 + subSwell) * waveMaster) * (mode === 2 ? 0.0 : (mode === 1 ? 0.62 : 1.0))
      : 0.0;
    audioMetrics.waveUndulate += (waveTarget - audioMetrics.waveUndulate) * Math.min(1.0, dt * (waveTarget > audioMetrics.waveUndulate ? 5.2 : 1.9));
    const freqTarget = hasSignal
      ? Math.max(0.15, Math.min(1.0, audioMetrics.instPitch * 0.52 + audioMetrics.rolloff * 0.48))
      : 0.45;
    audioMetrics.waveFreq += (freqTarget - audioMetrics.waveFreq) * Math.min(1.0, dt * 0.85);
    const waveSpeed = 1.65 + audioMetrics.waveFreq * 1.55 + audioMetrics.waveSparseEnv * 0.75;
    audioMetrics.wavePhasePos = (audioMetrics.wavePhasePos + dt * waveSpeed) % 628.3185;

    // Phase 3.47: 12-Semitone Chord Flux, Harmonic Tension & Melody Pitch Contour
    const cfTarget = hasSignal ? (rawChromaFlux >= 0 ? rawChromaFlux : Math.min(1.0, Math.abs(audioMetrics.pitchVel) * 0.65)) : 0.0;
    audioMetrics.chromaFlux += (cfTarget - audioMetrics.chromaFlux) * Math.min(1.0, dt * (cfTarget > audioMetrics.chromaFlux ? 5.0 : 1.35));
    const htTarget = hasSignal ? (rawHarmonicTension >= 0 ? rawHarmonicTension : Math.max(0.0, Math.min(1.0, (1.0 - audioMetrics.tonality) * 0.75))) : 0.0;
    audioMetrics.harmonicTension += (htTarget - audioMetrics.harmonicTension) * Math.min(1.0, dt * (htTarget > audioMetrics.harmonicTension ? 2.2 : 1.6));
    if (hasSignal) {
      audioMetrics.pitchBaseline += (audioMetrics.instPitch - audioMetrics.pitchBaseline) * Math.min(1.0, dt * 1.8);
      const contourTgt = Math.max(-1.0, Math.min(1.0, (audioMetrics.instPitch - audioMetrics.pitchBaseline) * 4.5)) * (mode === 2 ? 0.0 : 1.0);
      audioMetrics.pitchContour += (contourTgt - audioMetrics.pitchContour) * Math.min(1.0, dt * 3.2);
    } else {
      audioMetrics.pitchContour *= Math.exp(-dt * 2.2);
    }

    // Phase 3.48: Chladni standing-wave eigenmode transitions triggered by chord changes & chorus accents
    const CHLADNI_MODES = [[2.0, 3.0], [3.0, 5.0], [2.0, 5.0], [4.0, 7.0], [3.0, 4.0], [1.0, 5.0]];
    audioMetrics.chladniCd = Math.max(0.0, audioMetrics.chladniCd - dt);
    if (hasSignal && audioMetrics.chladniCd <= 0.0 && audioMetrics.chladniMorph >= 0.99) {
      const trigChladni = (audioMetrics.chromaFlux > 0.36) || (audioMetrics.releaseBurst > 0.48) || (audioMetrics.barAccent > 0.65 && audioMetrics.songRange > 0.62);
      if (trigChladni) {
        audioMetrics.chladniIdxA = audioMetrics.chladniIdxB;
        audioMetrics.chladniIdxB = (audioMetrics.chladniIdxB + 1 + (audioMetrics.chromaFlux > 0.58 ? 1 : 0)) % CHLADNI_MODES.length;
        audioMetrics.chladniMorph = 0.0;
        audioMetrics.chladniCd = 4.4;
      }
    }
    if (audioMetrics.chladniMorph < 1.0) {
      audioMetrics.chladniMorph = Math.min(1.0, audioMetrics.chladniMorph + dt * 0.72);
    }
    const cmT = audioMetrics.chladniMorph * audioMetrics.chladniMorph * (3.0 - 2.0 * audioMetrics.chladniMorph);
    const pairA = CHLADNI_MODES[audioMetrics.chladniIdxA];
    const pairB = CHLADNI_MODES[audioMetrics.chladniIdxB];
    audioMetrics.chladniM = pairA[0] + (pairB[0] - pairA[0]) * cmT;
    audioMetrics.chladniN = pairA[1] + (pairB[1] - pairA[1]) * cmT;
    audioMetrics.chladniLift = Math.sin(audioMetrics.chladniMorph * Math.PI) * (mode === 2 ? 0.0 : 1.0);

    const vacTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0, audioMetrics.breakFreeze * 1.05 + Math.max(0.0, 0.24 - energy) * 3.2))
      : 0.92;
    audioMetrics.vacuumFreeze += (vacTarget - audioMetrics.vacuumFreeze) * Math.min(1.0, dt * (vacTarget > audioMetrics.vacuumFreeze ? 6.5 : 4.2));

    const dollyTarget = hasSignal ? Math.min(1.0, audioMetrics.climax * 0.65 + audioMetrics.expand * 0.42 + audioMetrics.releaseBurst * 0.35) * (mode === 2 ? 0.25 : 1.0) : 0.0;
    audioMetrics.dollyFov += (dollyTarget - audioMetrics.dollyFov) * Math.min(1.0, dt * 1.8);

    const tempTarget = hasSignal ? Math.max(-1.0, Math.min(1.0, (pTreble + Math.max(0.0, audioMetrics.pitch - 0.5) * 0.8) - (pBass * 0.95))) : 0.0;
    audioMetrics.colorTemp += (tempTarget - audioMetrics.colorTemp) * Math.min(1.0, dt * 1.6);

    const glowIn = hasSignal ? Math.min(1.0, audioMetrics.climax * 0.72 + audioMetrics.kickFlare * 0.65 + audioMetrics.reverbTail * 0.55 + energy * 0.45) : 0.0;
    if (glowIn > audioMetrics.afterglow) {
      audioMetrics.afterglow += (glowIn - audioMetrics.afterglow) * Math.min(1.0, dt * 5.0);
    } else {
      audioMetrics.afterglow *= Math.exp(-dt * 0.72); // 1.4s hall reverb afterglow
    }

    // Laminar flow: smooth coherent glide during sustained vocals/melodies (yields cleanly to turbulence on drops)
    const lamRaw = hasSignal
      ? Math.max(0.0, Math.min(1.0, (audioMetrics.sustain * 0.90 + audioMetrics.vocal * 0.42) * audioMetrics.quietGate * (1.0 - audioMetrics.turbulence * 0.48)))
      : 0.0;
    audioMetrics.laminar += (lamRaw - audioMetrics.laminar) * Math.min(1.0, dt * (lamRaw > audioMetrics.laminar ? 18.0 : 2.0));

    // Full-Canvas Spatial Expansion (instant attack, silky release)
    const expTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0, audioMetrics.turbulence * 0.78 + audioMetrics.climax * 0.55 + audioMetrics.releaseBurst * 0.65 + audioMetrics.laminar * 0.25))
      : 0.0;
    audioMetrics.expand += (expTarget - audioMetrics.expand) * Math.min(1.0, dt * (expTarget > audioMetrics.expand ? 16.0 : 1.6));

    // Phase 3.14: Psychoacoustic Tonality, Attack Slope, Reverb Tail & Silk Drift (Piano / Bon Iver space)
    const tonTarget = hasSignal ? (rawTonality >= 0 ? rawTonality : Math.max(0.15, Math.min(0.95, 0.72 - audioMetrics.drumHit * 0.45 - nTreble * 0.18 + audioMetrics.sustain * 0.22))) : 0.50;
    audioMetrics.tonality += (tonTarget - audioMetrics.tonality) * Math.min(1.0, dt * 3.5);

    const atkTarget = hasSignal ? (rawAttackSlope >= 0 ? rawAttackSlope : Math.min(1.0, mtStrike * 0.65 + rawOnset * 0.45)) : 0.0;
    audioMetrics.attackSlope += (atkTarget - audioMetrics.attackSlope) * Math.min(1.0, dt * (atkTarget > audioMetrics.attackSlope ? 12.0 : 4.2));

    if (rawReverbTail >= 0) {
      audioMetrics.reverbTail += (rawReverbTail - audioMetrics.reverbTail) * Math.min(1.0, dt * (rawReverbTail > audioMetrics.reverbTail ? 3.2 : 1.4));
    } else {
      const isGentleTail = hasSignal && rawEnergy > 0.04 && rawEnergy <= audioMetrics.prevEnergy * 1.03 && audioMetrics.tonality > 0.44 && rawOnset < 0.26;
      const revTarget = (isGentleTail || (audioMetrics.sustain > 0.28 && audioMetrics.tonality > 0.48)) ? Math.min(1.0, audioMetrics.tonality * 0.95) : 0.0;
      audioMetrics.reverbTail += (revTarget - audioMetrics.reverbTail) * Math.min(1.0, dt * (revTarget > audioMetrics.reverbTail ? 1.8 : 0.75));
    }
    audioMetrics.prevEnergy = audioMetrics.prevEnergy * 0.75 + rawEnergy * 0.25;

    // Phase 3.17: Beat-Locked Kick/Snare Impulses, Rhythm Lock & Beat-Integral Clock
    const kIn = hasSignal ? Math.min(1.0, Math.max(rawKickHit, rawOnset * (nBass > 0.35 ? 0.85 : 0.0))) : 0.0;
    const sIn = hasSignal ? Math.min(1.0, Math.max(rawSnareHit, mtStrike * 0.55)) : 0.0;
    audioMetrics.kickPulse = Math.max(audioMetrics.kickPulse * Math.exp(-dt * 10.5), kIn);
    audioMetrics.snarePulse = Math.max(audioMetrics.snarePulse * Math.exp(-dt * 13.0), sIn);

    const beatEnergy = Math.max(kIn, sIn * 0.85);
    if (beatEnergy > 0.22) {
      audioMetrics.rhythmLock = Math.min(1.0, audioMetrics.rhythmLock + beatEnergy * 0.32);
    } else {
      audioMetrics.rhythmLock *= Math.exp(-dt * 0.55);
    }
    // Beat-driven integral clock: surges cleanly on kick/snare hits and eases off between beats
    audioMetrics.beatClock += dt * (0.14 + audioMetrics.kickPulse * 2.55 + audioMetrics.snarePulse * 1.85 + audioMetrics.laminar * 0.45);

    // Automatically suppress Silk Drift when a rhythmic beat is locked (keeps solo piano/Bon Iver silky without blunting rhythmic tracks)
    const silkRaw = hasSignal
      ? Math.max(0.0, Math.min(1.0,
          (audioMetrics.tonality * 0.72 + audioMetrics.reverbTail * 0.52 + audioMetrics.sustain * 0.30) *
          (1.0 - audioMetrics.turbulence * 0.78) *
          (1.0 - audioMetrics.rhythmLock * 0.85) *
          (0.28 + audioMetrics.quietGate * 0.72)
        ))
      : 0.24;
    audioMetrics.silk += (silkRaw - audioMetrics.silk) * Math.min(1.0, dt * (silkRaw > audioMetrics.silk ? 16.0 : 2.6));

    // Stage Lighting Dynamics (instant attack on note strike, silky atmospheric release)
    const lightTarget = hasSignal
      ? Math.max(0.0, Math.min(1.0, audioMetrics.quietGate * 0.30 + audioMetrics.pluck * 0.34 + audioMetrics.climax * 0.58 + audioMetrics.releaseBurst * 0.48 + audioMetrics.laminar * 0.22))
      : 0.0;
    audioMetrics.stageLight += (lightTarget - audioMetrics.stageLight) * Math.min(1.0, dt * (lightTarget > audioMetrics.stageLight ? 24.0 : 1.9));

    // Fluid advection clock: slows to cinematic suspension during pre-chorus breaks, explodes on release
    const slowMo = 1.0 - audioMetrics.breakFreeze * 0.84;
    let flowSpeed;
    if (mode === 0) {
      flowSpeed = (0.02 + audioMetrics.kickPulse * 0.72 + audioMetrics.snarePulse * 0.55 + audioMetrics.laminar * 0.34 + audioMetrics.turbulence * 0.78 + audioMetrics.releaseBurst * 0.45) * slowMo;
    } else if (mode === 1) {
      flowSpeed = (0.02 + audioMetrics.laminar * 0.30 + audioMetrics.turbulence * 0.55 + audioMetrics.releaseBurst * 0.28) * slowMo;
    } else {
      flowSpeed = (0.01 + audioMetrics.laminar * 0.24 + audioMetrics.turbulence * 0.30) * slowMo;
    }
    audioMetrics.flowTime += dt * flowSpeed;

    // Phase 3.37: Zero-Warp In-Place Photonic Bloom Clusters (Relative Peak Prominence + Graceful 280-520ms Afterglow)
    const sen = Math.max(0.0, Math.min(1.0, state.sen));
    const genrePunch = 0.76 + audioMetrics.genreWeights[1] * 0.26 + audioMetrics.genreWeights[3] * 0.32 - audioMetrics.genreWeights[0] * 0.14;
    const visGain = Math.max(0.08, Math.min(1.18, (0.14 + Math.pow(sen, 0.90) * 0.94) * genrePunch * (mode === 2 ? 0.40 : 1.0)));
    audioMetrics.visStrength = visGain;
    for (let c = 0; c < 5; c++) audioMetrics.evCd[c] = Math.max(0, audioMetrics.evCd[c] - dt);

    const dBass = Math.max(0, nBass - audioMetrics.evPrevBass);
    const dMid = Math.max(0, nMid - audioMetrics.evPrevMid);
    const dTreble = Math.max(0, nTreble - audioMetrics.evPrevTreble);
    const dVocal = Math.max(0, audioMetrics.vocal - audioMetrics.evPrevVocal);
    audioMetrics.evPrevBass = audioMetrics.evPrevBass * 0.60 + nBass * 0.40;
    audioMetrics.evPrevMid = audioMetrics.evPrevMid * 0.56 + nMid * 0.44;
    audioMetrics.evPrevTreble = audioMetrics.evPrevTreble * 0.54 + nTreble * 0.46;
    audioMetrics.evPrevVocal = audioMetrics.evPrevVocal * 0.74 + audioMetrics.vocal * 0.26;
    // Rolling 1.2s energy baselines so quiet intros/arpeggios only trigger on truly prominent accents
    const avgAlpha = Math.min(1.0, dt * 1.4);
    audioMetrics.evAvgBass += (nBass - audioMetrics.evAvgBass) * avgAlpha;
    audioMetrics.evAvgMid += (nMid - audioMetrics.evAvgMid) * avgAlpha;
    audioMetrics.evAvgTreble += (nTreble - audioMetrics.evAvgTreble) * avgAlpha;

    if (hasSignal && sen > 0.05 && rawEnergy > 0.055) {
      const threshScale = 1.48 - sen * 0.66; // Low SEN = prominent accents only; High SEN = clear beat-by-beat blooms
      const promRatio = 1.52 - sen * 0.28;   // Required prominence above rolling baseline
      const orbitA = audioMetrics.orbitPhase * 0.42 + audioMetrics.flowTime * 0.45;

      // Type 0: KICK / BASS DRUM -> Deep luminous core bloom near lower obsidian horizon (Phase 3.42: ceiling-safe for loud rock/EDM choruses)
      const kickScore = Math.max(kIn * 1.05, dBass * 2.6 + (rawKickHit > 0 ? rawKickHit * 0.98 : 0));
      const kickBaselineGate = Math.min(0.88, Math.max(0.14, audioMetrics.evAvgBass * promRatio));
      const kickProm = (nBass > kickBaselineGate) || (rawKickHit > 0.34) || (kIn > 0.40);
      if (audioMetrics.evCd[0] <= 0 && kickProm && kickScore > 0.28 * threshScale) {
        const kx = Math.sin(orbitA * 1.5) * 0.30 + audioMetrics.drumPan * 0.24;
        const ky = -0.34 + Math.cos(orbitA * 1.2) * 0.07;
        spawnPhotonicCluster(0, Math.min(1.0, kickScore * 1.05), kx, ky, 0.06, 0.32, 0.48, 0.12);
        audioMetrics.evCd[0] = 0.19;
      }

      // Type 1: SNARE / RIMSHOT / CLAP -> Crisp star-cluster bloom on alternating upper flanks (340ms fade)
      const snareScore = Math.max(sIn * 0.95, dMid * 2.5 + audioMetrics.hammer * 0.45);
      const snareProm = nMid > Math.max(0.14, audioMetrics.evAvgMid * promRatio);
      if (audioMetrics.evCd[1] <= 0 && snareProm && snareScore > 0.32 * threshScale) {
        audioMetrics.evSideFlip = -audioMetrics.evSideFlip;
        const side = Math.abs(audioMetrics.drumPan) > 0.18 ? Math.sign(audioMetrics.drumPan) : audioMetrics.evSideFlip;
        const sx = side * (0.58 + (Math.sin(orbitA * 2.4) * 0.5 + 0.5) * 0.24);
        const sy = 0.22 + (Math.cos(orbitA * 2.0) * 0.5 + 0.5) * 0.34;
        spawnPhotonicCluster(1, Math.min(1.0, snareScore * 0.98), sx, sy, 0.14, 0.23, 0.34, 0.52);
        audioMetrics.evCd[1] = 0.19;
      }

      // Type 2: HI-HAT / CYMBAL -> Delicate silver-white micro-star cluster in upper void (280ms fade)
      const hatScore = Math.max(dTreble * 2.8, audioMetrics.highSpark * 0.72);
      const hatProm = nTreble > Math.max(0.12, audioMetrics.evAvgTreble * (promRatio + 0.08));
      if (audioMetrics.evCd[2] <= 0 && hatProm && hatScore > 0.32 * threshScale) {
        const hx = Math.sin(orbitA * 3.4 + audioMetrics.instPitch * 6.28) * 0.76;
        const hy = 0.58 + (Math.cos(orbitA * 3.1) * 0.5 + 0.5) * 0.24;
        spawnPhotonicCluster(2, Math.min(0.92, hatScore * 0.90), hx, hy, 0.18, 0.17, 0.28, 0.90);
        audioMetrics.evCd[2] = 0.18;
      }

      // Type 3: PIANO / GUITAR PLUCK / SYNTH -> Pitch-elevation star-pocket bloom (380ms fade)
      const pluckScore = Math.max(audioMetrics.pluck * 0.95, audioMetrics.hammer * 0.78);
      if (audioMetrics.evCd[3] <= 0 && pluckScore > 0.36 * threshScale) {
        const pH = Math.max(0.0, Math.min(1.0, audioMetrics.instPitch));
        const pAng = pH * 4.5 + orbitA * 1.1;
        const px = Math.cos(pAng) * (0.60 + (1.0 - pH) * 0.14);
        const py = -0.22 + pH * 0.82;
        spawnPhotonicCluster(3, Math.min(0.94, pluckScore * 0.92), px, py, 0.12, 0.20, 0.38, pH);
        audioMetrics.evCd[3] = 0.23;
      }

      // Type 4: VOCAL ENTRANCE / BRASS & STRING ACCENT -> Serene silhouette star-flux bloom (520ms fade)
      const vocalScore = Math.max(dVocal * 3.0, (audioMetrics.vocal > 0.52 && audioMetrics.attackSlope > 0.34) ? audioMetrics.vocal * 0.70 : 0);
      if (audioMetrics.evCd[4] <= 0 && vocalScore > 0.38 * threshScale) {
        const vx = audioMetrics.vocalPan * 0.54 + Math.sin(orbitA) * 0.16;
        const vy = 0.08 + (audioMetrics.instPitch - 0.5) * 0.42;
        spawnPhotonicCluster(4, Math.min(0.90, vocalScore * 0.88), vx, vy, 0.10, 0.30, 0.52, 0.65);
        audioMetrics.evCd[4] = 0.36;
      }
    }

    for (let i = 0; i < 6; i++) {
      const s = audioMetrics.evSlots[i];
      s.age += dt;
      const ageNorm = s.dur > 0.001 ? Math.min(1.0, s.age / s.dur) : 1.0;
      // Smooth 25ms rise + graceful cubic ease-out afterglow (zero strobe flicker!)
      const riseT = Math.min(1.0, s.age / 0.025);
      const attackEnv = riseT * riseT * (3.0 - 2.0 * riseT);
      const decayEnv = ageNorm < 1.0 ? Math.pow(1.0 - ageNorm, 2.2) : 0.0;
      const intensity = (ageNorm < 1.0 ? (s.peak * attackEnv * decayEnv) : 0.0);
      const base = i * 4;
      audioMetrics.evPos[base] = s.x;
      audioMetrics.evPos[base + 1] = s.y;
      audioMetrics.evPos[base + 2] = s.z;
      audioMetrics.evPos[base + 3] = s.rad;
      audioMetrics.evMeta[base] = intensity;
      audioMetrics.evMeta[base + 1] = ageNorm;
      audioMetrics.evMeta[base + 2] = s.type;
      audioMetrics.evMeta[base + 3] = s.hue;
    }

    if (state.playerVisible) {
      const lvl = hasSignal ? Math.min(1.0, audioMetrics.bass * 0.58 + audioMetrics.mid * 0.42 + audioMetrics.relPeak * 0.18) : 0;
      vuBar.style.transform = 'scaleX(' + lvl.toFixed(3) + ')';
    }
  }

