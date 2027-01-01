'use strict';
// MERIDIAN MONOLITH — 3D Layered WebGL Renderer with Per-Motif Programs & 3-Layer Safety Net

let gl = null;
let reliefProg = null;
let pointProg = null;
let safePointProg = null;
let rLocs = null;
let pLocs = null;
let safePLocs = null;
let quadVbo = null;
let reliefTex = null;
let vbos = { posFrom: null, posTo: null, colFrom: null, colTo: null, meta: null, normal: null };

const cosmosProgs = new Array(6).fill(null);
const cosmosLocs = new Array(6).fill(null);
const cosmosFailed = new Array(6).fill(false);
let lastGlError = '';
let glErrorToasted = false;

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = String(gl.getShaderInfoLog(sh) || 'compile error').trim();
    lastGlError = (type === gl.VERTEX_SHADER ? 'VS: ' : 'FS: ') + log;
    console.error('Shader compile:', log);
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function linkProgram(vsSrc, fsSrc) {
  const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = String(gl.getProgramInfoLog(p) || 'link error').trim();
    lastGlError = 'LINK: ' + log;
    console.error('Program link:', log);
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

function reportGlErrorOnce() {
  if (glErrorToasted || !lastGlError) return;
  glErrorToasted = true;
  if (typeof showToast === 'function') {
    showToast('GL: ' + lastGlError.replace(/\s+/g, ' ').slice(0, 48));
  }
}

function extractPointLocs(prog) {
  return {
    aPosFrom: gl.getAttribLocation(prog, 'aPosFrom'),
    aPosTo: gl.getAttribLocation(prog, 'aPosTo'),
    aColFrom: gl.getAttribLocation(prog, 'aColFrom'),
    aColTo: gl.getAttribLocation(prog, 'aColTo'),
    aMeta: gl.getAttribLocation(prog, 'aMeta'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uTransition: gl.getUniformLocation(prog, 'uTransition'),
    uDpr: gl.getUniformLocation(prog, 'uDpr'),
    uAspect: gl.getUniformLocation(prog, 'uAspect'),
    uRot: gl.getUniformLocation(prog, 'uRot'),
    uZoom: gl.getUniformLocation(prog, 'uZoom'),
    uBass: gl.getUniformLocation(prog, 'uBass'),
    uMid: gl.getUniformLocation(prog, 'uMid'),
    uTreble: gl.getUniformLocation(prog, 'uTreble'),
    uOnset: gl.getUniformLocation(prog, 'uOnset'),
    uLum: gl.getUniformLocation(prog, 'uLum'),
    uDen: gl.getUniformLocation(prog, 'uDen'),
    uPreset: gl.getUniformLocation(prog, 'uPreset'),
    uDensityComp: gl.getUniformLocation(prog, 'uDensityComp'),
    uMotion: gl.getUniformLocation(prog, 'uMotion'),
    uShock: gl.getUniformLocation(prog, 'uShock'),
    uFlowTime: gl.getUniformLocation(prog, 'uFlowTime'),
    uDyn: gl.getUniformLocation(prog, 'uDyn'),
    uBeat: gl.getUniformLocation(prog, 'uBeat'),
    uBar: gl.getUniformLocation(prog, 'uBar'),
    uPitch: gl.getUniformLocation(prog, 'uPitch'),
    uVocal: gl.getUniformLocation(prog, 'uVocal'),
    uSustain: gl.getUniformLocation(prog, 'uSustain'),
    uDrumPan: gl.getUniformLocation(prog, 'uDrumPan'),
    uDrumHit: gl.getUniformLocation(prog, 'uDrumHit'),
    uVocalPan: gl.getUniformLocation(prog, 'uVocalPan'),
    uHighPan: gl.getUniformLocation(prog, 'uHighPan'),
    uHighSpark: gl.getUniformLocation(prog, 'uHighSpark'),
    uWindX: gl.getUniformLocation(prog, 'uWindX'),
    uLaminar: gl.getUniformLocation(prog, 'uLaminar'),
    uTurbulence: gl.getUniformLocation(prog, 'uTurbulence'),
    uQuietGate: gl.getUniformLocation(prog, 'uQuietGate'),
    uClimax: gl.getUniformLocation(prog, 'uClimax'),
    uExpand: gl.getUniformLocation(prog, 'uExpand'),
    uBreakFreeze: gl.getUniformLocation(prog, 'uBreakFreeze'),
    uStageLight: gl.getUniformLocation(prog, 'uStageLight'),
    uSilk: gl.getUniformLocation(prog, 'uSilk'),
    uReverbTail: gl.getUniformLocation(prog, 'uReverbTail'),
    uAttackSlope: gl.getUniformLocation(prog, 'uAttackSlope'),
    uPluck: gl.getUniformLocation(prog, 'uPluck'),
    uKick: gl.getUniformLocation(prog, 'uKick'),
    uSnare: gl.getUniformLocation(prog, 'uSnare'),
    uBeatClock: gl.getUniformLocation(prog, 'uBeatClock'),
    uWavePhase: gl.getUniformLocation(prog, 'uWavePhase'),
    uWaveAmp: gl.getUniformLocation(prog, 'uWaveAmp'),
    uOrbitPhase: gl.getUniformLocation(prog, 'uOrbitPhase'),
    uOrbitMode: gl.getUniformLocation(prog, 'uOrbitMode'),
    uOrbitTilt: gl.getUniformLocation(prog, 'uOrbitTilt'),
    uOrbitDir: gl.getUniformLocation(prog, 'uOrbitDir'),
    uAirVis: gl.getUniformLocation(prog, 'uAirVis'),
    uInhale: gl.getUniformLocation(prog, 'uInhale'),
    uGravity: gl.getUniformLocation(prog, 'uGravity'),
    uShimmer: gl.getUniformLocation(prog, 'uShimmer'),
    uKickFlare: gl.getUniformLocation(prog, 'uKickFlare'),
    uVacuumFreeze: gl.getUniformLocation(prog, 'uVacuumFreeze'),
    uDollyFov: gl.getUniformLocation(prog, 'uDollyFov'),
    uColorTemp: gl.getUniformLocation(prog, 'uColorTemp'),
    uAfterglow: gl.getUniformLocation(prog, 'uAfterglow'),
    uCompMode: gl.getUniformLocation(prog, 'uCompMode'),
    uCompColor: gl.getUniformLocation(prog, 'uCompColor'),
    uPassMode: gl.getUniformLocation(prog, 'uPassMode'),
    uModeW: gl.getUniformLocation(prog, 'uModeW'),
    uTempoNorm: gl.getUniformLocation(prog, 'uTempoNorm'),
    uGeoExpand: gl.getUniformLocation(prog, 'uGeoExpand'),
    uQuietGlide: gl.getUniformLocation(prog, 'uQuietGlide'),
    uBarAccent: gl.getUniformLocation(prog, 'uBarAccent'),
    uTimbre: gl.getUniformLocation(prog, 'uTimbre'),
    uGenreW: gl.getUniformLocation(prog, 'uGenreW'),
    uHammer: gl.getUniformLocation(prog, 'uHammer'),
    uInstPitch: gl.getUniformLocation(prog, 'uInstPitch'),
    uPitchVel: gl.getUniformLocation(prog, 'uPitchVel'),
    uOstinato: gl.getUniformLocation(prog, 'uOstinato'),
    uTrueColor: gl.getUniformLocation(prog, 'uTrueColor'),
    uEvPos: gl.getUniformLocation(prog, 'uEvPos'),
    uEvMeta: gl.getUniformLocation(prog, 'uEvMeta'),
    uVisStrength: gl.getUniformLocation(prog, 'uVisStrength'),
    uLowBass: gl.getUniformLocation(prog, 'uLowBass'),
    uCrest: gl.getUniformLocation(prog, 'uCrest'),
    uRolloff: gl.getUniformLocation(prog, 'uRolloff')
  };
}

function getCosmosProgram(motifId) {
  const id = Math.max(0, Math.min(5, (motifId | 0)));
  if (cosmosProgs[id]) return { prog: cosmosProgs[id], locs: cosmosLocs[id] };
  if (!cosmosFailed[id]) {
    const p = linkProgram(buildCosmosVert(id), POINT_FRAG);
    if (p) {
      cosmosProgs[id] = p;
      cosmosLocs[id] = extractPointLocs(p);
      return { prog: p, locs: cosmosLocs[id] };
    }
    cosmosFailed[id] = true;
    reportGlErrorOnce();
  }
  if (id !== 0 && cosmosProgs[0]) {
    return { prog: cosmosProgs[0], locs: cosmosLocs[0] };
  }
  if (safePointProg && safePLocs) {
    return { prog: safePointProg, locs: safePLocs };
  }
  return { prog: null, locs: null };
}

function uploadReliefTexture(src) {
  if (!gl || !reliefTex) return;
  gl.bindTexture(gl.TEXTURE_2D, reliefTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const w = src.width || src.naturalWidth || 0;
  const h = src.height || src.naturalHeight || 0;
  const isWebGL2 = (typeof WebGL2RenderingContext !== 'undefined') && (gl instanceof WebGL2RenderingContext);
  const isPow2 = (v) => v > 0 && (v & (v - 1)) === 0;
  if (w > 0 && h > 0 && (isWebGL2 || (isPow2(w) && isPow2(h)))) {
    try {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      if (aniso) {
        const maxA = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
        gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxA));
      }
    } catch (_) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
}

function initWebGL() {
  const opts = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false };
  gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  if (!gl) { showToast('WebGL Unavailable'); return false; }

  // Layer 1: Independent Relief (Album Specimen + Obsidian Mirror) Program
  reliefProg = linkProgram(RELIEF_VERT, RELIEF_FRAG);
  if (reliefProg) {
    rLocs = {
      aQuad: gl.getAttribLocation(reliefProg, 'aQuad'),
      uTex: gl.getUniformLocation(reliefProg, 'uTex'),
      uTime: gl.getUniformLocation(reliefProg, 'uTime'),
      uTransition: gl.getUniformLocation(reliefProg, 'uTransition'),
      uAspect: gl.getUniformLocation(reliefProg, 'uAspect'),
      uTexAspect: gl.getUniformLocation(reliefProg, 'uTexAspect'),
      uRot: gl.getUniformLocation(reliefProg, 'uRot'),
      uZoom: gl.getUniformLocation(reliefProg, 'uZoom'),
      uBass: gl.getUniformLocation(reliefProg, 'uBass'),
      uMid: gl.getUniformLocation(reliefProg, 'uMid'),
      uOnset: gl.getUniformLocation(reliefProg, 'uOnset'),
      uLum: gl.getUniformLocation(reliefProg, 'uLum'),
      uPreset: gl.getUniformLocation(reliefProg, 'uPreset'),
      uBgColor: gl.getUniformLocation(reliefProg, 'uBgColor'),
      uBgTol: gl.getUniformLocation(reliefProg, 'uBgTol'),
      uCutBg: gl.getUniformLocation(reliefProg, 'uCutBg'),
      uMotion: gl.getUniformLocation(reliefProg, 'uMotion'),
      uShock: gl.getUniformLocation(reliefProg, 'uShock'),
      uDyn: gl.getUniformLocation(reliefProg, 'uDyn'),
      uClimax: gl.getUniformLocation(reliefProg, 'uClimax'),
      uAuraColor: gl.getUniformLocation(reliefProg, 'uAuraColor'),
      uPitch: gl.getUniformLocation(reliefProg, 'uPitch'),
      uVocal: gl.getUniformLocation(reliefProg, 'uVocal'),
      uSustain: gl.getUniformLocation(reliefProg, 'uSustain'),
      uDrumPan: gl.getUniformLocation(reliefProg, 'uDrumPan'),
      uDrumHit: gl.getUniformLocation(reliefProg, 'uDrumHit'),
      uStageLight: gl.getUniformLocation(reliefProg, 'uStageLight'),
      uTreble: gl.getUniformLocation(reliefProg, 'uTreble'),
      uSilk: gl.getUniformLocation(reliefProg, 'uSilk'),
      uAttackSlope: gl.getUniformLocation(reliefProg, 'uAttackSlope'),
      uPluck: gl.getUniformLocation(reliefProg, 'uPluck'),
      uKick: gl.getUniformLocation(reliefProg, 'uKick'),
      uSnare: gl.getUniformLocation(reliefProg, 'uSnare'),
      uBeatClock: gl.getUniformLocation(reliefProg, 'uBeatClock'),
      uWavePhase: gl.getUniformLocation(reliefProg, 'uWavePhase'),
      uWaveAmp: gl.getUniformLocation(reliefProg, 'uWaveAmp'),
      uOrbitPhase: gl.getUniformLocation(reliefProg, 'uOrbitPhase'),
      uOrbitMode: gl.getUniformLocation(reliefProg, 'uOrbitMode'),
      uHeatHaze: gl.getUniformLocation(reliefProg, 'uHeatHaze'),
      uInhale: gl.getUniformLocation(reliefProg, 'uInhale'),
      uGravity: gl.getUniformLocation(reliefProg, 'uGravity'),
      uKickFlare: gl.getUniformLocation(reliefProg, 'uKickFlare'),
      uVacuumFreeze: gl.getUniformLocation(reliefProg, 'uVacuumFreeze'),
      uColorTemp: gl.getUniformLocation(reliefProg, 'uColorTemp'),
      uAfterglow: gl.getUniformLocation(reliefProg, 'uAfterglow'),
      uCompMode: gl.getUniformLocation(reliefProg, 'uCompMode'),
      uCompColor: gl.getUniformLocation(reliefProg, 'uCompColor'),
      uModeW: gl.getUniformLocation(reliefProg, 'uModeW'),
      uGenreW: gl.getUniformLocation(reliefProg, 'uGenreW'),
      uHammer: gl.getUniformLocation(reliefProg, 'uHammer'),
      uInstPitch: gl.getUniformLocation(reliefProg, 'uInstPitch'),
      uPitchVel: gl.getUniformLocation(reliefProg, 'uPitchVel'),
      uOstinato: gl.getUniformLocation(reliefProg, 'uOstinato'),
      uTrueColor: gl.getUniformLocation(reliefProg, 'uTrueColor'),
      uSharpQuality: gl.getUniformLocation(reliefProg, 'uSharpQuality'),
      uViewportH: gl.getUniformLocation(reliefProg, 'uViewportH'),
      uTexSize: gl.getUniformLocation(reliefProg, 'uTexSize'),
      uLowBass: gl.getUniformLocation(reliefProg, 'uLowBass'),
      uZcr: gl.getUniformLocation(reliefProg, 'uZcr'),
      uRolloff: gl.getUniformLocation(reliefProg, 'uRolloff')
    };
  } else {
    reportGlErrorOnce();
  }

  // Layer 2: Safe Minimal Fallback Point Program (never leaves the void empty)
  safePointProg = linkProgram(POINT_VERT_SAFE, POINT_FRAG);
  if (safePointProg) {
    safePLocs = extractPointLocs(safePointProg);
  }

  // Layer 3: Lightweight Per-Motif Point Program (compile initial motif + Spiral baseline)
  const initialMotif = getCosmosProgram(state.cosmosMode);
  if (state.cosmosMode !== 0) getCosmosProgram(0);
  pointProg = initialMotif.prog || safePointProg;
  pLocs = initialMotif.locs || safePLocs;

  if (!reliefProg && !pointProg) {
    reportGlErrorOnce();
    return false;
  }

  quadVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const allocVbo = (byteSize) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, byteSize, gl.DYNAMIC_DRAW);
    return b;
  };

  vbos = {
    posFrom: allocVbo(MAX_POINTS * 3 * 4),
    posTo: allocVbo(MAX_POINTS * 3 * 4),
    colFrom: allocVbo(MAX_POINTS * 4 * 4),
    colTo: allocVbo(MAX_POINTS * 4 * 4),
    meta: allocVbo(MAX_POINTS * 4 * 4),
    normal: allocVbo(MAX_POINTS * 3 * 4)
  };

  reliefTex = gl.createTexture();
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.clearColor(0.012, 0.012, 0.016, 1.0);
  resizeCanvas();
  return true;
}

function uploadPointsRange(startIdx, endIdx) {
  if (!gl || !vbos.posTo || endIdx <= startIdx) return;
  const s3 = startIdx * 3, e3 = endIdx * 3;
  const s4 = startIdx * 4, e4 = endIdx * 4;
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.posFrom);
  gl.bufferSubData(gl.ARRAY_BUFFER, s3 * 4, bufPosFrom.subarray(s3, e3));
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.posTo);
  gl.bufferSubData(gl.ARRAY_BUFFER, s3 * 4, bufPosTo.subarray(s3, e3));
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.colFrom);
  gl.bufferSubData(gl.ARRAY_BUFFER, s4 * 4, bufColFrom.subarray(s4, e4));
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.colTo);
  gl.bufferSubData(gl.ARRAY_BUFFER, s4 * 4, bufColTo.subarray(s4, e4));
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.meta);
  gl.bufferSubData(gl.ARRAY_BUFFER, s4 * 4, bufMeta.subarray(s4, e4));
  gl.bindBuffer(gl.ARRAY_BUFFER, vbos.normal);
  gl.bufferSubData(gl.ARRAY_BUFFER, s3 * 4, bufNormal.subarray(s3, e3));
}

function bindAttr(buf, loc, size) {
  if (loc < 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}

let currentDpr = 1, currentAspect = 1;
let adaptAvgMs = 16.6, adaptSlowSec = 0, adaptFastSec = 0, lastRenderPaintMs = 0;

function resizeCanvas() {
  if (!gl) return;
  const qp = (typeof getActiveQualityProfile === 'function') ? getActiveQualityProfile() : { dprMax: 2.0 };
  const scale = state.adaptiveDpr ? Math.max(0.84, Math.min(1.0, state.adaptiveDprScale || 1.0)) : 1.0;
  currentDpr = Math.max(0.9, Math.min(window.devicePixelRatio || 1, qp.dprMax) * scale);
  const w = Math.max(1, Math.floor(window.innerWidth * currentDpr));
  const h = Math.max(1, Math.floor(window.innerHeight * currentDpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  currentAspect = w / h;
  gl.viewport(0, 0, w, h);
}

/* =========================================================================
 * 7. Render Loop
 * ========================================================================= */
let rafId = 0, lastFrameMs = 0, elapsedSec = 0;

function renderFrame(now) {
  if (!state.pageVisible) { rafId = 0; return; }
  rafId = requestAnimationFrame(renderFrame);

  // Phase 3.38: Optional FPS cap pacing (AUTO / 60 / 30) for tablet thermals & battery
  const fpsCap = FPS_CAPS[state.fpsCapIdx] || 0;
  if (fpsCap > 0 && lastRenderPaintMs > 0) {
    const minInterval = (1000.0 / fpsCap) - 1.5;
    if ((now - lastRenderPaintMs) < minInterval) return;
  }
  const rawFrameMs = lastRenderPaintMs > 0 ? Math.min(80, Math.max(4, now - lastRenderPaintMs)) : 16.6;
  lastRenderPaintMs = now;

  if (!lastFrameMs) lastFrameMs = now;
  const dt = Math.min(0.05, Math.max(0.0, (now - lastFrameMs) * 0.001));
  lastFrameMs = now;
  elapsedSec += dt;

  // Phase 3.38: Adaptive DPR auto-tuner (steps down smoothly if <43fps persists, recovers when comfortable)
  if (state.adaptiveDpr && fpsCap !== 30) {
    adaptAvgMs += (rawFrameMs - adaptAvgMs) * 0.06;
    if (adaptAvgMs > 23.5) {
      adaptSlowSec += dt;
      adaptFastSec = 0;
      if (adaptSlowSec > 2.6 && state.adaptiveDprScale > 0.86) {
        state.adaptiveDprScale = Math.max(0.85, state.adaptiveDprScale - 0.06);
        adaptSlowSec = 0;
        resizeCanvas();
      }
    } else if (adaptAvgMs < 13.5) {
      adaptFastSec += dt;
      adaptSlowSec = 0;
      if (adaptFastSec > 4.5 && state.adaptiveDprScale < 0.99) {
        state.adaptiveDprScale = Math.min(1.0, state.adaptiveDprScale + 0.06);
        adaptFastSec = 0;
        resizeCanvas();
      }
    } else {
      adaptSlowSec = Math.max(0, adaptSlowSec - dt * 0.5);
      adaptFastSec = Math.max(0, adaptFastSec - dt * 0.5);
    }
  }

  stepProgressiveBuild();
  if (state.transition < 1.0) {
    state.transition = Math.min(1.0, (now - state.transitionStart) / 1200.0);
  }
  updateAudioMetrics(dt);

  if (!state.isDraggingCanvas) {
    const maxSoft = 20 * (Math.PI / 180);
    state.targetRotX = Math.max(-maxSoft, Math.min(maxSoft, state.targetRotX + state.rotVelX * dt));
    state.targetRotY = Math.max(-maxSoft, Math.min(maxSoft, state.targetRotY + state.rotVelY * dt));
    state.rotVelX *= Math.exp(-5.5 * dt);
    state.rotVelY *= Math.exp(-5.5 * dt);
    state.targetRotX *= Math.pow(0.32, dt);
    state.targetRotY *= Math.pow(0.32, dt);
  }
  const stillMul = Math.max(0.0, 1.0 - state.modeWeights[2]);
  const driftAmp = 0.044 * stillMul * (0.65 + audioMetrics.climax * 0.55 + audioMetrics.mid * 0.20);
  const pitchTilt = -(audioMetrics.pitch - 0.50) * 0.048 * stillMul;
  const spatialYaw = audioMetrics.vocalPan * 0.026 * stillMul * (0.4 + audioMetrics.sustain * 0.6);
  const driftY = Math.sin(elapsedSec * 0.42 + audioMetrics.flowTime * 0.28) * driftAmp + spatialYaw;
  const driftX = Math.cos(elapsedSec * 0.31 + audioMetrics.flowTime * 0.20) * driftAmp * 0.58 + pitchTilt;

  const damp = 1.0 - Math.exp(-8.5 * dt);
  state.rotX += (state.targetRotX + state.gyroX + (state.isDraggingCanvas ? 0 : driftX) - state.rotX) * damp;
  state.rotY += (state.targetRotY + state.gyroY + (state.isDraggingCanvas ? 0 : driftY) - state.rotY) * damp;
  state.zoom += (state.targetZoom - state.zoom) * damp;

  if (!gl) return;
  gl.clear(gl.COLOR_BUFFER_BIT);

  const dynZoom = state.zoom * (1.0 + audioMetrics.impactZoom);
  const compRgb = computeSplitCompColor(state.auraColor);
  const activeCosmos = getCosmosProgram(state.cosmosMode);
  const activeProg = activeCosmos.prog;
  const activeLocs = activeCosmos.locs;

  const bindPointPass = () => {
    gl.useProgram(activeProg);
    bindAttr(vbos.posFrom, activeLocs.aPosFrom, 3);
    bindAttr(vbos.posTo, activeLocs.aPosTo, 3);
    bindAttr(vbos.colFrom, activeLocs.aColFrom, 4);
    bindAttr(vbos.colTo, activeLocs.aColTo, 4);
    bindAttr(vbos.meta, activeLocs.aMeta, 4);
    bindAttr(vbos.normal, activeLocs.aNormal, 3);

    const qpActive = (typeof getActiveQualityProfile === 'function') ? getActiveQualityProfile() : { maxPoints: MAX_POINTS, sharpLevel: 0.65 };
    const effectivePointCount = Math.min(activePointCount, qpActive.maxPoints);
    const densityComp = Math.pow(64000 / Math.max(20000, effectivePointCount), 0.40);
    gl.uniform1f(activeLocs.uTime, elapsedSec);
    gl.uniform1f(activeLocs.uTransition, state.transition);
    gl.uniform1f(activeLocs.uDpr, currentDpr);
    gl.uniform1f(activeLocs.uAspect, currentAspect);
    gl.uniform2f(activeLocs.uRot, state.rotX, state.rotY);
    gl.uniform1f(activeLocs.uZoom, dynZoom);
    gl.uniform1f(activeLocs.uBass, audioMetrics.bass);
    gl.uniform1f(activeLocs.uMid, audioMetrics.mid);
    gl.uniform1f(activeLocs.uTreble, audioMetrics.treble);
    gl.uniform1f(activeLocs.uOnset, audioMetrics.onset);
    gl.uniform1f(activeLocs.uLum, state.lum);
    gl.uniform1f(activeLocs.uDen, state.den);
    gl.uniform1f(activeLocs.uPreset, state.preset);
    gl.uniform1f(activeLocs.uDensityComp, densityComp);
    gl.uniform1f(activeLocs.uMotion, state.motionMode);
    gl.uniform1f(activeLocs.uShock, audioMetrics.shock);
    gl.uniform1f(activeLocs.uFlowTime, audioMetrics.flowTime);
    gl.uniform1f(activeLocs.uDyn, audioMetrics.relPeak);
    gl.uniform1f(activeLocs.uBeat, audioMetrics.beatPulse);
    gl.uniform1f(activeLocs.uBar, audioMetrics.barAccent);
    gl.uniform1f(activeLocs.uPitch, audioMetrics.pitch);
    gl.uniform1f(activeLocs.uVocal, audioMetrics.vocal);
    gl.uniform1f(activeLocs.uSustain, audioMetrics.sustain);
    gl.uniform1f(activeLocs.uDrumPan, audioMetrics.drumPan);
    gl.uniform1f(activeLocs.uDrumHit, audioMetrics.drumHit);
    gl.uniform1f(activeLocs.uVocalPan, audioMetrics.vocalPan);
    gl.uniform1f(activeLocs.uHighPan, audioMetrics.highPan);
    gl.uniform1f(activeLocs.uHighSpark, audioMetrics.highSpark);
    gl.uniform1f(activeLocs.uWindX, audioMetrics.windX);
    gl.uniform1f(activeLocs.uLaminar, audioMetrics.laminar);
    gl.uniform1f(activeLocs.uTurbulence, audioMetrics.turbulence);
    gl.uniform1f(activeLocs.uQuietGate, audioMetrics.quietGate);
    gl.uniform1f(activeLocs.uClimax, audioMetrics.climax);
    gl.uniform1f(activeLocs.uExpand, audioMetrics.expand);
    gl.uniform1f(activeLocs.uBreakFreeze, audioMetrics.breakFreeze);
    gl.uniform1f(activeLocs.uStageLight, audioMetrics.stageLight);
    gl.uniform1f(activeLocs.uSilk, audioMetrics.silk);
    gl.uniform1f(activeLocs.uReverbTail, audioMetrics.reverbTail);
    gl.uniform1f(activeLocs.uAttackSlope, audioMetrics.attackSlope);
    gl.uniform1f(activeLocs.uPluck, audioMetrics.pluck);
    gl.uniform1f(activeLocs.uKick, audioMetrics.kickPulse);
    gl.uniform1f(activeLocs.uSnare, audioMetrics.snarePulse);
    gl.uniform1f(activeLocs.uBeatClock, audioMetrics.beatClock);
    gl.uniform1f(activeLocs.uWavePhase, audioMetrics.wavePhase);
    gl.uniform1f(activeLocs.uWaveAmp, audioMetrics.waveAmp);
    gl.uniform1f(activeLocs.uOrbitPhase, audioMetrics.orbitPhase);
    gl.uniform1f(activeLocs.uOrbitMode, audioMetrics.orbitMode);
    gl.uniform1f(activeLocs.uOrbitTilt, audioMetrics.orbitTilt);
    gl.uniform1f(activeLocs.uOrbitDir, audioMetrics.orbitDir);
    gl.uniform1f(activeLocs.uAirVis, audioMetrics.airViscosity);
    gl.uniform1f(activeLocs.uInhale, audioMetrics.inhale);
    gl.uniform1f(activeLocs.uGravity, audioMetrics.gravity);
    gl.uniform1f(activeLocs.uShimmer, audioMetrics.shimmer);
    gl.uniform1f(activeLocs.uKickFlare, audioMetrics.kickFlare);
    gl.uniform1f(activeLocs.uVacuumFreeze, audioMetrics.vacuumFreeze);
    gl.uniform1f(activeLocs.uDollyFov, audioMetrics.dollyFov);
    gl.uniform1f(activeLocs.uColorTemp, audioMetrics.colorTemp);
    gl.uniform1f(activeLocs.uAfterglow, audioMetrics.afterglow);
    gl.uniform1f(activeLocs.uCompMode, state.compMode ? 1.0 : 0.0);
    gl.uniform3f(activeLocs.uCompColor, compRgb[0], compRgb[1], compRgb[2]);
    gl.uniform3f(activeLocs.uModeW, state.modeWeights[0], state.modeWeights[1], state.modeWeights[2]);
    gl.uniform1f(activeLocs.uTempoNorm, audioMetrics.tempoNorm);
    gl.uniform1f(activeLocs.uGeoExpand, audioMetrics.geoExpand);
    gl.uniform1f(activeLocs.uQuietGlide, audioMetrics.quietGlide);
    gl.uniform1f(activeLocs.uBarAccent, audioMetrics.barAccent);
    gl.uniform4f(activeLocs.uTimbre, audioMetrics.timbrePiano, audioMetrics.timbreStrings, audioMetrics.timbreGuitar, audioMetrics.timbreDrums);
    gl.uniform4f(activeLocs.uGenreW, audioMetrics.genreWeights[0], audioMetrics.genreWeights[1], audioMetrics.genreWeights[2], audioMetrics.genreWeights[3]);
    gl.uniform1f(activeLocs.uHammer, audioMetrics.hammer);
    gl.uniform1f(activeLocs.uInstPitch, audioMetrics.instPitch);
    gl.uniform1f(activeLocs.uPitchVel, audioMetrics.pitchVel);
    gl.uniform1f(activeLocs.uOstinato, audioMetrics.ostinato);
    gl.uniform1f(activeLocs.uTrueColor, state.trueColor ? 1.0 : 0.0);
    if (activeLocs.uEvPos) gl.uniform4fv(activeLocs.uEvPos, audioMetrics.evPos);
    if (activeLocs.uEvMeta) gl.uniform4fv(activeLocs.uEvMeta, audioMetrics.evMeta);
    gl.uniform1f(activeLocs.uVisStrength, audioMetrics.visStrength);
    gl.uniform1f(activeLocs.uLowBass, audioMetrics.lowBass);
    gl.uniform1f(activeLocs.uCrest, audioMetrics.crest);
    gl.uniform1f(activeLocs.uRolloff, audioMetrics.rolloff);
  };

  // Pass 1: Back-layer 82% Galactic/Orbital Stardust (genuinely BEHIND the album cover)
  const qpDraw = (typeof getActiveQualityProfile === 'function') ? getActiveQualityProfile() : { maxPoints: MAX_POINTS, sharpLevel: 0.65 };
  const drawPointCount = Math.min(activePointCount, qpDraw.maxPoints);
  if (activeProg && activeLocs && drawPointCount > 0) {
    bindPointPass();
    gl.uniform1f(activeLocs.uPassMode, 1.0);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, drawPointCount);
  }

  // Pass 2: Crisp Album Specimen + Edge-Only Chromatic Phase-Shift Contours + Obsidian Mirror
  if (reliefProg && rLocs) {
    gl.useProgram(reliefProg);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    bindAttr(quadVbo, rLocs.aQuad, 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, reliefTex);
    gl.uniform1i(rLocs.uTex, 0);
    gl.uniform1f(rLocs.uTime, elapsedSec);
    gl.uniform1f(rLocs.uTransition, state.transition);
    gl.uniform1f(rLocs.uAspect, currentAspect);
    gl.uniform1f(rLocs.uTexAspect, state.texAspect);
    gl.uniform2f(rLocs.uRot, state.rotX, state.rotY);
    gl.uniform1f(rLocs.uZoom, dynZoom);
    gl.uniform1f(rLocs.uBass, audioMetrics.bass);
    gl.uniform1f(rLocs.uMid, audioMetrics.mid);
    gl.uniform1f(rLocs.uOnset, audioMetrics.onset);
    gl.uniform1f(rLocs.uLum, state.lum);
    gl.uniform1f(rLocs.uPreset, state.preset);
    gl.uniform3f(rLocs.uBgColor, state.bgColor[0], state.bgColor[1], state.bgColor[2]);
    gl.uniform1f(rLocs.uBgTol, state.bgTol);
    gl.uniform1f(rLocs.uCutBg, (state.bgCut && state.hasUniformBg) ? 1.0 : 0.0);
    gl.uniform1f(rLocs.uMotion, state.motionMode);
    gl.uniform1f(rLocs.uShock, audioMetrics.shock);
    gl.uniform1f(rLocs.uDyn, audioMetrics.relPeak);
    gl.uniform1f(rLocs.uClimax, audioMetrics.climax);
    gl.uniform3f(rLocs.uAuraColor, state.auraColor[0], state.auraColor[1], state.auraColor[2]);
    gl.uniform1f(rLocs.uPitch, audioMetrics.pitch);
    gl.uniform1f(rLocs.uVocal, audioMetrics.vocal);
    gl.uniform1f(rLocs.uSustain, audioMetrics.sustain);
    gl.uniform1f(rLocs.uDrumPan, audioMetrics.drumPan);
    gl.uniform1f(rLocs.uDrumHit, audioMetrics.drumHit);
    gl.uniform1f(rLocs.uStageLight, audioMetrics.stageLight);
    gl.uniform1f(rLocs.uTreble, audioMetrics.treble);
    gl.uniform1f(rLocs.uSilk, audioMetrics.silk);
    gl.uniform1f(rLocs.uAttackSlope, audioMetrics.attackSlope);
    gl.uniform1f(rLocs.uPluck, audioMetrics.pluck);
    gl.uniform1f(rLocs.uKick, audioMetrics.kickPulse);
    gl.uniform1f(rLocs.uSnare, audioMetrics.snarePulse);
    gl.uniform1f(rLocs.uBeatClock, audioMetrics.beatClock);
    gl.uniform1f(rLocs.uWavePhase, audioMetrics.wavePhase);
    gl.uniform1f(rLocs.uWaveAmp, audioMetrics.waveAmp);
    gl.uniform1f(rLocs.uOrbitPhase, audioMetrics.orbitPhase);
    gl.uniform1f(rLocs.uOrbitMode, audioMetrics.orbitMode);
    gl.uniform1f(rLocs.uHeatHaze, audioMetrics.heatHaze);
    gl.uniform1f(rLocs.uInhale, audioMetrics.inhale);
    gl.uniform1f(rLocs.uGravity, audioMetrics.gravity);
    gl.uniform1f(rLocs.uKickFlare, audioMetrics.kickFlare);
    gl.uniform1f(rLocs.uVacuumFreeze, audioMetrics.vacuumFreeze);
    gl.uniform1f(rLocs.uColorTemp, audioMetrics.colorTemp);
    gl.uniform1f(rLocs.uAfterglow, audioMetrics.afterglow);
    gl.uniform1f(rLocs.uCompMode, state.compMode ? 1.0 : 0.0);
    gl.uniform3f(rLocs.uCompColor, compRgb[0], compRgb[1], compRgb[2]);
    gl.uniform3f(rLocs.uModeW, state.modeWeights[0], state.modeWeights[1], state.modeWeights[2]);
    gl.uniform4f(rLocs.uGenreW, audioMetrics.genreWeights[0], audioMetrics.genreWeights[1], audioMetrics.genreWeights[2], audioMetrics.genreWeights[3]);
    gl.uniform1f(rLocs.uHammer, audioMetrics.hammer);
    gl.uniform1f(rLocs.uInstPitch, audioMetrics.instPitch);
    gl.uniform1f(rLocs.uPitchVel, audioMetrics.pitchVel);
    gl.uniform1f(rLocs.uOstinato, audioMetrics.ostinato);
    gl.uniform1f(rLocs.uTrueColor, state.trueColor ? 1.0 : 0.0);
    gl.uniform1f(rLocs.uSharpQuality, qpDraw.sharpLevel);
    gl.uniform1f(rLocs.uViewportH, canvas.height || window.innerHeight || 720);
    gl.uniform2f(rLocs.uTexSize, state.texW || 512, state.texH || 512);
    gl.uniform1f(rLocs.uLowBass, audioMetrics.lowBass);
    gl.uniform1f(rLocs.uZcr, audioMetrics.zcr);
    gl.uniform1f(rLocs.uRolloff, audioMetrics.rolloff);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // Pass 3: Foreground 18% Stardust Sweep (IN FRONT of album edges with central clearance window)
  if (activeProg && activeLocs && drawPointCount > 0) {
    bindPointPass();
    gl.uniform1f(activeLocs.uPassMode, 2.0);
    gl.blendFunc(gl.SRC_ALPHA, state.compMode ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.drawArrays(gl.POINTS, 0, drawPointCount);
  }
}

function startLoop() {
  if (!rafId && state.pageVisible) { lastFrameMs = 0; rafId = requestAnimationFrame(renderFrame); }
}
