'use strict';
// MERIDIAN MONOLITH — Modular Lightweight Celestial Motif Shaders (6 Independent Programs + Safe Fallback)
const POINT_VERT_HEADER = `
    precision highp float;

    attribute vec3 aPosFrom;
    attribute vec3 aPosTo;
    attribute vec4 aColFrom;
    attribute vec4 aColTo;
    attribute vec4 aMeta;
    attribute vec3 aNormal;

    uniform float uTime;
    uniform float uTransition;
    uniform float uDpr;
    uniform float uAspect;
    uniform vec2 uRot;
    uniform float uZoom;
    uniform float uBass;
    uniform float uOnset;
    uniform float uLum;
    uniform float uDen;
    uniform float uPreset;
    uniform float uDensityComp;
    uniform float uPitch;
    uniform float uVocal;
    uniform float uSustain;
    uniform float uDrumHit;
    uniform float uVocalPan;
    uniform float uTurbulence;
    uniform float uClimax;
    uniform float uExpand;
    uniform float uStageLight;
    uniform float uSilk;
    uniform float uReverbTail;
    uniform float uAttackSlope;
    uniform float uPluck;
    uniform float uSnare;
    uniform float uWavePhase;
    uniform float uWaveAmp;
    uniform float uOrbitPhase;
    uniform float uOrbitTilt;
    uniform float uInhale;
    uniform float uGravity;
    uniform float uKickFlare;
    uniform float uVacuumFreeze;
    uniform float uDollyFov;
    uniform float uColorTemp;
    uniform float uCompMode;
    uniform vec3 uCompColor;
    uniform float uPassMode;
    uniform vec3 uModeW;
    uniform float uTempoNorm;
    uniform float uGeoExpand;
    uniform float uQuietGlide;
    uniform float uBarAccent;
    uniform vec4 uTimbre;
    uniform float uHammer;
    uniform float uInstPitch;
    uniform float uPitchVel;
    uniform float uOstinato;
    uniform float uTrueColor;
    uniform vec4 uEvPos[6];
    uniform vec4 uEvMeta[6];
    uniform float uVisStrength;
    uniform float uLowBass;
    uniform float uCrest;
    uniform float uRolloff;
    uniform float uSongRange;
    uniform float uWaveUndulate;
    uniform float uWaveFreq;
    uniform float uUndulPhase;
    uniform float uAfterglow;
    uniform float uTonality;
    uniform float uWindX;
    uniform float uChromaFlux;
    uniform float uHarmonicTension;
    uniform float uPitchContour;
    uniform vec4 uChladniParams;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vLayer;
    varying float vSeed;
    varying float vGlint;
    varying float vChroma;
    varying float vSpark;
    varying float vFlow;
    varying float vFlowAng;
    varying float vBokeh;

    vec3 applyLuxuryMineral(vec3 srcRgb, float luma, vec3 p, float edge, float glint) {
      float bandA = sin(p.y * 5.8 + p.x * 3.8 + p.z * 2.8) * 0.5 + 0.5;
      if (uPreset < 0.5) {
        vec3 cAmber = vec3(0.92, 0.48, 0.08);
        vec3 cIvory = vec3(1.00, 0.95, 0.84);
        return mix(cAmber, cIvory, clamp(glint * 0.90 + edge * 0.25, 0.0, 1.0));
      } else if (uPreset < 1.5) {
        vec3 cTeal = vec3(0.10, 0.56, 0.54);
        vec3 cCobalt = vec3(0.16, 0.44, 0.88);
        vec3 cIce = vec3(0.94, 0.98, 1.00);
        vec3 c = mix(cTeal, cCobalt, bandA);
        return mix(c, cIce, clamp(glint * 0.92 + edge * 0.26, 0.0, 1.0));
      } else if (uPreset < 2.5) {
        vec3 cSilv = vec3(0.76, 0.75, 0.72);
        vec3 cPlat = vec3(0.99, 0.97, 0.93);
        return mix(cSilv, cPlat, clamp(glint * 0.92 + edge * 0.28, 0.0, 1.0));
      } else if (uPreset < 3.5) {
        // CHROMA VIVID: Pure, deeply saturated artwork hues
        float maxC = max(srcRgb.r, max(srcRgb.g, srcRgb.b));
        float minC = min(srcRgb.r, min(srcRgb.g, srcRgb.b));
        float sat = (maxC - minC) / max(maxC, 0.001);
        vec3 normHue = clamp(srcRgb / max(maxC, 0.001), 0.0, 1.0);
        vec3 chromaHue = mix(srcRgb * 1.18, pow(normHue, vec3(0.86)) * (1.16 + uClimax * 0.22 + uTurbulence * 0.18), smoothstep(0.03, 0.24, sat));
        vec3 glowCol = mix(srcRgb * 1.28, chromaHue, 0.84);
        return mix(glowCol, vec3(1.0), clamp(glint * 0.16, 0.0, 0.22));
      } else if (uPreset < 4.5) {
        // CHROMA SILK: Delicate translucent original hues with soft pearlescent luminance
        vec3 softCol = srcRgb / (vec3(1.0) + srcRgb * 0.35) * 1.16;
        return mix(softCol, vec3(0.98, 0.94, 0.89), clamp(glint * 0.14 + uSilk * 0.08, 0.0, 0.24));
      } else {
        // CHROMA VELVET: Warm low-blue-light eye-friendly original hues
        float srcL = dot(srcRgb, vec3(0.299, 0.587, 0.114));
        vec3 muted = mix(vec3(srcL), srcRgb, 0.72) * vec3(1.04, 0.95, 0.82);
        return clamp(muted * 0.82 + vec3(0.92, 0.84, 0.74) * clamp(glint * 0.08, 0.0, 0.12), 0.0, 0.78);
      }
    }


    `;
const POINT_VERT_PRE_FORM0 = `    void main() {
      float edge = aMeta.x;
      float layer = aMeta.y;
      float baseSize = aMeta.z;
      float seed = aMeta.w;

      if (seed > uDen) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        vAlpha = 0.0;
        return;
      }

      vec3 pos;
      vec4 colData;
      float transAlpha = 1.0;

      if (uTransition < 0.999) {
        if (uTransition < 0.292) {
          float t = uTransition / 0.292;
          float eIn = t * t * t;
          vec3 drift = normalize(aNormal + vec3(seed - 0.5, 0.35, 0.2)) * (0.28 + seed * 0.42);
          pos = aPosFrom + drift * eIn;
          colData = aColFrom;
          transAlpha = 1.0 - eIn * 0.92;
        } else if (uTransition < 0.375) {
          vec3 drift = normalize(aNormal + vec3(seed - 0.5, 0.35, 0.2)) * (0.28 + seed * 0.42);
          pos = mix(aPosFrom + drift, aPosTo - drift * 0.85, (uTransition - 0.292) / 0.083);
          colData = aColTo;
          transAlpha = 0.08;
        } else {
          float diag = dot(aPosTo.xy, vec2(0.58, 0.81)) * 0.14 + 0.14;
          float edgeLead = (1.0 - edge) * 0.16;
          float localT = clamp((uTransition - 0.375 - diag - edgeLead) / 0.36, 0.0, 1.0);
          float eOut = 1.0 - pow(1.0 - localT, 3.0);
          vec3 startOffset = normalize(aNormal + vec3(seed - 0.5, -0.25, 0.45)) * (0.36 + seed * 0.38);
          pos = aPosTo + startOffset * (1.0 - eOut);
          colData = aColTo;
          transAlpha = 0.08 + 0.92 * eOut;
        }
      } else {
        pos = aPosTo;
        colData = aColTo;
      }

      // Phase 3.31: 100% Pure Spatial Galactic & Orbital Stardust (ZERO noisy shifted jacket-copy dots on artwork!)
      float isSpatial = 1.0;
      float flowAlphaMul = 1.0;
      float layerSparkAdd = 0.0;
      vec3 evTintAcc = vec3(0.0);
      float evTintW = 0.0;
      float vocalBreath = uVocal * uSustain;
      vFlow = isSpatial;
      vFlowAng = 0.0;
      vBokeh = 0.0;

      if (isSpatial > 0.5) {
        // Phase 3.25: 4-Layer Authentic Spiral Galaxy (PULSE) | Astrolabe Double-Ring Halo (ORBIT) | Serene STILL
        // Ultra-dense 56% stardust, critically-damped zero-twitch macro radius, 4-timbre viscosity & unlocked acoustic uniforms
        float sA = fract(sin(seed * 127.1 + aPosTo.x * 311.7 + aPosTo.y * 74.7) * 43758.5453);
        float sB = fract(sin(seed * 269.5 + aPosTo.y * 183.3 + aPosTo.z * 246.1) * 28461.9137);
        float sC = fract(sin(seed * 419.2 + aPosTo.z * 271.9 + aPosTo.x * 113.5) * 35129.4719);
        float h1 = fract(sin(sA * 91.7 + sB * 47.3 + seed * 13.7) * 19437.3173);
        float h2 = fract(sin(sB * 113.1 + sC * 61.9 + sA * 29.3) * 27183.6219);
        float h3 = fract(sin(sC * 137.9 + sA * 83.1 + sB * 41.7) * 31749.1847);
        float h4 = fract(sin(h1 * 173.3 + h2 * 97.1 + sC * 53.9) * 23917.4513);
        float h5 = fract(sin(h2 * 211.7 + h3 * 127.3 + sA * 67.1) * 29347.8291);
        float h6 = fract(sin(h3 * 251.9 + h1 * 149.7 + sB * 79.3) * 37193.5127);

        // Phase 3.31: 82% Back-Layer 3D Sculpture (drawn BEHIND album) | 18% Foreground Sweep (drawn IN FRONT with center clearance)
        float isFore = 1.0 - step(0.18, h4);
        float isBrightStar = step(0.92, h6);

        // Two-pass culling when COMP mode separates Foreground normal-alpha particles over bright covers
        if ((uPassMode > 0.5 && uPassMode < 1.5 && isFore > 0.5) || (uPassMode > 1.5 && isFore < 0.5)) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          vAlpha = 0.0;
          return;
        }

        // Calm slow clock + 4-timbre axes (x=Piano, y=Strings, z=Guitar, w=Drums)
        float slowT = uTime * 0.22;
        float breathe = 0.5 + 0.5 * sin(uTime * 0.68 + h2 * 6.2831853);
        float tPiano = uTimbre.x;
        float tStrings = uTimbre.y;
        float tGuitar = uTimbre.z;
        float tDrums = uTimbre.w;
        // Fast reflex energy for LUMINOSITY only (zero-latency visual reflex preserved!)
        float reflexEnergy = clamp(uStageLight * 0.55 + uClimax * 0.55 + uKickFlare * 0.45 + uExpand * 0.30, 0.0, 1.0) * (1.0 - uVacuumFreeze * 0.68);
        // Critically-damped macro energy for GEOMETRY RADIUS (zero contraction twitch!)
        float macroOpen = clamp(uGeoExpand, 0.0, 1.0);

`;
const POINT_VERT_POST_FORM0 = `        // -----------------------------------------------------------------
        // FORM 2: STILL — Serene Organic Elliptical Stardust Halo (Zero Square Frame!)
        // -----------------------------------------------------------------
        float stillAng = h1 * 6.2831853 + slowT * 0.055;
        float stillR = 0.56 + pow(h2, 0.85) * 0.44 + macroOpen * 0.04;
        vec3 stillPos = vec3(
          cos(stillAng) * stillR * 1.06 + sin(slowT * 0.32 + h3 * 6.283) * 0.018,
          sin(stillAng) * stillR * 0.86 + 0.08 + cos(slowT * 0.28 + h2 * 6.283) * 0.016,
          (h6 - 0.5) * 0.22 + (isFore > 0.5 ? 0.14 : -0.08)
        );

        // Preserve true celestial geometry during quiet passages (zero square deformation!)
        pos = pulsePos * uModeW.x + orbitPos * uModeW.y + stillPos * uModeW.z;
        float quietDim = 1.0 - uQuietGlide * 0.22;

        // Phase 3.37: Zero-Warp In-Place Photonic Bloom Clusters (7% invisible-until-triggered + 93% pure unperturbed cosmos)
        float isEvStar = step(0.93, h4);
        float evSlotId = floor(fract(h5 * 13.73) * 6.0);
        float evClusterBoost = 0.0;
        float evSparkBoost = 0.0;
        float evSelfAlpha = 0.0;
        if (uVisStrength > 0.02) {
          float clPhi = acos(clamp(h2 * 2.0 - 1.0, -1.0, 1.0));
          float clTheta = h1 * 6.2831853 + uTime * 0.35;
          float clRadFrac = pow(h3, 1.65); // Dense luminous core blooming gently outward
          vec3 clUnit = vec3(sin(clPhi) * cos(clTheta), cos(clPhi), sin(clPhi) * sin(clTheta) * 0.55);
          for (int ei = 0; ei < 6; ei++) {
            vec4 eM = uEvMeta[ei];
            float eInt = eM.x * uVisStrength;
            if (eInt > 0.008) {
              vec4 eP = uEvPos[ei];
              float eType = eM.z;
              vec3 eCol = (eType < 0.5) ? vec3(1.16, 0.94, 0.70)
                : (eType < 1.5) ? vec3(1.12, 1.11, 1.08)
                : (eType < 2.5) ? vec3(0.92, 1.06, 1.20)
                : (eType < 3.5) ? mix(vec3(1.10, 0.92, 0.76), vec3(0.86, 1.00, 1.20), eM.w)
                : vec3(1.04, 1.01, 1.12);
              if (isEvStar > 0.5) {
                if (abs(evSlotId - float(ei)) < 0.5) {
                  // Spawns IN PLACE with zero cross-screen teleportation, gently blooming outward as it fades
                  float spread = eP.w * (0.55 + eM.y * 0.65) * (eType > 1.5 && eType < 2.5 ? 0.74 : 1.0);
                  pos = eP.xyz + clUnit * (clRadFrac * spread);
                  float coreHotC = exp(-clRadFrac * 2.5);
                  evSelfAlpha = clamp(eInt * (0.58 + coreHotC * 0.95), 0.0, 1.35);
                  evSparkBoost += eInt * (0.30 + coreHotC * 0.65);
                  evTintAcc += eCol * eInt;
                  evTintW += eInt;
                }
              } else {
                // 93% celestial stars NEVER warp — only soft, zero-displacement local luminance resonance
                float dLen = length(pos - eP.xyz);
                float radZone = eP.w * 1.45;
                if (dLen < radZone) {
                  float locW = 1.0 - dLen / radZone;
                  locW *= locW;
                  evClusterBoost += locW * eInt * 0.36;
                  evSparkBoost += locW * eInt * 0.22;
                  evTintAcc += eCol * (locW * eInt * 0.42);
                  evTintW += locW * eInt * 0.42;
                }
              }
            }
          }
        }
        if (isEvStar > 0.5 && evSelfAlpha <= 0.008) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          vAlpha = 0.0;
          return;
        }

        // Soft Depth-of-Field Bokeh (gentle out-of-focus depth only)
        float dofDist = abs(pos.z - 0.05);
        vBokeh = clamp(smoothstep(0.28, 0.86, dofDist) * 0.58, 0.0, 0.72);

        // Clean obsidian mirror floor + reverb-aware outer margin fade (preserves restful pure-black margins)
        float mirrorClean = smoothstep(-0.78, -0.40, pos.y);
        float distC = length(pos.xy - vec2(0.0, 0.08));
        float marginRad = 0.88 + uReverbTail * 0.14;
        float compactMargin = exp(-pow(max(0.0, distC - marginRad) * 1.35, 2.0));

        // Mode-specific visibility (fast reflex on light/glints, zero flicker!):
        // - STILL keeps ~18% of 56% (~10% total) so contour stays whisper-quiet
        float stillKeep = step(0.88, h5);
        float stillVis = stillKeep * (0.28 + 0.22 * breathe + reflexEnergy * 0.22);

        // Phase 3.32: Instant Pitch-Height Focus + Hammer Strike Impulse + PitchVel Arpeggio Sweep + Ostinato Tension
        float starHeight = clamp((pos.y + 0.62) / 1.42, 0.0, 1.0);
        float pitchFocus = exp(-pow((starHeight - uInstPitch) * 3.4, 2.0));
        float radialPitchFocus = exp(-pow((rNorm - uInstPitch) * 3.0, 2.0));
        float instantNoteHit = uHammer * (0.55 * pitchFocus + 0.45 * radialPitchFocus);
        float arpSweep = (0.5 + 0.5 * sin(rNorm * 9.0 - uTime * 5.2 * (uPitchVel >= 0.0 ? 1.0 : -1.0))) * abs(uPitchVel) * 0.42;

        // - PULSE 6-motif celestial luminance + Instant Note Focus + Arpeggio Sweep
        float armSpine = exp(-pow(gArm * (1.52 + uClimax * 0.45 + uOstinato * 0.42), 2.0));
        float armFlowEnv = pulseWaveEnv * (0.24 + 0.76 * armSpine) * (1.0 - isCoreBulge * 0.65);
        float starHighlight = isBrightStar * (0.28 + uSnare * 0.36 + tPiano * 0.24 + instantNoteHit * 0.74);
        float barKickBoost = uKickFlare * (0.36 + 0.34 * uBarAccent);
        float pulseGalGlow = cosmosMotifGlow + (instantNoteHit * 0.82 + arpSweep) * (0.38 + 0.62 * armSpine) + barKickBoost * armSpine + starHighlight;
        float pulseVis = (0.38 + reflexEnergy * 0.58 + uReverbTail * 0.12) * pulseGalGlow;

        // - ORBIT per-motif celestial orbit luminance + sweeping beat glow
        float orbitSpine = exp(-pow(gArm * (1.65 + uBarAccent * 0.30), 2.0));
        float orbitGlowTotal = orbitMotifGlow + (instantNoteHit * 0.68 + arpSweep * 0.50) * (0.40 + 0.60 * orbitSpine) + uClimax * 0.24 + (uPluck * 0.20 + instantNoteHit * 0.42) * isBrightStar;
        float orbitVis = (0.40 + reflexEnergy * 0.54 + uReverbTail * 0.12) * orbitGlowTotal;

        float modeVis = (pulseVis * uModeW.x + orbitVis * uModeW.y + stillVis * uModeW.z) * quietDim;
        // Option B: Central album clearance window on foreground pass (faces & center stay readable; edges & outer void shine 100%)
        float centerClear = mix(0.20, 1.0, smoothstep(0.22, 0.68, distC));
        float foreTrans = mix(1.0, mix(0.66 + uClimax * 0.14, 0.92, uCompMode) * centerClear, isFore);
        // Option B: 3D Front/Back depth occlusion gradient (particles wrapping behind the album soften cleanly)
        float depthOcc = mix(0.72, 1.14, smoothstep(-0.45, 0.42, pos.z));
        // Option C: Soft stardust blend wrapping the core bulge smoothly into the album silhouette
        float coreJoin = 1.0 + isCoreBulge * exp(-rNorm * 2.4) * 0.34 * uModeW.x;
        layerSparkAdd = (armFlowEnv * 0.55 + instantNoteHit * 0.62 * armSpine + uKickFlare * 0.24 * armSpine + (uPluck * 0.34 * isClusterKnot + uSnare * 0.32 * isBrightStar)) * uModeW.x * (1.0 - vBokeh * 0.7)
          + (pulseWaveEnv * 0.36 * orbitSpine + instantNoteHit * 0.54 * orbitSpine + uSnare * 0.28 * isBrightStar) * uModeW.y * (1.0 - vBokeh * 0.7)
          + evSparkBoost * (1.0 - vBokeh * 0.5);
        float evModeVis = (isEvStar > 0.5) ? evSelfAlpha : (modeVis + evClusterBoost * 0.78);
        float rawFlowA = mirrorClean * compactMargin * evModeVis * foreTrans * depthOcc * coreJoin * (0.80 + 0.20 * breathe) * (1.0 - vBokeh * 0.20);
        // Option E: Prune faint sub-threshold haze dust while lifting crisp starlight presence
        flowAlphaMul = clamp(smoothstep(0.05, 0.18, rawFlowA) * rawFlowA * 1.18, 0.0, 1.42);
      } else {
        if (uPassMode > 1.5) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          vAlpha = 0.0;
          return;
        }
        // ANCHORED SPECIMEN CORE (64%): KINETIC punch vs MONOLITH grounded
        float phase = uTime * (0.38 + seed * 0.28) + seed * 6.28318;
        float idleScale = (0.48 * uModeW.x + 0.26 * uModeW.y);
        float idleAmp = (layer > 2.5 ? 0.010 : 0.0018) * idleScale;
        pos.x += sin(phase) * idleAmp;
        pos.y += cos(phase * 0.83) * idleAmp + vocalBreath * 0.016;
        pos.z += sin(phase * 0.67 + pos.x * 2.0) * idleAmp;

        // Mode-specific core relief: PULSE punch | ORBIT subtle depth | STILL 100% motionless frame
        float activeCore = 1.0 - uModeW.z;
        float deepRelief = (uStageLight * 0.045 + uBass * 0.038 + uClimax * 0.055 + uKickFlare * 0.045 * uModeW.x) * activeCore;
        pos.z += deepRelief * (0.65 + edge * 0.85);
        pos.xy *= 1.0 + (uClimax * 0.014 + uKickFlare * 0.022 * uModeW.x) * activeCore;

        float focusTighten = max(0.0, 1.0 - uVocal * 0.78);
        pos.xy += aNormal.xy * (1.0 - edge) * 0.0045 * focusTighten;
      }

      float pShock = uTurbulence * uDrumHit * 0.35;

      // Phase 3.42 + 3.44: Live Inhale + Rolloff + Song-Range Expanse + 3D Acoustic Wave Undulation
      if (isSpatial > 0.5) {
        float activeLive = 1.0 - uModeW.z;
        float rollOpen = mix(1.0, 0.90 + uRolloff * 0.22, activeLive);
        float inhalePull = 1.0 - uInhale * 0.085 * activeLive;
        float kickRelease = 1.0 + uKickFlare * (0.048 + 0.042 * uBarAccent) * uModeW.x;
        float songScale = mix(1.0, 0.84 + uSongRange * 0.32, activeLive);
        float tensionPull = 1.0 - uHarmonicTension * 0.065 * activeLive;
        pos.xy *= rollOpen * inhalePull * kickRelease * songScale * tensionPull;
        float rWave = length(pos.xy);
        float wK = mix(2.6, 5.8, uWaveFreq);
        float wTravel = sin(rWave * wK - uUndulPhase) * uModeW.x;
        float wStand  = sin(pos.x * (wK * 0.62) + uUndulPhase * 0.42) * cos(pos.y * (wK * 0.52) - uUndulPhase * 0.34) * uModeW.y;
        float wAmp = uWaveUndulate * activeLive * smoothstep(0.08, 0.55, rWave);
        pos.x += uWindX * (0.042 + abs(pos.z) * 0.032) * activeLive;
        pos.y += (sin(uTime * 1.4 + pos.x * 2.2) * uLowBass * 0.022 + (wTravel * 0.036 + wStand * 0.024) * wAmp + uPitchContour * 0.055) * activeLive;
        pos.z += (uKickFlare * (0.085 + 0.065 * uBarAccent) * uModeW.x - uInhale * 0.065 + (wTravel * 0.072 + wStand * 0.042) * wAmp) * activeLive;
        // Phase 3.48: Telephoto depth-of-field contrast between foreground/deep-space dust
        float dofBoost = mix(1.0, 1.24, smoothstep(0.18, 0.75, abs(pos.z)));
        vBokeh *= (1.0 - uCrest * 0.28) * mix(1.16, 0.86, uTonality) * dofBoost;
      }
      // Sculptural 3D depth expands dramatically during turbulent climaxes
      pos.z *= (1.36 + uTurbulence * 0.42 + uClimax * 0.28);

      // Phase 3.14: Multi-layer volumetric parallax (prevents stiff flat-cardboard rotation)
      float rotScale = isSpatial > 0.5 ? 1.12 : 0.58;
      vec2 effRot = uRot * rotScale;
      float cx = cos(effRot.x), sx = sin(effRot.x);
      float cy = cos(effRot.y), sy = sin(effRot.y);
      vec3 pY = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
      vec3 pRot = vec3(pY.x, pY.y * cx - pY.z * sx, pY.y * sx + pY.z * cx);
      pRot.x -= uRot.y * (0.09 + pos.z * 0.24);
      pRot.y += uRot.x * (0.05 + pos.z * 0.14);

      vec3 nY = vec3(aNormal.x * cy + aNormal.z * sy, aNormal.y, -aNormal.x * sy + aNormal.z * cy);
      vec3 nRot = normalize(vec3(nY.x, nY.y * cx - nY.z * sx, nY.y * sx + nY.z * cx));

      float dollyShift = (isSpatial > 0.5) ? (-uDollyFov * 0.38) : 0.0;
      float camDist = max(0.85, 2.35 / max(0.45, uZoom) + dollyShift);
      float invZ = (1.65 + (isSpatial > 0.5 ? uDollyFov * 0.22 : 0.0)) / max(0.45, camDist - pRot.z);

      vec2 proj = pRot.xy * invZ;
      // Phase 3.38: Gently widen spatial starfield horizontally on wide/tablet landscape displays
      if (isSpatial > 0.5 && uAspect > 1.15) {
        float landSpread = mix(1.0, min(1.42, 0.78 + uAspect * 0.34), smoothstep(1.15, 1.55, uAspect));
        proj.x *= landSpread;
      }
      if (uAspect > 1.0) proj.x /= uAspect;
      else proj.y *= uAspect;
      gl_Position = vec4(proj, clamp(-pRot.z * 0.25, -0.95, 0.95), 1.0);

      vec3 lightDir = normalize(vec3(0.42, 0.52, 0.74));
      float spec = pow(max(dot(nRot, lightDir), 0.0), 28.0);
      float onsetWave = uOnset * smoothstep(0.20, 0.88, edge) * (0.45 + 0.55 * sin(pos.x * 6.0 + pos.y * 6.0 - uTime * 9.0));
      float glint = clamp(spec * 1.45 + onsetWave * (layer > 1.5 ? 1.45 : 0.45), 0.0, 1.0);
      vGlint = glint;

      float isChroma = (uPreset >= 2.5 && uPreset < 3.5) ? 1.0 : 0.0;
      float isSoftPalette = uPreset >= 3.5 ? 1.0 : 0.0;
      float isVelvet = uPreset >= 4.5 ? 1.0 : 0.0;
      vChroma = isChroma;
      float isFlash = (layer > 1.5 && layer < 2.5) ? 1.0 : 0.0;

      // Diamond sparks along bright facets + independent Lower-Drum & Upper-Sky spatial sparks
      float sparkSel = step(0.918, fract(seed * 37.17 + edge * 2.31)) * (1.0 - isSpatial);
      float sparkPulse = pow(0.5 + 0.5 * sin(uTime * (3.1 + seed * 4.4) + seed * 41.0), 2.4);
      float spark = sparkSel * smoothstep(0.12, 0.68, edge + colData.a * 0.60) * (0.30 + sparkPulse * 0.60 + uOnset * 0.75 + uBass * 0.28)
        + layerSparkAdd;
      vSpark = clamp(spark, 0.0, 1.5);

      float chromaSizeBoost = mix(1.0, 1.08 + isFlash * 0.14 + edge * 0.08, isChroma);
      float sparkSizeBoost = 1.0 + vSpark * (0.48 + isChroma * 0.22);
      // Ultra-fine sand-grain sizing for spatial wind strata: sharpens density & keeps 240K at 60fps
      float depthSizeMul = mix(0.88, 1.16, smoothstep(-0.45, 0.42, pos.z));
      float spatialSizeScale = isSpatial > 0.5 ? ((0.70 + 0.30 * fract(seed * 73.1) + step(0.90, fract(seed * 91.73)) * 0.42) * depthSizeMul + vBokeh * 1.35) : 0.90;
      float ptSize = baseSize * spatialSizeScale * (0.86 + 0.16 * invZ) * (1.0 + isFlash * (uBass * 0.22 + glint * 0.36 + vocalBreath * 0.16)) * chromaSizeBoost * sparkSizeBoost;
      float maxPt = isSpatial > 0.5
        ? mix(mix(2.65, 3.75, step(0.30, vSpark)), 6.2, vBokeh)
        : mix(1.65 + isChroma * 0.25, 3.2 + isChroma * 0.45, max(isFlash, step(0.25, vSpark)));
      float rawPt = ptSize * uDpr;
      gl_PointSize = clamp(rawPt, 1.0, maxPt);
      // Phase 3.38: Area-preserving sub-pixel luminance attenuation for ultra-fine distant stars on large screens
      float subPxAtten = (rawPt < 1.0) ? clamp(rawPt * rawPt, 0.22, 1.0) : 1.0;

      vec3 baseMineral = applyLuxuryMineral(colData.rgb, colData.a, pos, edge, glint);
      if (isSpatial > 0.5) {
        // Option A: Subtle astronomical color-temperature gradient (warm golden core bulge -> crisp cool blue-silver outer arms)
        float radFromCore = clamp((length(pos.xy - vec2(0.0, 0.08)) - 0.24) / 0.72, 0.0, 1.0);
        vec3 galSpecTint = mix(vec3(1.14, 1.01, 0.84), vec3(0.86, 0.96, 1.15), radFromCore);
        vec3 tempTint = mix(vec3(1.10, 0.94, 0.84), vec3(0.88, 0.98, 1.14), clamp(uColorTemp * 0.5 + 0.5, 0.0, 1.0));
        vec3 astroTint = mix(tempTint, tempTint * galSpecTint, 0.68 * (uModeW.x + uModeW.y * 0.55));
        vec3 compTint = mix(uCompColor * (0.78 + colData.a * 0.42), vec3(1.0), vSpark * 0.28);
        vec3 styledStar = mix(baseMineral, compTint, uCompMode * 0.90) * astroTint;
        vec3 trueStar = mix(colData.rgb * 0.85 + vec3(0.12), vec3(0.92, 0.94, 0.98), 0.32) * 0.86;
        vec3 baseSpatialCol = mix(styledStar, trueStar, uTrueColor);
        if (evTintW > 0.01) {
          vec3 normEvCol = evTintAcc / max(0.01, evTintW);
          float tintMix = clamp(evTintW * (0.48 - uTrueColor * 0.16), 0.0, 0.68);
          baseSpatialCol = mix(baseSpatialCol, baseSpatialCol * normEvCol * 1.15 + normEvCol * 0.16, tintMix);
        }
        vColor = baseSpatialCol;
      } else {
        vColor = baseMineral;
      }
      float baseAlpha = (layer > 2.5) ? 0.11 : (layer < 0.5 ? (0.045 + colData.a * 0.11) : (0.10 + colData.a * 0.18 + edge * 0.20));
      float chromaAlphaBoost = mix(1.0, 1.24 + edge * 0.42 + isFlash * 0.34 + glint * 0.32, isChroma);
      float sparkAlphaAdd = vSpark * (0.46 + isChroma * 0.24);
      float pitchLumBias = clamp(1.0 + (uPitch - 0.48) * pos.y * 0.62, 0.72, 1.32);
      float vocalSoftBloom = 1.0 + vocalBreath * 0.24;
      float softAlphaScale = isVelvet > 0.5 ? 0.58 : (isSoftPalette > 0.5 ? 0.78 : 1.0);
      float flowBoost = (isSpatial > 0.5 ? (1.38 + uSustain * 0.30) : vocalSoftBloom) * pitchLumBias * softAlphaScale;
      float alphaCap = isVelvet > 0.5 ? 0.68 : (isSoftPalette > 0.5 ? 0.82 : mix(0.88, 0.98, max(isChroma, step(0.25, vSpark))));
      vAlpha = clamp((baseAlpha * chromaAlphaBoost + sparkAlphaAdd * softAlphaScale) * flowBoost * flowAlphaMul * uDensityComp * transAlpha * subPxAtten * (0.30 + uLum * 0.95) * (1.0 + uBass * 0.18 + uAfterglow * 0.14 + uChromaFlux * 0.16 + glint * 0.80 + pShock * 0.55), 0.0, alphaCap);
      vLayer = layer;
      vSeed = seed;
    }
  `;
const COSMOS_MOTIF_GLSL = [
  `        // MOTIF 0: SPIRAL — PULSE: 4-Layer Grand-Design Spiral | ORBIT: Tilted Binary Disk + Companion Satellite Ring
        float isCoreBulge = 1.0 - step(0.16, h5);
        float isSpurArm = step(0.72, h5) * (1.0 - step(0.90, h5));
        float isClusterKnot = step(0.90, h5);
        float rNorm = mix(pow(h1, 0.74), pow(h1, 1.45) * 0.36, isCoreBulge);
        float knotIdx = floor(h1 * 11.0);
        float knotR = 0.14 + fract(knotIdx * 0.6180339 + 0.19) * 0.80;
        rNorm = mix(rNorm, knotR, isClusterKnot);
        float armPair = floor(fract(h5 * 7.31) * 2.0);
        float armBaseAng = armPair * 3.14159265 + isSpurArm * 1.88;
        float galR = mix(0.28, 0.18, isCoreBulge) + rNorm * (0.86 + macroOpen * 0.14 + uReverbTail * 0.06);
        float spiralTwist = (2.60 + uTempoNorm * 0.42 + tStrings * 0.16) * log(1.0 + rNorm * 3.5);
        float gArm = (h2 + h3 - 1.0);
        float armWidth = mix(0.23 + rNorm * 0.34, 0.15 + rNorm * 0.22, isSpurArm) * (1.0 - uClimax * 0.09);
        armWidth = mix(armWidth, 0.65, isCoreBulge);
        armWidth = mix(armWidth, 0.10, isClusterKnot);
        float keplerDiff = 1.0 + (1.0 - rNorm) * (0.30 + uTempoNorm * 0.22);
        float stringWaveY = sin(rNorm * 5.2 - slowT * 1.25 + armBaseAng) * (0.048 * tStrings);
        float galAng = armBaseAng + spiralTwist + gArm * armWidth + uOrbitPhase * (0.44 * keplerDiff) + slowT * 0.13;
        float baseThick = mix(0.12 * (1.0 - rNorm * 0.56) + 0.032, 0.17, isCoreBulge);
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((galR - (0.30 + uWavePhase * 0.92)) / mix(0.21, 0.15, clamp(tPiano + uAttackSlope * 0.5, 0.0, 1.0)), 2.0)) * uWaveAmp : 0.0;
        float diskThick = (h6 - 0.5) * baseThick * (1.0 + uGravity * 0.38) + stringWaveY + pulseWaveEnv * (0.075 + tDrums * 0.045);
        float kRad = pow((h2 + h3) * 0.5, 1.65) * 0.088 * isClusterKnot;
        float kTheta = fract(h4 * 3.71 + h6 * 1.13) * 6.2831853;
        float kPhi = acos(clamp(h6 * 2.0 - 1.0, -1.0, 1.0));
        vec3 knotScatter = vec3(sin(kPhi) * cos(kTheta), cos(kPhi) * 0.68, sin(kPhi) * sin(kTheta)) * kRad;
        vec3 galLocal = vec3(cos(galAng) * galR, diskThick - uGravity * 0.024, sin(galAng) * galR) + knotScatter;
        float galTiltX = 0.98 + (uPitch - 0.48) * 0.16 + sin(slowT * 0.8) * (0.07 * tStrings);
        float galTiltZ = -0.26 + uOrbitTilt * 0.18 + uVocalPan * 0.11;
        float cgX = cos(galTiltX), sgX = sin(galTiltX), cgZ = cos(galTiltZ), sgZ = sin(galTiltZ);
        vec3 gX = vec3(galLocal.x, galLocal.y * cgX - galLocal.z * sgX, galLocal.y * sgX + galLocal.z * cgX);
        vec3 pulsePos = vec3(gX.x * cgZ - gX.y * sgZ, gX.x * sgZ + gX.y * cgZ + 0.08, gX.z);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.14;
        float spineTight = 1.48 + uClimax * 0.58 + uBarAccent * 0.26 + uOstinato * 0.52;
        float mSpine = exp(-pow(gArm * spineTight, 2.0));
        float layerW = isCoreBulge * 0.92 + (1.0 - isCoreBulge - isSpurArm - isClusterKnot) * 1.0 + isSpurArm * (0.64 + uSnare * 0.34 + uOstinato * 0.22) + isClusterKnot * (1.12 + uPluck * 0.45 + tGuitar * 0.32 + uHammer * 0.38);
        float cosmosMotifGlow = (0.32 + mSpine * (0.60 + uClimax * 0.40 + uOstinato * 0.28) + pulseWaveEnv * mSpine * (0.85 + tPiano * 0.30)) * layerW;

        // ORBIT 0: Sweeping Tilted Spiral Disk + Outer Companion Satellite Ring
        float isSat = step(0.68, h5);
        float oAng = h1 * 6.2831853 + mix(uOrbitPhase * 0.38 + slowT * 0.14, uOrbitPhase * 0.20 + slowT * 0.09, isSat) + gArm * 0.22;
        float oR = mix(0.66 + rNorm * 0.26, 0.96 + gArm * 0.12, isSat) + macroOpen * 0.12;
        float oY = (h6 - 0.5) * mix(0.08, 0.11, isSat) + sin(oAng * 2.0 - slowT * 0.6) * 0.032;
        vec3 oLoc = vec3(cos(oAng) * oR, oY, sin(oAng) * oR * 0.90);
        float oTX = 0.56 + (uPitch - 0.48) * 0.16;
        float oTZ = 0.34 + uOrbitTilt * 0.20 + uVocalPan * 0.10;
        float coX = cos(oTX), soX = sin(oTX), coZ = cos(oTZ), soZ = sin(oTZ);
        vec3 oZ = vec3(oLoc.x * coZ - oLoc.y * soZ, oLoc.x * soZ + oLoc.y * coZ, oLoc.z);
        vec3 orbitPos = vec3(oZ.x, oZ.y * coX - oZ.z * soX + 0.08, oZ.y * soX + oZ.z * coX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.16;
        float orbitMotifGlow = mix(0.62, 0.50 + uSnare * 0.28, isSat) + exp(-pow(gArm * 1.65, 2.0)) * (0.48 + uOstinato * 0.26);`,
  `        // MOTIF 1: BARRED — PULSE: Architectural Barred Spiral | ORBIT: Elliptical Lagrange-Point (L4/L5) Halo
        float isCoreBulge = 1.0 - step(0.32, h5);
        float isClusterKnot = step(0.90, h5);
        float rNorm = pow(h1, 0.78);
        float gArm = (h2 + h3 - 1.0);
        float side = step(0.5, fract(h5 * 11.37)) * 2.0 - 1.0;
        float barHalfLen = 0.50 + macroOpen * 0.08;
        float spinAng = uOrbitPhase * 0.46 + slowT * 0.12;
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        vec3 localP;
        float mSpine;
        if (isCoreBulge > 0.5) {
          float bx = (h1 * 2.0 - 1.0) * barHalfLen;
          float barW = mix(0.13, 0.08, uOstinato * 0.6 + uClimax * 0.3) * (1.0 - abs(bx) / (barHalfLen * 1.45));
          float bz = gArm * barW + sin(bx * 5.0 + slowT) * 0.014;
          float by = (h6 - 0.5) * 0.11 * (1.0 + uGravity * 0.25);
          float cs = cos(spinAng), sn = sin(spinAng);
          localP = vec3(bx * cs - bz * sn, by, bx * sn + bz * cs);
          mSpine = exp(-pow(gArm * (2.0 + uOstinato * 0.8), 2.0)) * 1.12;
        } else {
          float tArm = pow(h1, 0.80);
          float rArm = barHalfLen + tArm * (0.64 + macroOpen * 0.14);
          float angBase = (side > 0.0 ? 0.0 : 3.14159265) + spinAng;
          float twist = (2.35 + uOstinato * 0.45) * log(1.0 + tArm * 3.2);
          float armAng = angBase + twist + gArm * (0.18 + tArm * 0.28);
          float ay = (h6 - 0.5) * (0.085 * (1.0 - tArm * 0.5) + 0.028) + sin(tArm * 5.0 - slowT) * 0.03 * tStrings;
          localP = vec3(cos(armAng) * rArm, ay, sin(armAng) * rArm);
          mSpine = exp(-pow(gArm * (1.65 + uOstinato * 0.52), 2.0));
        }
        float tiltX = 0.92 + (uPitch - 0.48) * 0.14;
        float tiltZ = -0.22 + uOrbitTilt * 0.16 + uVocalPan * 0.10;
        float cxM = cos(tiltX), sxM = sin(tiltX), czM = cos(tiltZ), szM = sin(tiltZ);
        vec3 rx = vec3(localP.x, localP.y * cxM - localP.z * sxM, localP.y * sxM + localP.z * cxM);
        vec3 pulsePos = vec3(rx.x * czM - rx.y * szM, rx.x * szM + rx.y * czM + 0.08, rx.z);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.14;
        float cosmosMotifGlow = (0.34 + mSpine * (0.64 + uOstinato * 0.40 + uClimax * 0.34)) * mix(1.0, 1.14, isCoreBulge);

        // ORBIT 1: Elliptical Bar-Axis Resonance Halo + Orbiting L4/L5 Trojan Star Clusters
        float isTrojan = step(0.62, h5);
        float lAng = mix(h1 * 6.2831853 + spinAng * 0.72, (side > 0.0 ? 1.0472 : 4.1888) + spinAng * 0.72 + gArm * 0.55, isTrojan);
        float eA = mix(0.86 + macroOpen * 0.14, 0.92 + macroOpen * 0.12, isTrojan) + gArm * 0.11;
        float eB = eA * 0.68;
        vec3 oLoc = vec3(cos(lAng) * eA, (h6 - 0.5) * 0.095 + sin(lAng * 2.0 - slowT) * 0.028, sin(lAng) * eB);
        float oTX = 0.50 + (uPitch - 0.48) * 0.16;
        float oTZ = -0.32 + uOrbitTilt * 0.18 + uVocalPan * 0.10;
        float coX = cos(oTX), soX = sin(oTX), coZ = cos(oTZ), soZ = sin(oTZ);
        vec3 oZ = vec3(oLoc.x * coZ - oLoc.y * soZ, oLoc.x * soZ + oLoc.y * coZ, oLoc.z);
        vec3 orbitPos = vec3(oZ.x, oZ.y * coX - oZ.z * soX + 0.08, oZ.y * soX + oZ.z * coX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.16;
        float orbitMotifGlow = mix(0.56, 0.78 + uOstinato * 0.34, isTrojan) + exp(-pow(gArm * 1.75, 2.0)) * 0.42;`,
  `        // MOTIF 2: RING — PULSE: Starburst Ring + Curved Dust Filaments | ORBIT: Intersecting Polar-Ring Galaxy
        float isCoreBulge = step(0.86, h5);
        float isClusterKnot = step(0.90, h5);
        float isOuter = 1.0 - step(0.56, h5);
        float isFil = step(0.56, h5) * (1.0 - step(0.86, h5));
        float rNorm = pow(h1, 0.78);
        float gArm = (h2 + h3 - 1.0);
        float spinAng = uOrbitPhase * 0.42 + slowT * 0.12;
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        vec3 localP;
        float cosmosMotifGlow = 0.85;
        if (isOuter > 0.5) {
          float ang = h1 * 6.2831853 + spinAng;
          float rOuter = 0.84 + macroOpen * 0.14 + gArm * (0.14 + uClimax * 0.04);
          float rip = sin(ang * 5.0 - uTime * 2.2) * 0.026 * (uHammer + uClimax * 0.5);
          localP = vec3(cos(ang) * (rOuter + rip), (h6 - 0.5) * 0.085, sin(ang) * (rOuter + rip));
          float ringSpineM = exp(-pow(gArm * (1.65 + uOstinato * 0.42), 2.0));
          cosmosMotifGlow = 0.45 + ringSpineM * (0.72 + uHammer * 0.45 + uClimax * 0.35);
        } else if (isFil > 0.5) {
          // Organically curved, differentially rotating spiral dust filaments (zero hard straight spokes!)
          float filSeed = floor(h4 * 5.0) * 1.256637 + (h5 - 0.71) * 2.4;
          float tFil = pow(h1, 0.86);
          float rFil = 0.34 + tFil * (0.52 + macroOpen * 0.12);
          float filAng = filSeed + log(1.0 + tFil * 3.8) * 1.65 + spinAng * (1.28 - tFil * 0.32) + gArm * (0.28 + tFil * 0.24);
          localP = vec3(cos(filAng) * rFil, (h6 - 0.5) * 0.078 + sin(tFil * 6.0 - slowT) * 0.022, sin(filAng) * rFil);
          cosmosMotifGlow = 0.36 + exp(-pow(gArm * 1.75, 2.0)) * (0.50 + uSnare * 0.34);
        } else {
          // Soft differentially rotating inner nebula cloud (zero hard fixed center circle!)
          float rIn = 0.24 + pow(h1, 0.65) * 0.38;
          float ang = h2 * 6.2831853 + spinAng * (1.45 - rIn * 0.65) + gArm * 0.45;
          localP = vec3(cos(ang) * rIn, (h6 - 0.5) * 0.14, sin(ang) * rIn);
          cosmosMotifGlow = 0.52 + exp(-rIn * 1.8) * 0.32 + uClimax * 0.22;
        }
        float tiltX = 0.86 + (uPitch - 0.48) * 0.16;
        float tiltZ = 0.18 + uOrbitTilt * 0.18 + uVocalPan * 0.10;
        float cxM = cos(tiltX), sxM = sin(tiltX), czM = cos(tiltZ), szM = sin(tiltZ);
        vec3 rx = vec3(localP.x, localP.y * cxM - localP.z * sxM, localP.y * sxM + localP.z * cxM);
        vec3 pulsePos = vec3(rx.x * czM - rx.y * szM, rx.x * szM + rx.y * czM + 0.08, rx.z);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.15;

        // ORBIT 2: Dual Intersecting Polar-Ring Galaxy Orbits
        float isPolar = step(0.50, h5);
        float pAng = h1 * 6.2831853 + mix(uOrbitPhase * 0.40 + slowT * 0.12, uOrbitPhase * 0.28 + slowT * 0.09, isPolar);
        float pRad = mix(0.76, 0.94, isPolar) + macroOpen * 0.12 + gArm * 0.10;
        vec3 pLoc = vec3(cos(pAng) * pRad, (h6 - 0.5) * 0.075 + sin(pAng * 2.0 - slowT) * 0.025, sin(pAng) * pRad);
        float pTX = mix(0.42, 1.18, isPolar) + (uPitch - 0.48) * 0.14;
        float pTZ = mix(0.38, -0.58, isPolar) + uOrbitTilt * 0.16;
        float cpX = cos(pTX), spX = sin(pTX), cpZ = cos(pTZ), spZ = sin(pTZ);
        vec3 pZ = vec3(pLoc.x * cpZ - pLoc.y * spZ, pLoc.x * spZ + pLoc.y * cpZ, pLoc.z);
        vec3 orbitPos = vec3(pZ.x, pZ.y * cpX - pZ.z * spX + 0.08, pZ.y * spX + pZ.z * cpX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.16;
        float orbitMotifGlow = 0.56 + exp(-pow(gArm * 1.75, 2.0)) * (0.54 + uHammer * 0.34);`,
  `        // MOTIF 3: PULSAR — PULSE: Fast Helical Jets + Magnetosphere | ORBIT: Precessing Bipolar Aurora Arcs + Debris Ring
        float isCoreBulge = 0.0;
        float isClusterKnot = step(0.90, h5);
        float isJet = 1.0 - step(0.46, h5);
        float rNorm = pow(h1, 0.82);
        float gArm = (h2 + h3 - 1.0);
        float spinFast = uOrbitPhase * 1.35 + slowT * 0.45;
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        vec3 localP;
        float cosmosMotifGlow;
        if (isJet > 0.5) {
          float pole = step(0.5, fract(h5 * 13.17)) * 2.0 - 1.0;
          float jetH = 0.26 + pow(h1, 0.88) * (0.94 + macroOpen * 0.16);
          float coneR = 0.055 + (jetH - 0.24) * (0.20 + uClimax * 0.05) * (0.45 + h2 * 0.65);
          float helixAng = jetH * 7.5 - spinFast * 1.6 + h3 * 6.2831853;
          localP = vec3(cos(helixAng) * coneR, pole * jetH, sin(helixAng) * coneR);
          float pulseWave = exp(-pow((jetH - (0.26 + fract(uTime * 1.85) * 0.94)) * 4.2, 2.0));
          float coreJet = exp(-pow(h2 * 1.8, 2.0));
          cosmosMotifGlow = 0.42 + coreJet * (0.62 + uOstinato * 0.35) + pulseWave * (uHammer * 1.15 + uSnare * 0.55);
        } else {
          float ang = h1 * 6.2831853 + spinFast * 0.72;
          float rMag = 0.56 + macroOpen * 0.12 + gArm * 0.18;
          float dipY = sin(h2 * 3.14159265 - 1.5707963) * (0.28 + uClimax * 0.08) * (0.6 + h3 * 0.4);
          localP = vec3(cos(ang) * rMag, dipY, sin(ang) * rMag);
          cosmosMotifGlow = 0.38 + exp(-pow(gArm * 1.9, 2.0)) * (0.58 + uHammer * 0.48 + uClimax * 0.30);
        }
        float precZ = -0.44 + sin(uOrbitPhase * 0.35) * 0.14 + uVocalPan * 0.12;
        float precX = 0.24 + (uPitch - 0.48) * 0.16;
        float czM = cos(precZ), szM = sin(precZ), cxM = cos(precX), sxM = sin(precX);
        vec3 rz = vec3(localP.x * czM - localP.y * szM, localP.x * szM + localP.y * czM, localP.z);
        vec3 pulsePos = vec3(rz.x, rz.y * cxM - rz.z * sxM + 0.08, rz.y * sxM + rz.z * cxM);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.15;

        // ORBIT 3: Slowly Precessing Wide Magnetic Dipole Aurora Loops + Equatorial Debris Ring
        vec3 oLoc;
        float orbitMotifGlow;
        if (isJet > 0.5) {
          float loopPhi = h1 * 6.2831853 + uOrbitPhase * 0.28 + slowT * 0.10;
          float lat = (h2 - 0.5) * 2.55;
          float cosL = cos(lat);
          float lR = (0.76 + macroOpen * 0.14 + (h3 - 0.5) * 0.18) * cosL * cosL;
          oLoc = vec3(cos(loopPhi) * lR, sin(lat) * (0.76 + macroOpen * 0.14) * cosL, sin(loopPhi) * lR);
          orbitMotifGlow = 0.46 + exp(-abs(lat) * 1.4) * (0.54 + uHammer * 0.45);
        } else {
          float eqAng = h1 * 6.2831853 + uOrbitPhase * 0.36 + slowT * 0.12;
          float eqR = 0.88 + macroOpen * 0.12 + gArm * 0.11;
          oLoc = vec3(cos(eqAng) * eqR, (h6 - 0.5) * 0.065, sin(eqAng) * eqR);
          orbitMotifGlow = 0.52 + exp(-pow(gArm * 1.8, 2.0)) * 0.48;
        }
        float opZ = -0.36 + sin(slowT * 0.55) * 0.16 + uVocalPan * 0.10;
        float opX = 0.46 + (uPitch - 0.48) * 0.14;
        float copZ = cos(opZ), sopZ = sin(opZ), copX = cos(opX), sopX = sin(opX);
        vec3 oZ = vec3(oLoc.x * copZ - oLoc.y * sopZ, oLoc.x * sopZ + oLoc.y * copZ, oLoc.z);
        vec3 orbitPos = vec3(oZ.x, oZ.y * copX - oZ.z * sopX + 0.08, oZ.y * sopX + oZ.z * copX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.16;`,
  `        // MOTIF 4: HORIZON — PULSE: Relativistic Accretion Disk + Flowing Lensing Photon Arcs | ORBIT: Wide Photon-Sphere Orbit
        float isCoreBulge = 0.0;
        float isClusterKnot = step(0.90, h5);
        float isDisk = 1.0 - step(0.66, h5);
        float rNorm = pow(h1, 0.72);
        float gArm = (h2 + h3 - 1.0);
        float spinFast = uOrbitPhase * 0.82 + slowT * 0.24;
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        vec3 pulsePos;
        float cosmosMotifGlow;
        if (isDisk > 0.5) {
          float rDisk = 0.48 + rNorm * (0.76 + macroOpen * 0.14);
          float kepler = 1.0 + (1.0 - rNorm) * 1.15;
          float ang = h2 * 6.2831853 + spinFast * kepler;
          float thick = (h6 - 0.5) * (0.048 + rNorm * 0.068);
          vec3 dLoc = vec3(cos(ang) * rDisk, thick, sin(ang) * rDisk);
          float tX = 1.24 + (uPitch - 0.48) * 0.12;
          float tZ = -0.14 + uOrbitTilt * 0.14 + uVocalPan * 0.08;
          float cxM = cos(tX), sxM = sin(tX), czM = cos(tZ), szM = sin(tZ);
          vec3 rx = vec3(dLoc.x, dLoc.y * cxM - dLoc.z * sxM, dLoc.y * sxM + dLoc.z * cxM);
          pulsePos = vec3(rx.x * czM - rx.y * szM, rx.x * szM + rx.y * czM + 0.08, rx.z);
          float doppler = 0.74 + 0.46 * clamp(-pulsePos.x, -1.0, 1.0);
          float innerHeat = exp(-rNorm * 3.2) * (0.65 + uClimax * 0.45 + uOstinato * 0.35);
          cosmosMotifGlow = (0.44 + innerHeat + uKickFlare * 0.32) * doppler;
        } else {
          // Flowing relativistic photon stream wrapping continuously around upper/lower lensing arcs (zero static freeze!)
          float arcSign = step(0.5, fract(h5 * 17.3)) * 2.0 - 1.0;
          float streamPhase = fract(h1 + spinFast * 0.16 * (0.75 + h3 * 0.5));
          float theta = (streamPhase * 2.0 - 1.0) * 1.42;
          float arcFade = smoothstep(0.0, 0.18, streamPhase) * smoothstep(1.0, 0.82, streamPhase);
          float rArc = 0.58 + pow(h2, 1.25) * (0.26 + macroOpen * 0.08);
          float arcAng = (arcSign > 0.0 ? 1.5707963 : -1.5707963) + theta;
          float arcDrift = sin(theta * 3.0 + spinFast * 0.9) * 0.024;
          pulsePos = vec3(cos(arcAng) * (rArc + arcDrift), sin(arcAng) * (rArc + arcDrift) * 0.92 + 0.08, (h6 - 0.5) * 0.18 - 0.08);
          float photonEdge = exp(-h2 * 2.6);
          cosmosMotifGlow = (0.44 + photonEdge * (0.76 + uOstinato * 0.38 + uClimax * 0.35)) * (0.35 + 0.65 * arcFade);
        }
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.15;

        // ORBIT 4: Wide Sweeping Photon-Sphere Outer Orbit + Relativistic Lensed Star Ring
        float isLensOrbit = step(0.62, h5);
        float hoAng = h1 * 6.2831853 + mix(uOrbitPhase * 0.44 + slowT * 0.14, uOrbitPhase * 0.26 + slowT * 0.10, isLensOrbit);
        float hoR = mix(0.84, 0.72, isLensOrbit) + macroOpen * 0.12 + gArm * 0.11;
        vec3 hoLoc = vec3(cos(hoAng) * hoR, (h6 - 0.5) * 0.075, sin(hoAng) * hoR);
        float hoTX = mix(1.08, 0.34, isLensOrbit) + (uPitch - 0.48) * 0.12;
        float hoTZ = mix(-0.18, 0.24, isLensOrbit) + uOrbitTilt * 0.16;
        float choX = cos(hoTX), shoX = sin(hoTX), choZ = cos(hoTZ), shoZ = sin(hoTZ);
        vec3 hoZ = vec3(hoLoc.x * choZ - hoLoc.y * shoZ, hoLoc.x * shoZ + hoLoc.y * choZ, hoLoc.z);
        vec3 orbitPos = vec3(hoZ.x, hoZ.y * choX - hoZ.z * shoX + 0.08, hoZ.y * shoX + hoZ.z * choX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.16;
        float doppO = 0.84 + 0.30 * clamp(-orbitPos.x, -1.0, 1.0);
        float orbitMotifGlow = (0.50 + exp(-pow(gArm * 1.75, 2.0)) * (0.52 + uOstinato * 0.30)) * doppO;`,
  `        // MOTIF 5: NEBULA — PULSE: Serene Bipolar Planetary Nebula Shell | ORBIT: 3-Layer Gossamer Cosmic Veil Shells
        float isCoreBulge = 0.0;
        float isClusterKnot = step(0.90, h5);
        float rNorm = pow(h3, 0.85);
        float gArm = (h2 + h3 - 1.0);
        float spinSlow = uOrbitPhase * 0.18 + slowT * 0.09;
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        float theta = h1 * 6.2831853 + spinSlow;
        float phi = acos(clamp(h2 * 2.0 - 1.0, -1.0, 1.0));
        float pinch = 0.72 + 0.38 * pow(abs(cos(phi)), 1.4);
        float fil = sin(phi * 5.0 + theta * 3.0 - slowT * 0.5) * 0.08 + cos(phi * 7.0 - theta * 2.0) * 0.05;
        float shellR = (0.58 + rNorm * 0.42 + macroOpen * 0.10 + uReverbTail * 0.08) * pinch + fil;
        vec3 nLoc = vec3(sin(phi) * cos(theta) * shellR, cos(phi) * shellR * 1.08, sin(phi) * sin(theta) * shellR);
        float tZ = 0.22 + uVocalPan * 0.14;
        float czM = cos(tZ), szM = sin(tZ);
        vec3 pulsePos = vec3(nLoc.x * czM - nLoc.y * szM, nLoc.x * szM + nLoc.y * czM + 0.08, nLoc.z);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.14;
        float filRidge = 0.5 + 0.5 * sin(phi * 6.0 + theta * 4.0);
        float cosmosMotifGlow = 0.44 + filRidge * (0.48 + uVocal * 0.38 + uReverbTail * 0.32 + uClimax * 0.24);

        // ORBIT 5: 3-Layer Drifting Gossamer Nebula Veils at Distinct Inclinations & Speeds
        float shellId = floor(h5 * 3.0);
        float oTheta = h1 * 6.2831853 + uOrbitPhase * (0.24 - shellId * 0.055) + slowT * (0.11 + shellId * 0.04);
        float oPhi = acos(clamp(h2 * 2.0 - 1.0, -1.0, 1.0));
        float oRad = 0.64 + shellId * 0.16 + macroOpen * 0.10 + sin(oPhi * 4.0 + oTheta * 2.0 - slowT * 0.4) * 0.055;
        vec3 onLoc = vec3(sin(oPhi) * cos(oTheta) * oRad, cos(oPhi) * oRad * 0.88, sin(oPhi) * sin(oTheta) * oRad);
        float onTZ = -0.35 + shellId * 0.42 + uVocalPan * 0.12;
        float conZ = cos(onTZ), sonZ = sin(onTZ);
        vec3 orbitPos = vec3(onLoc.x * conZ - onLoc.y * sonZ, onLoc.x * sonZ + onLoc.y * conZ + 0.08, onLoc.z);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.15;
        float orbitMotifGlow = 0.46 + (0.5 + 0.5 * sin(oPhi * 5.0 + oTheta * 3.0)) * (0.46 + uVocal * 0.34 + uReverbTail * 0.28);`,
  `        // MOTIF 6: CHLADNI — Acoustic Standing-Wave Sand Nodes Morphing Between Eigenmodes (m, n)
        float isCoreBulge = 0.0;
        float isClusterKnot = step(0.88, h5);
        float rNorm = pow(h3, 0.78);
        float gArm = (h2 + h3 - 1.0);
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        float cmM = max(1.0, uChladniParams.x);
        float cmN = max(2.0, uChladniParams.y);
        float cmLift = uChladniParams.z;
        vec2 cp = vec2((h1 - 0.5) * 2.15, (h2 - 0.5) * 2.15);
        // 2-step gradient descent onto Chladni nodal curves F(x,y) = cos(m*pi*x)*cos(n*pi*y) - cos(n*pi*x)*cos(m*pi*y) = 0
        float piS = 3.14159265 * 0.48;
        float f0 = cos(cmM * piS * cp.x) * cos(cmN * piS * cp.y) - cos(cmN * piS * cp.x) * cos(cmM * piS * cp.y);
        vec2 g0 = vec2(
          -cmM * piS * sin(cmM * piS * cp.x) * cos(cmN * piS * cp.y) + cmN * piS * sin(cmN * piS * cp.x) * cos(cmM * piS * cp.y),
          -cmN * piS * cos(cmM * piS * cp.x) * sin(cmN * piS * cp.y) + cmM * piS * cos(cmN * piS * cp.x) * sin(cmM * piS * cp.y)
        );
        cp -= g0 * (f0 / (dot(g0, g0) + 1.8)) * 0.72;
        float f1 = cos(cmM * piS * cp.x) * cos(cmN * piS * cp.y) - cos(cmN * piS * cp.x) * cos(cmM * piS * cp.y);
        vec2 g1 = vec2(
          -cmM * piS * sin(cmM * piS * cp.x) * cos(cmN * piS * cp.y) + cmN * piS * sin(cmN * piS * cp.x) * cos(cmM * piS * cp.y),
          -cmN * piS * cos(cmM * piS * cp.x) * sin(cmN * piS * cp.y) + cmM * piS * cos(cmN * piS * cp.x) * sin(cmM * piS * cp.y)
        );
        cp -= g1 * (f1 / (dot(g1, g1) + 1.8)) * 0.62;
        float nodeLine = exp(-abs(f1) * 4.5);
        float rotC = uOrbitPhase * 0.14 + slowT * 0.06;
        float cRc = cos(rotC), sRc = sin(rotC);
        vec2 cpR = vec2(cp.x * cRc - cp.y * sRc, cp.x * sRc + cp.y * cRc) * (0.92 + macroOpen * 0.14);
        float zBounce = (h6 - 0.5) * 0.14 + (1.0 - nodeLine) * 0.18 * (0.35 + cmLift * 0.95) + cmLift * (h3 - 0.5) * 0.28;
        vec3 pulsePos = vec3(cpR.x, cpR.y + 0.08, zBounce - 0.06);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.15;
        float cosmosMotifGlow = 0.36 + nodeLine * (0.68 + uChromaFlux * 0.42 + uKickFlare * 0.28 + cmLift * 0.25);

        // ORBIT 6: Gently Tilted 3D Chladni Resonance Plate
        float coX = 0.42 + (uPitch - 0.48) * 0.12;
        float ccoX = cos(coX), scoX = sin(coX);
        vec3 orbitPos = vec3(cpR.x, cpR.y * ccoX - zBounce * scoX + 0.08, cpR.y * scoX + zBounce * ccoX);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.15;
        float orbitMotifGlow = 0.40 + nodeLine * (0.62 + uChromaFlux * 0.35);`,
  `        // MOTIF 7: ECLIPSE — Total Solar Eclipse Corona + Diamond-Ring Flash & Radial Streamers
        float isCoreBulge = 0.0;
        float isClusterKnot = step(0.86, h5);
        float isCoronaRing = 1.0 - step(0.56, h5);
        float rNorm = pow(h2, 0.80);
        float gArm = (h2 + h3 - 1.0);
        float pulseWaveEnv = (uWavePhase >= 0.0) ? exp(-pow((0.28 + rNorm * 0.88 - (0.30 + uWavePhase * 0.92)) / 0.18, 2.0)) * uWaveAmp : 0.0;
        float ecAng = h1 * 6.2831853 + uOrbitPhase * 0.18 + slowT * 0.07;
        float diamAng = 0.72 + sin(slowT * 0.24) * 0.35;
        float diamProximity = exp(-pow(sin((ecAng - diamAng) * 0.5) * 3.6, 2.0));
        float streamerLobe = 0.5 + 0.5 * cos(ecAng * 4.0 - slowT * 0.32) * cos(ecAng * 2.0 + 0.4);
        float ecR;
        float cosmosMotifGlow;
        if (isCoronaRing > 0.5) {
          ecR = 0.62 + pow(h2, 2.2) * (0.14 + macroOpen * 0.06) + diamProximity * 0.045 * (0.4 + uSongRange * 0.6);
          cosmosMotifGlow = 0.48 + exp(-h2 * 3.8) * (0.55 + uClimax * 0.30) + diamProximity * (0.55 + uKickFlare * 0.48 + uChromaFlux * 0.32);
        } else {
          float releaseReach = (1.0 - uHarmonicTension * 0.38) * (0.65 + uSongRange * 0.55);
          ecR = 0.66 + pow(h2, 0.72) * (0.52 + streamerLobe * 0.36 * releaseReach + macroOpen * 0.12);
          cosmosMotifGlow = 0.34 + (1.0 - h2) * (0.52 + streamerLobe * 0.42 + uAfterglow * 0.25);
        }
        vec3 pulsePos = vec3(cos(ecAng) * ecR, sin(ecAng) * ecR + 0.08, (h6 - 0.5) * (0.10 + (1.0 - isCoronaRing) * 0.22) - 0.06);
        if (isFore > 0.5) pulsePos.z = abs(pulsePos.z) + 0.15;

        // ORBIT 7: Slowly Precessing Solar Corona Halo
        float eoAng = h1 * 6.2831853 + uOrbitPhase * 0.24 + slowT * 0.09;
        float eoR = mix(0.64, 0.96, 1.0 - isCoronaRing) + gArm * 0.12 + macroOpen * 0.10;
        vec3 eoLoc = vec3(cos(eoAng) * eoR, sin(eoAng) * eoR, (h6 - 0.5) * 0.14);
        float eoY = 0.28 + sin(slowT * 0.35) * 0.14;
        float ceoY = cos(eoY), seoY = sin(eoY);
        vec3 orbitPos = vec3(eoLoc.x * ceoY + eoLoc.z * seoY, eoLoc.y + 0.08, -eoLoc.x * seoY + eoLoc.z * ceoY);
        if (isFore > 0.5) orbitPos.z = abs(orbitPos.z) + 0.15;
        float orbitMotifGlow = 0.46 + diamProximity * 0.42 + exp(-pow(gArm * 1.8, 2.0)) * 0.40;`,
];

function buildCosmosVert(motifId) {
  const idx = Math.max(0, Math.min(COSMOS_MOTIF_GLSL.length - 1, motifId | 0));
  return POINT_VERT_HEADER + POINT_VERT_PRE_FORM0 + COSMOS_MOTIF_GLSL[idx] + '\n' + POINT_VERT_POST_FORM0;
}

const POINT_VERT_SAFE = `
  precision highp float;
  attribute vec3 aPosTo;
  attribute vec4 aColTo;
  attribute vec4 aMeta;
  uniform float uTime;
  uniform float uDpr;
  uniform float uAspect;
  uniform float uLum;
  uniform float uDen;
  uniform float uPassMode;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vLayer;
  varying float vSeed;
  varying float vGlint;
  varying float vChroma;
  varying float vSpark;
  varying float vFlow;
  varying float vFlowAng;
  varying float vBokeh;
  void main() {
    float seed = aMeta.w;
    if (seed > uDen || uPassMode > 1.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vAlpha = 0.0; return; }
    float ang = seed * 62.83 + uTime * 0.25;
    float r = 0.45 + fract(seed * 13.7) * 0.65;
    vec2 p = vec2(cos(ang) * r, sin(ang) * r * 0.72 + 0.08);
    if (uAspect > 1.0) p.x /= uAspect; else p.y *= uAspect;
    gl_Position = vec4(p, 0.0, 1.0);
    gl_PointSize = clamp(1.8 * uDpr, 1.0, 3.0);
    vColor = mix(vec3(0.88, 0.90, 0.95), aColTo.rgb, 0.55);
    vAlpha = 0.42 * (0.4 + uLum * 0.6);
    vLayer = 0.0; vSeed = seed; vGlint = 0.0; vChroma = 0.0; vSpark = 0.0; vFlow = 1.0; vFlowAng = 0.0; vBokeh = 0.0;
  }
`;

const POINT_FRAG = `
    precision highp float;

    uniform float uPassMode;
    uniform float uCompMode;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vLayer;
    varying float vSeed;
    varying float vGlint;
    varying float vChroma;
    varying float vSpark;
    varying float vFlow;
    varying float vFlowAng;
    varying float vBokeh;

    void main() {
      if (vAlpha <= 0.005) discard;
      vec2 p = gl_PointCoord - 0.5;
      float ang = vSeed * 6.28318;
      float ca = cos(ang), sa = sin(ang);
      vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);

      float shape = 0.0;
      if (vFlow > 0.5) {
        // Pure stardust grain <-> velvety Depth-of-Field Gaussian bokeh orb (PERMANENT ZERO LINES)
        float d = length(p);
        float crispDot = smoothstep(0.46, 0.02, d);
        crispDot *= crispDot;
        float softOrb = exp(-d * d * 10.5) * smoothstep(0.50, 0.18, d);
        shape = mix(crispDot, softOrb * 0.72, vBokeh);
      } else if (vLayer > 1.5 && vLayer < 2.5) {
        float slit = abs(rp.y) * 6.4 + abs(rp.x) * 0.96;
        float core = length(rp) * 2.8;
        shape = max(smoothstep(0.46, 0.04, slit), smoothstep(0.40, 0.02, core) * 0.72);
      } else if (vLayer > 0.5 && vLayer < 1.5) {
        float hexD = max(abs(rp.x) * 0.866025 + abs(rp.y) * 0.5, abs(rp.y));
        shape = smoothstep(0.45, 0.08, hexD);
      } else {
        float d = length(p);
        shape = smoothstep(0.48, 0.02, d);
        shape = shape * shape;
      }

      if (vSpark > 0.20) {
        float dStar = length(p);
        if (vFlow > 0.5) {
          // Pure circular dual-Gaussian Airy disk (zero diamond/cross-spike corners on bright stars!)
          float airyCore = exp(-dStar * dStar * 42.0);
          float airyHalo = exp(-dStar * dStar * 9.5) * smoothstep(0.50, 0.20, dStar);
          float airyStar = clamp(airyCore * 0.95 + airyHalo * 0.52, 0.0, 1.0);
          shape = max(shape, airyStar * clamp(vSpark, 0.0, 1.0));
        } else {
          // Specimen core facets retain crisp subtle highlight glints
          float starH = smoothstep(0.085, 0.0, abs(rp.y)) * smoothstep(0.48, 0.02, abs(rp.x));
          float starV = smoothstep(0.085, 0.0, abs(rp.x)) * smoothstep(0.48, 0.02, abs(rp.y));
          float starCore = smoothstep(0.26, 0.01, dStar);
          float starShape = max(max(starH, starV) * 0.88, starCore);
          shape = max(shape, starShape * clamp(vSpark, 0.0, 1.0));
        }
      }
      if (shape <= 0.01) discard;
      float dCore = length(p);
      float coreHot = smoothstep(0.24, 0.02, dCore);
      // Phase 3.38: Pure circular blackbody incandescent core on bright 1st-magnitude stars (zero cross spikes)
      float incandCore = (vFlow > 0.5) ? (smoothstep(0.18, 0.0, dCore) * smoothstep(0.32, 0.95, vSpark)) : 0.0;
      // In CHROMA VIVID, keep fluid grains richly chromatic (minimal white washout) while letting peaks sparkle
      float chromaWhiteCore = vFlow > 0.5 ? (0.04 + vSpark * 0.34) : (0.14 + vGlint * 0.26 + vSpark * 0.42);
      vec3 finalRgb = vChroma > 0.5
        ? (vColor * (1.16 + vGlint * 0.32 + vSpark * 0.38) + vec3(coreHot * chromaWhiteCore))
        : (vColor * (1.0 + vSpark * 0.32) + vec3(vGlint * 0.36 + coreHot * vSpark * 0.55));
      finalRgb = mix(finalRgb, vec3(1.00, 0.97, 0.92) * 1.18, incandCore * 0.42);
      float maxA = (vChroma > 0.5 || vSpark > 0.25) ? 0.98 : 0.88;
      float outA = clamp(shape * vAlpha, 0.0, maxA);
      // Option D: Subtle dark micro-rim on COMP foreground pass so particles pop vividly over pure white covers
      if (uPassMode > 1.5 && uCompMode > 0.5 && vFlow > 0.5) {
        float dRim = length(p);
        float rimBand = smoothstep(0.50, 0.26, dRim) * (1.0 - smoothstep(0.30, 0.08, dRim));
        float rimWeight = rimBand * 0.62 * (1.0 - vBokeh * 0.7);
        finalRgb = mix(finalRgb, vec3(0.02, 0.025, 0.035), rimWeight * (1.0 - coreHot));
        outA = clamp(max(outA, rimBand * vAlpha * 0.55), 0.0, 0.96);
      }
      gl_FragColor = vec4(finalRgb, outA);
    }
  `;
