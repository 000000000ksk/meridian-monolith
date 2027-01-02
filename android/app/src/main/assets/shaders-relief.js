'use strict';
// MERIDIAN MONOLITH — Relief Specimen, Chromatic/Ivory Contour & Obsidian Mirror Shaders
const RELIEF_VERT = `
    precision highp float;
    attribute vec2 aQuad;
    varying vec2 vNdc;
    void main() {
      vNdc = aQuad;
      gl_Position = vec4(aQuad, 0.0, 1.0);
    }
  `;

const RELIEF_FRAG = `
    precision highp float;

    varying vec2 vNdc;

    uniform sampler2D uTex;
    uniform float uTime;
    uniform float uTransition;
    uniform float uAspect;
    uniform float uTexAspect;
    uniform vec2 uRot;
    uniform float uZoom;
    uniform float uBass;
    uniform float uMid;
    uniform float uOnset;
    uniform float uLum;
    uniform float uPreset;
    uniform float uMotion;
    uniform float uDyn;
    uniform float uClimax;
    uniform vec3 uAuraColor;
    uniform float uPitch;
    uniform float uVocal;
    uniform float uSustain;
    uniform float uDrumPan;
    uniform float uDrumHit;
    uniform float uStageLight;
    uniform float uTreble;
    uniform float uSilk;
    uniform float uPluck;
    uniform float uKick;
    uniform float uSnare;
    uniform float uBeatClock;
    uniform float uWaveAmp;
    uniform float uOrbitPhase;
    uniform float uHeatHaze;
    uniform float uInhale;
    uniform float uKickFlare;
    uniform float uVacuumFreeze;
    uniform float uColorTemp;
    uniform float uCompMode;
    uniform vec3 uCompColor;
    uniform vec3 uModeW;
    uniform vec3 uBgColor;
    uniform float uBgTol;
    uniform float uCutBg;
    uniform vec4 uGenreW;
    uniform float uHammer;
    uniform float uInstPitch;
    uniform float uOstinato;
    uniform float uTrueColor;
    uniform float uSharpQuality;
    uniform float uViewportH;
    uniform vec2 uTexSize;
    uniform float uLowBass;
    uniform float uZcr;
    uniform float uRolloff;
    uniform float uSongRange;
    uniform float uWaveUndulate;
    uniform float uWaveFreq;
    uniform float uUndulPhase;
    uniform float uJktWaveMode;
    uniform float uAfterglow;
    uniform float uTonality;
    uniform float uWindX;
    uniform float uBeatPulse;
    uniform float uChromaFlux;
    uniform float uHarmonicTension;

    float getLuma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    // Phase 3.41: 5-tap Catmull-Rom bicubic filter (sharp photography-grade upscaling for 300-640px covers)
    vec3 sampleCatmullRom5(vec2 uv, vec2 ts) {
      vec2 pos = uv * ts;
      vec2 center = floor(pos - 0.5) + 0.5;
      vec2 f = pos - center;
      vec2 f2 = f * f;
      vec2 f3 = f2 * f;
      vec2 w0 = f2 - 0.5 * (f3 + f);
      vec2 w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
      vec2 w3 = 0.5 * (f3 - f2);
      vec2 w2 = 1.0 - w0 - w1 - w3;
      vec2 w12 = w1 + w2;
      vec2 tc0 = (center - 1.0) / ts;
      vec2 tc3 = (center + 2.0) / ts;
      vec2 tc12 = (center + w2 / max(w12, vec2(0.0001))) / ts;
      vec3 res =
        texture2D(uTex, clamp(vec2(tc12.x, tc0.y), 0.0, 1.0)).rgb * (w12.x * w0.y) +
        texture2D(uTex, clamp(vec2(tc0.x, tc12.y), 0.0, 1.0)).rgb * (w0.x * w12.y) +
        texture2D(uTex, clamp(vec2(tc12.x, tc12.y), 0.0, 1.0)).rgb * (w12.x * w12.y) +
        texture2D(uTex, clamp(vec2(tc3.x, tc12.y), 0.0, 1.0)).rgb * (w3.x * w12.y) +
        texture2D(uTex, clamp(vec2(tc12.x, tc3.y), 0.0, 1.0)).rgb * (w12.x * w3.y);
      float wSum = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
      return clamp(res / max(0.0001, wSum), 0.0, 1.0);
    }

    vec3 gradeGem(vec3 rgb, float luma, vec2 p, float edge, float glint) {
      float bandA = sin(p.y * 5.2 + p.x * 3.4 + sin(p.x * 2.1 - p.y * 1.7) * 0.6) * 0.5 + 0.5;
      float bandB = sin(p.y * 9.5 - p.x * 4.8 + 1.1) * 0.5 + 0.5;

      // Subsurface internal gem transmission glow (deep rich core, never chalky grey)
      float sss = pow(clamp(1.0 - abs(luma - 0.52) * 1.65, 0.0, 1.0), 1.6);

      vec3 mineral;
      if (uPreset < 0.5) {
        // ORIGINIUM: Obsidian dark brown -> molten amber SSS -> gold -> platinum ivory glint
        vec3 cObs = vec3(0.06, 0.028, 0.012);
        vec3 cAmber = vec3(0.86, 0.38, 0.03);
        vec3 cGold = vec3(1.00, 0.70, 0.22);
        vec3 cIvory = vec3(1.00, 0.94, 0.80);
        mineral = mix(cObs, cAmber, smoothstep(0.08, 0.62, luma * 0.85 + sss * 0.35 + bandA * 0.16));
        mineral = mix(mineral, cGold, smoothstep(0.55, 0.92, luma * 0.82 + bandB * 0.18));
        mineral = mix(mineral, cIvory, clamp(glint * 0.95 + edge * 0.12, 0.0, 1.0));
      } else if (uPreset < 1.5) {
        // FLUORITE NOIR: Deep jewel emerald-teal & abyssal cobalt + whisper of amethyst + silver rim
        vec3 cDeep = vec3(0.025, 0.11, 0.16);
        vec3 cTeal = vec3(0.05, 0.42, 0.40);
        vec3 cCobalt = vec3(0.09, 0.32, 0.74);
        vec3 cAmethyst = vec3(0.36, 0.18, 0.58);
        vec3 cIce = vec3(0.92, 0.97, 1.00);
        mineral = mix(cTeal, cCobalt, bandA);
        mineral = mix(mineral, cAmethyst, smoothstep(0.62, 0.98, bandB) * 0.45);
        mineral = mix(cDeep, mineral, smoothstep(0.04, 0.52, luma * 0.88 + sss * 0.42));
        mineral = mix(mineral, cIce, clamp(glint * 0.95 + edge * 0.10, 0.0, 1.0));
      } else if (uPreset < 2.5) {
        // PLATINUM MONO: Obsidian charcoal -> liquid silver -> champagne platinum
        vec3 cChar = vec3(0.07, 0.07, 0.09);
        vec3 cSilv = vec3(0.64, 0.63, 0.60);
        vec3 cPlat = vec3(0.98, 0.96, 0.92);
        mineral = mix(cChar, cSilv, smoothstep(0.08, 0.74, luma * 0.90 + sss * 0.25 + bandA * 0.12));
        mineral = mix(mineral, cPlat, clamp(glint * 0.95 + edge * 0.12, 0.0, 1.0));
      } else if (uPreset < 3.5) {
        // CHROMA VIVID: High-contrast OLED-black-anchored primary colors + primary-tinted specular halo
        float srcL = max(0.0008, getLuma(rgb));
        float maxC = max(rgb.r, max(rgb.g, rgb.b));
        float minC = min(rgb.r, min(rgb.g, rgb.b));
        float sat = (maxC - minC) / max(maxC, 0.001);
        vec3 chromaDiff = rgb - vec3(srcL);
        float deepL = pow(clamp(luma, 0.0, 1.0), 1.32);
        float contrastL = smoothstep(0.04, 0.90, deepL) * 0.94 + deepL * 0.14;
        float vibBoost = mix(2.10, 1.48, smoothstep(0.24, 0.92, sat)) + uBass * 0.20 + uOnset * 0.24;
        vec3 vivid = max(vec3(0.0), vec3(contrastL) + chromaDiff * vibBoost * (0.76 + contrastL * 0.58));
        vec3 knee = max(vivid - vec3(0.74), vec3(0.0));
        vivid = min(vivid, vec3(0.74)) + knee / (vec3(1.0) + knee * 1.15);
        vec3 pureHue = mix(vec3(1.0), clamp(rgb / max(maxC, 0.001), 0.0, 1.0), smoothstep(0.05, 0.30, sat));
        vec3 specHalo = mix(pureHue * 1.12, vec3(1.0), 0.26);
        return clamp(vivid + specHalo * (glint * 0.48 + edge * 0.12), 0.0, 1.12);
      } else if (uPreset < 4.5) {
        // CHROMA SILK: Delicate original artwork hues with filmic highlight roll-off & pearlescent softness
        float srcL = max(0.0008, getLuma(rgb));
        vec3 chromaDiff = rgb - vec3(srcL);
        float softL = pow(clamp(luma, 0.0, 1.0), 1.08);
        vec3 silkCol = max(vec3(0.0), vec3(softL) + chromaDiff * 1.06);
        // Filmic soft shoulder prevents white/yellow glare while keeping fine illustration gradations intact
        silkCol = silkCol / (vec3(1.0) + silkCol * 0.42) * 1.18;
        vec3 pearl = mix(silkCol * 1.15, vec3(0.98, 0.95, 0.91), 0.35);
        return clamp(silkCol + pearl * (glint * 0.22 + edge * 0.06), 0.0, 0.92);
      } else {
        // CHROMA VELVET: Eye-friendly warm low-blue-light night palette (softened contrast, capped luminance)
        float srcL = max(0.0008, getLuma(rgb));
        vec3 chromaDiff = rgb - vec3(srcL);
        float calmL = pow(clamp(luma, 0.0, 1.0), 1.16) * 0.78;
        vec3 velvet = max(vec3(0.0), vec3(calmL) + chromaDiff * 0.76);
        // Gentle warm eye-care white-balance (reduces harsh blue spikes at night)
        velvet *= vec3(1.04, 0.96, 0.84);
        velvet = velvet / (vec3(1.0) + velvet * 0.55) * 1.08;
        return clamp(velvet + vec3(0.94, 0.86, 0.76) * (glint * 0.12 + edge * 0.04), 0.0, 0.76);
      }

      // Preserve ~28% of original specimen hue nuance inside the gem body so photos feel alive
      float srcLuma = max(0.001, getLuma(rgb));
      vec3 huePreserve = (rgb / srcLuma) * getLuma(mineral);
      vec3 blended = mix(mineral, clamp(huePreserve, 0.0, 1.2), 0.28);
      return blended + vec3(glint * 0.42);
    }

    vec4 evalSpecimen(vec2 p, vec2 tiltShift, float isReflection) {
      float spanX = uTexAspect >= 1.0 ? 0.82 : 0.82 * uTexAspect;
      float spanY = uTexAspect >= 1.0 ? 0.82 / uTexAspect : 0.82;
      vec2 uv = vec2(p.x / (2.0 * spanX) + 0.5, 0.5 - p.y / (2.0 * spanY));

      // Lightweight parallax relief shift
      float h0 = getLuma(texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb);
      vec2 uv1 = uv + tiltShift * (h0 - 0.35);
      float h1 = getLuma(texture2D(uTex, clamp(uv1, 0.0, 1.0)).rgb);
      vec2 uvP = uv + tiltShift * ((h0 + h1) * 0.5 - 0.35);

      if (uvP.x < 0.0 || uvP.x > 1.0 || uvP.y < 0.0 || uvP.y > 1.0) return vec4(0.0);

      // Phase 3.41: 5-Tap Catmull-Rom Bicubic Upscaling for low-res covers + Resolution-Adaptive 8-Neighbor CAS
      vec2 safeTs = max(uTexSize, vec2(256.0));
      float minTs = min(safeTs.x, safeTs.y);
      float lowResFactor = smoothstep(1300.0, 420.0, minTs);
      vec2 uvSample = uvP;
      vec4 texC = texture2D(uTex, uvSample);
      if (lowResFactor > 0.05) {
        vec3 bicubicRgb = sampleCatmullRom5(uvSample, safeTs);
        texC.rgb = mix(texC.rgb, bicubicRgb, lowResFactor * 0.85);
      }
      float invPx = clamp(1.0 / max(512.0, uViewportH * 0.85), 0.00050, 0.00125);
      vec2 px = max(vec2(invPx), (1.0 / safeTs) * 0.92);
      vec3 cL = texture2D(uTex, clamp(uvSample - vec2(px.x, 0.0), 0.0, 1.0)).rgb;
      vec3 cR = texture2D(uTex, clamp(uvSample + vec2(px.x, 0.0), 0.0, 1.0)).rgb;
      vec3 cU = texture2D(uTex, clamp(uvSample - vec2(0.0, px.y), 0.0, 1.0)).rgb;
      vec3 cD = texture2D(uTex, clamp(uvSample + vec2(0.0, px.y), 0.0, 1.0)).rgb;
      vec3 loRgb = min(texC.rgb, min(min(cL, cR), min(cU, cD)));
      vec3 hiRgb = max(texC.rgb, max(max(cL, cR), max(cU, cD)));
      vec3 avgRgb = (cL + cR + cU + cD) * 0.25;
      float sharpAmt = 0.44 + lowResFactor * 0.12;
      if (uSharpQuality > 0.25) {
        vec2 dpx = px * 0.92;
        vec3 cUL = texture2D(uTex, clamp(uvSample + vec2(-dpx.x, -dpx.y), 0.0, 1.0)).rgb;
        vec3 cUR = texture2D(uTex, clamp(uvSample + vec2( dpx.x, -dpx.y), 0.0, 1.0)).rgb;
        vec3 cDL = texture2D(uTex, clamp(uvSample + vec2(-dpx.x,  dpx.y), 0.0, 1.0)).rgb;
        vec3 cDR = texture2D(uTex, clamp(uvSample + vec2( dpx.x,  dpx.y), 0.0, 1.0)).rgb;
        loRgb = min(loRgb, min(min(cUL, cUR), min(cDL, cDR)));
        hiRgb = max(hiRgb, max(max(cUL, cUR), max(cDL, cDR)));
        avgRgb = ((cL + cR + cU + cD) * 2.0 + (cUL + cUR + cDL + cDR)) / 12.0;
        sharpAmt = (mix(0.48, 0.58, uSharpQuality) + lowResFactor * 0.14) * mix(1.0, 0.90, clamp(uTrueColor, 0.0, 1.0));
      }
      vec3 baseRgb = clamp(texC.rgb + (texC.rgb - avgRgb) * sharpAmt, max(vec3(0.0), loRgb - 0.035), min(vec3(1.0), hiRgb + 0.035));

      float lL = getLuma(cL);
      float lR = getLuma(cR);
      float lU = getLuma(cU);
      float lD = getLuma(cD);
      float avgNbr = (lL + lR + lU + lD) * 0.25;
      float maxNbr = max(max(lL, lR), max(lU, lD));
      vec2 grad = vec2(lR - lL, lD - lU);
      float edge = clamp(length(grad) * 3.4, 0.0, 1.0);

      // Phase 3.32: Genre-Aware Contour Optics + Instant Pitch-Height Hammer Strike Glint
      // CLASSIC & VOCAL -> 0% RGB split (refined Ivory/Gold or Pearl specular edge); BAND & ELEC -> crisp RGB prism
      vec2 uvCentered = (uvP - 0.5) * 2.0;
      float edgeMask = smoothstep(0.08, 0.42, edge);
      float rimContour = smoothstep(0.62, 0.94, max(abs(uvCentered.x), abs(uvCentered.y)));
      float contourWeight = clamp(edgeMask * 0.94 + rimContour * 0.34, 0.0, 1.0);
      float stillAtten = (1.0 - uVacuumFreeze * 0.75) * (1.0 - uModeW.z * 0.85);
      float phaseEnergy = clamp(uOnset * 0.68 + uKick * 0.48 + uSnare * 0.56 + uPluck * 0.52 + uHammer * 0.48 + uClimax * 0.44 + uBass * 0.22, 0.0, 1.55) * stillAtten;
      float prismAllowed = clamp(uGenreW.y * 1.0 + uGenreW.w * 1.22, 0.0, 1.22);
      vec2 panDir = normalize(vec2(0.84 + uDrumPan * 0.55 - uRot.y * 1.4, 0.26 + uRot.x * 1.1) + vec2(0.0001));
      vec2 edgeDir = length(grad) > 0.001 ? normalize(grad) : panDir;
      vec2 phaseDir = normalize(mix(panDir, edgeDir, 0.52));
      float presetPhaseScale = uPreset >= 4.5 ? 0.55 : (uPreset >= 3.5 ? 0.75 : 1.0);
      float trueBypass = clamp(uTrueColor, 0.0, 1.0);
      float phaseMag = (0.0006 + phaseEnergy * 0.0088) * presetPhaseScale * prismAllowed * (1.0 - trueBypass);
      vec2 phaseShift = phaseDir * phaseMag * contourWeight;
      vec3 prismRgb = vec3(
        texture2D(uTex, clamp(uvP + phaseShift, 0.0, 1.0)).r,
        baseRgb.g,
        texture2D(uTex, clamp(uvP - phaseShift, 0.0, 1.0)).b
      );
      vec3 prismDiff = abs(prismRgb - baseRgb);
      float effPrismAllow = prismAllowed * (1.0 - trueBypass);
      vec3 rgb = mix(baseRgb, prismRgb, contourWeight * clamp(0.24 + phaseEnergy * 0.64, 0.0, 0.95) * clamp(effPrismAllow, 0.0, 1.0));
      rgb = clamp(rgb + prismDiff * (0.30 + phaseEnergy * 0.72) * contourWeight * effPrismAllow, 0.0, 1.15);

      // Refined Classical Ivory-Gold Specular Rim & Vocal Pearl Breath + Instant Pitch-Height Hammer Focus (disabled in TRUE mode)
      float noteY = 1.0 - uvP.y;
      float pitchBand = exp(-pow((noteY - uInstPitch) * 3.8, 2.0));
      float hammerFocus = uHammer * (0.28 + 0.72 * pitchBand) * contourWeight * stillAtten * (1.0 - trueBypass);
      float classicSheen = (uGenreW.x * (0.14 + uOstinato * 0.34 + uClimax * 0.22) + hammerFocus * (0.55 + uGenreW.x * 0.45)) * contourWeight * stillAtten * (1.0 - trueBypass);
      float vocalPearl = uGenreW.z * (0.08 + uVocal * 0.22 + uSustain * 0.14) * contourWeight * stillAtten * (1.0 - trueBypass);
      vec3 ivoryGold = mix(vec3(1.00, 0.91, 0.74), vec3(0.92, 0.96, 1.00), uInstPitch);
      rgb = clamp(rgb + ivoryGold * classicSheen * 0.42 + vec3(0.95, 0.97, 1.00) * vocalPearl * 0.30, 0.0, 1.16);

      float luma = getLuma(rgb) * texC.a;
      float sat = max(texC.r, max(texC.g, texC.b)) - min(texC.r, min(texC.g, texC.b));
      luma = clamp(luma + (luma - avgNbr) * 0.28, 0.0, 1.0);

      // Clean outer bokeh/studio background cut -> pure OLED black, while preserving dark stripes inside subject
      float structFloor = max(luma, maxNbr * 0.68);
      float darkMask = smoothstep(0.04, 0.13, structFloor + edge * 0.35);
      float bgDist = length(texC.rgb - uBgColor);
      float bokehCut = smoothstep(uBgTol * 0.72, uBgTol * 1.45, bgDist + sat * 0.85 + edge * 0.42);
      // Clean bottom-right corner watermark suppression on studio photos
      float wmMask = 1.0 - smoothstep(0.70, 0.78, uvP.x) * smoothstep(0.84, 0.90, uvP.y) * (1.0 - smoothstep(0.04, 0.16, sat));
      float bgMask = mix(1.0, bokehCut * wmMask, uCutBg);

      // Phase 3.14: Living Acoustic Membrane Contour (wave-modulated boundary reacting to pitch, intensity & silk breath)
      // Phase 3.18: Graceful acoustic membrane undulation (smooth liquid flow, zero rapid twitching)
      vec2 uvC = (uvP - 0.5) * 2.0;
      float theta = atan(uvC.y, uvC.x);
      float waveBreath = sin(theta * 2.0 + uTime * 0.42 + uBeatClock * 0.32) * (0.012 + uSilk * 0.022);
      float waveBass = sin(theta * 3.0 - uBeatClock * 0.78 - uTime * 0.35) * (uBass * 0.032 + uWaveAmp * 0.026 + uClimax * 0.018);
      float waveMid = sin(theta * 5.0 + uBeatClock * 1.15 + uPitch * 3.8) * (uVocal * 0.022 + uMid * 0.016);
      float hiLobes = 8.0 + floor(uPitch * 4.0);
      float waveHigh = sin(theta * hiLobes - uBeatClock * 1.9 - uTime * 1.1) * (uTreble * 0.012 + uPluck * 0.018);
      float contourWave = (waveBreath + waveBass + waveMid + waveHigh) * (1.0 - trueBypass);
      vec2 q = abs(uvC) - vec2(mix(0.79, 0.94, trueBypass) + contourWave);
      float boxDist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
      float aaUv = clamp(1.45 / max(180.0, uViewportH * 0.68), 0.0014, 0.0075);
      float edgeFeather = mix(mix(0.16, 0.34, clamp(uClimax * 0.62 + uSilk * 0.44 + uOnset * 0.34, 0.0, 1.0)), max(0.022, aaUv * 4.2), trueBypass);
      float softFrameFade = 1.0 - smoothstep(0.01 - aaUv, edgeFeather + aaUv, boxDist);
      float uvBorderAA = smoothstep(0.0, aaUv * 1.4, min(min(uvP.x, 1.0 - uvP.x), min(uvP.y, 1.0 - uvP.y)));
      softFrameFade *= uvBorderAA;

      float diag = dot(p, vec2(0.58, 0.81)) * 0.22 + 0.22;
      float transMask = uTransition > 0.99 ? 1.0 : smoothstep(0.38 + diag, 0.82 + diag, uTransition);

      // Phase 3.28: ZERO legacy center-out shockRing on album artwork
      vec3 norm = normalize(vec3(-grad * 5.0, 0.66));
      vec3 lDir = normalize(vec3(0.45 - uRot.y * 1.6, 0.55 + uRot.x * 1.6, 0.72));
      float glint = pow(max(dot(norm, lDir), 0.0), 18.0) * (0.26 + edge * 1.25)
        + (uOnset + uPluck * 0.72) * edge * (uMotion > 1.5 ? 0.30 : 0.44);

      vec3 styledGraded = gradeGem(rgb, luma, p, edge, glint);
      float vocalGlow = uMotion < 0.5
        ? (0.92 + uMid * 0.22 + uDyn * 0.16)
        : (uMotion < 1.5 ? (0.88 + uMid * 0.30 + uDyn * 0.20) : (0.90 + uMid * 0.20));
      styledGraded *= vocalGlow;
      float stria = 0.988 + 0.012 * sin(uvP.y * 240.0 + uvP.x * 16.0);
      styledGraded *= stria;
      // TRUE mode: 1:1 faithful original color with gentle anti-blowout highlight protection
      vec3 trueRgb = baseRgb;
      float truePeak = max(trueRgb.r, max(trueRgb.g, trueRgb.b));
      if (truePeak > 0.86) {
        float rolled = 0.86 + (truePeak - 0.86) / (1.0 + (truePeak - 0.86) * 2.2);
        trueRgb *= rolled / max(0.0001, truePeak);
      }
      vec3 graded = mix(styledGraded, trueRgb, trueBypass);

      float effDarkMask = mix(darkMask, 1.0, trueBypass * (1.0 - uCutBg));
      float solidCore = smoothstep(0.06, 0.35, softFrameFade) * effDarkMask * bgMask * transMask;
      float alpha = effDarkMask * bgMask * softFrameFade * transMask * mix((0.68 + luma * 0.26 + edge * 0.14) * (0.62 + uLum * 0.48), 0.985, trueBypass);
      alpha = clamp(max(alpha, solidCore * 0.96), 0.0, 0.985);
      return vec4(graded * alpha, alpha);
    }

    // Phase 3.48: Distance-dependent roughness blur (razor-sharp at base, softly diffused into polished obsidian depth)
    vec4 evalReflection(vec2 p, vec2 tiltShift, float blurAmt) {
      float spanX = uTexAspect >= 1.0 ? 0.82 : 0.82 * uTexAspect;
      float spanY = uTexAspect >= 1.0 ? 0.82 / uTexAspect : 0.82;
      vec2 uv = vec2(p.x / (2.0 * spanX) + 0.5, 0.5 - p.y / (2.0 * spanY)) + tiltShift * 0.22;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);

      vec4 texC = texture2D(uTex, uv);
      if (blurAmt > 0.04) {
        vec2 bOff = vec2(blurAmt * 0.015, blurAmt * 0.020);
        texC = texC * 0.36
          + texture2D(uTex, clamp(uv + vec2(bOff.x, 0.0), 0.0, 1.0)) * 0.16
          + texture2D(uTex, clamp(uv - vec2(bOff.x, 0.0), 0.0, 1.0)) * 0.16
          + texture2D(uTex, clamp(uv + vec2(0.0, bOff.y), 0.0, 1.0)) * 0.16
          + texture2D(uTex, clamp(uv - vec2(0.0, bOff.y), 0.0, 1.0)) * 0.16;
      }
      float reflTrueBypass = clamp(uTrueColor, 0.0, 1.0);
      float reflPrismAllow = clamp(uGenreW.y * 1.0 + uGenreW.w * 1.15, 0.0, 1.15) * (1.0 - reflTrueBypass);
      float reflPhaseMag = (0.0005 + (uBass * 0.38 + uDrumHit * 0.55 + uKick * 0.42 + uClimax * 0.30) * 0.0075) * (1.0 - uModeW.z * 0.85) * reflPrismAllow;
      vec2 reflShift = vec2(reflPhaseMag, reflPhaseMag * 0.35);
      vec3 reflPrism = vec3(
        texture2D(uTex, clamp(uv + reflShift, 0.0, 1.0)).r,
        texC.g,
        texture2D(uTex, clamp(uv - reflShift, 0.0, 1.0)).b
      );
      float reflEdge = clamp(length(reflPrism - texC.rgb) * 2.8, 0.0, 1.0);
      vec3 reflRgb = mix(texC.rgb, reflPrism, smoothstep(0.06, 0.38, reflEdge) * 0.82);
      float luma = getLuma(reflRgb) * texC.a;
      float sat = max(texC.r, max(texC.g, texC.b)) - min(texC.r, min(texC.g, texC.b));
      float darkMask = smoothstep(0.05, 0.16, luma);
      float bgDist = length(texC.rgb - uBgColor);
      float bgMask = mix(1.0, smoothstep(uBgTol * 0.72, uBgTol * 1.45, bgDist + sat * 0.85), uCutBg);
      vec2 uvRC = (uv - 0.5) * 2.0;
      float rTheta = atan(uvRC.y, uvRC.x);
      float rWave = (sin(rTheta * 3.0 - uTime * 1.45) * (uBass * 0.036) + sin(rTheta * 2.0 + uTime * 0.65) * (0.012 + uSilk * 0.018)) * (1.0 - reflTrueBypass);
      vec2 q = abs(uvRC) - vec2(mix(0.80, 0.94, reflTrueBypass) + rWave);
      float softFrameFade = 1.0 - smoothstep(0.01, mix(0.22, 0.05, reflTrueBypass), length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));

      vec3 styledRefl = gradeGem(reflRgb, luma, p, reflEdge * 0.45, 0.0) * (uPreset >= 2.5 ? 0.94 : 0.84);
      vec3 graded = mix(styledRefl, texC.rgb * 0.82, reflTrueBypass);
      float lowPitchBoost = 1.0 + max(0.0, 0.55 - uPitch) * 0.55;
      float reflGain = (uPreset >= 2.5 ? 0.52 : 0.42) * lowPitchBoost;
      float alpha = darkMask * bgMask * softFrameFade * (0.34 + luma * 0.34) * (0.48 + uLum * 0.62) * reflGain;
      return vec4(graded * alpha, alpha);
    }

    void main() {
      vec2 world = vNdc;
      if (uAspect > 1.0) world.x *= uAspect;
      else world.y /= uAspect;

      // Phase 3.22: Morphable PULSE visceral kick scale | ORBIT calm grounded | STILL 100% motionless
      float pulseScale = uKick * 0.054 + uKickFlare * 0.046 + uBass * 0.026 + uClimax * 0.032;
      float orbitScale = uClimax * 0.012 + uStageLight * 0.004;
      float scaleBreath = pulseScale * uModeW.x + orbitScale * uModeW.y;
      // Phase 3.40: Landscape tablet framing boost (fills tall vertical viewport gracefully at 1.00x zoom)
      float landScaleBoost = (uAspect > 1.15) ? mix(1.0, 1.24, smoothstep(1.15, 1.50, uAspect)) : 1.0;
      float inhaleBreath = -uInhale * 0.030 * (1.0 - uModeW.z);
      float songScaleBreath = (uSongRange - 0.45) * 0.075 * (1.0 - uModeW.z);
      float scale = (1.65 / (2.35 / max(0.45, uZoom))) * landScaleBoost * (1.0 + scaleBreath + inhaleBreath + songScaleBreath);
      vec2 p = world / scale;
      // Phase 3.14: Multi-layer parallax shift (main specimen glides softly; mirror floor stays strictly horizontal)
      vec2 tiltShift = vec2(-uRot.y, uRot.x) * (0.072 + uBass * (uMotion > 1.5 ? 0.006 : 0.018) + uClimax * 0.014);
      vec2 specimenPan = vec2(-uRot.y * 0.14, uRot.x * 0.08);

      float spanX = uTexAspect >= 1.0 ? 0.82 : 0.82 * uTexAspect;
      float spanY = uTexAspect >= 1.0 ? 0.82 / uTexAspect : 0.82;
      float baseY = -spanY + 0.08;

      // Phase 3.38: Bounding-box early discard for wide/tablet landscape margins (zero visual change, 30-50% fillrate savings)
      if (abs(p.x) > max(spanX + 0.36, 1.24) || p.y > spanY + 0.38 || p.y < baseY - 0.94) discard;

      // Phase 3.19: Low-frequency acoustic heat-haze refraction around specimen perimeter (keeps core crisp)
      vec2 sp = p - vec2(0.0, 0.08) + specimenPan;
      float spRad = length(sp);
      // Phase 3.45: Toggleable Jacket Physics — 0: LOCK (100% crisp) | 1: WAVE (smooth phase swell) | 2: LIVE (concert tremor)
      float isJktLive = step(1.5, uJktWaveMode);
      float isJktWave = step(0.5, uJktWaveMode) * (1.0 - isJktLive);
      float styledOpen = 1.0 - uTrueColor;
      float hazeMask = smoothstep(0.42, 0.88, spRad) * uHeatHaze * styledOpen * isJktLive;
      vec2 hazeDisp = vec2(
        sin(sp.y * 16.0 - uTime * 7.2 + uOrbitPhase * 2.0),
        cos(sp.x * 15.0 + uTime * 6.4 - uOrbitPhase * 1.7)
      ) * 0.0034 * hazeMask;
      float rimWaveMask = smoothstep(0.48, 0.94, spRad) * uWaveUndulate * styledOpen;
      float rimK = mix(5.5, 9.5, uWaveFreq);
      vec2 smoothWaveDisp = vec2(
        sin(spRad * rimK - uUndulPhase + sp.y * 2.2),
        cos(spRad * rimK - uUndulPhase * 0.92 - sp.x * 2.2)
      ) * 0.0018 * rimWaveMask * isJktWave;
      vec2 liveTremorDisp = vec2(
        sin(spRad * 16.0 - uUndulPhase * 2.2 + sp.y * 5.0),
        cos(spRad * 15.0 - uUndulPhase * 2.0 - sp.x * 5.0)
      ) * 0.0038 * rimWaveMask * isJktLive;
      vec4 mainCol = evalSpecimen(sp + hazeDisp + smoothWaveDisp + liveTremorDisp, tiltShift, 0.0);

      vec4 reflCol = vec4(0.0);
      if (p.y < baseY && p.y > baseY - 0.88) {
        float dist = baseY - p.y;
        float drumDist = abs(p.x - uDrumPan * 0.72);
        float drumRipple = sin(dist * 68.0 - uTime * 3.8 + drumDist * 10.0) * exp(-drumDist * 2.2) * uDrumHit * 0.0055;
        float silkRipple = sin(dist * 42.0 - uTime * 0.85) * 0.0016 * uSilk;
        float hazeRipple = sin(dist * 92.0 - uTime * 8.5) * uHeatHaze * 0.0024;
        float lowSwell = sin(dist * 28.0 - uTime * 2.2) * uLowBass * 0.0038;
        float zcrShimmer = sin(dist * 145.0 + p.x * 24.0 - uTime * 11.0) * uZcr * 0.0012 * exp(-dist * 3.5);
        float mirrorWave = sin(dist * mix(26.0, 48.0, uWaveFreq) + p.x * (3.8 + uWindX * 2.0) - uUndulPhase * 1.15) * uWaveUndulate * 0.0048 * smoothstep(0.0, 0.14, dist);
        float ripple = sin(dist * 78.0 + uTime * 1.2) * 0.0014 * (1.0 + uBass * 0.8) + drumRipple + silkRipple + hazeRipple + lowSwell + zcrShimmer + mirrorWave;
        // Floor stays horizontal; reflected image shifts naturally with camera parallax along floor depth
        float floorParallaxX = specimenPan.x - uRot.y * dist * 0.28;
        vec2 rp = vec2(p.x + floorParallaxX + ripple, baseY + dist * 1.12 - 0.08);
        // Phase 3.45.2: Strict zero-reaching vertical melt + gentle depth-corner feathering into OLED void
        float depthFrac = clamp(dist / 0.86, 0.0, 1.0);
        float reflFadeV = exp(-dist * mix(4.2, 3.0, uAfterglow)) * pow(1.0 - smoothstep(0.0, 0.86, dist), 2.0);
        float reflEdgeFade = 1.0 - smoothstep(spanX * mix(1.06, 0.72, depthFrac), spanX * mix(1.16, 1.02, depthFrac), abs(p.x + floorParallaxX));
        reflCol = evalReflection(rp, vec2(tiltShift.x * 0.35, 0.0), depthFrac) * (reflFadeV * reflEdgeFade);
      }

      // Obsidian horizon sheen + Restored Live Sub-Bass Mirror Floor Pulse (active in both Styled & TRUE modes)
      float drumSpot = exp(-pow((p.x - uDrumPan * 0.75) * 2.2, 2.0)) * (uDrumHit * uClimax + uKickFlare * 0.95);
      float floorDist = max(0.0, baseY - p.y);
      float subFloorGlow = (p.y < baseY)
        ? exp(-floorDist * mix(6.5, 5.2, uHarmonicTension)) * (1.0 - smoothstep(0.0, 0.86, floorDist)) * smoothstep(1.20, 0.10, abs(p.x)) * (uKickFlare * 0.30 + uLowBass * 0.14 + uBass * 0.08 + uAfterglow * 0.08 + uChromaFlux * 0.10) * (0.75 + 0.35 * uRolloff)
        : 0.0;
      float horizon = exp(-abs(p.y - baseY) * 115.0) * smoothstep(1.18, 0.12, abs(p.x)) * (0.10 + uBass * 0.10 + uKickFlare * 0.52 + uBeatPulse * 0.16 * (1.0 - uModeW.z) + uChromaFlux * 0.14 + drumSpot * 0.30) * (1.0 - uVacuumFreeze * 0.72)
        + subFloorGlow * (1.0 - uVacuumFreeze * 0.65);
      vec3 hCol = (uPreset < 0.5) ? vec3(0.95, 0.62, 0.28) : (uPreset < 1.5 ? vec3(0.45, 0.82, 0.90) : (uPreset < 2.5 ? vec3(0.88, 0.86, 0.82) : uAuraColor));
      vec3 spaceHue = mix((uPreset >= 2.5) ? uAuraColor : hCol, uCompColor, uCompMode);
      // Spectral Color Temperature Shift (warm bass <-> cool crystal treble)
      vec3 tempTint = mix(vec3(1.10, 0.95, 0.84), vec3(0.88, 0.98, 1.14), clamp(uColorTemp * 0.5 + 0.5, 0.0, 1.0));
      spaceHue *= tempTint;
      // Phase 3.47: Graceful harmonic color-veil bloom on chord transitions (floor & horizon only; TRUE jacket untouched)
      spaceHue = mix(spaceHue, spaceHue.gbr * 0.45 + spaceHue * 0.55, uChromaFlux * 0.38);

      // Phase 3.29 + 3.35: Soft-knee highlight protection & TRUE 1:1 no-blowout bypass
      float eyeCare = uPreset >= 4.5 ? 0.58 : (uPreset >= 3.5 ? 0.82 : 1.0);
      float stageGain = mix(mix(0.86, 0.86 + 0.22 * eyeCare, uStageLight) + (uKickFlare * 0.08 + (uTonality - 0.5) * 0.05) * eyeCare, 1.0, uTrueColor);
      mainCol.rgb *= stageGain;
      // Phase 3.48: Optical glass diagonal specular sheen on tilt / chord bloom (Styled mode only; TRUE 100% bypassed)
      float glassPos = (sp.x * 0.72 + sp.y * 0.69) + uRot.y * 0.65 - uRot.x * 0.42 - sin(uUndulPhase * 0.25) * 0.18;
      float glassBand = exp(-pow(glassPos * 4.8, 2.0)) * smoothstep(0.95, 0.35, spRad);
      float glassEnergy = (0.024 + abs(uRot.x) * 0.14 + abs(uRot.y) * 0.14 + uChromaFlux * 0.065 + uKickFlare * 0.042) * (1.0 - uTrueColor) * eyeCare;
      mainCol.rgb += vec3(0.96, 0.98, 1.0) * glassBand * min(0.105, glassEnergy) * mainCol.a;
      vec3 softMain = mainCol.rgb / (1.0 + max(vec3(0.0), mainCol.rgb - 0.70) * 0.68);
      mainCol.rgb = mix(softMain, min(mainCol.rgb, vec3(0.96)), uTrueColor);
      reflCol.rgb *= mix(mix(0.76, 0.76 + 0.32 * eyeCare, uStageLight) + uKickFlare * 0.18, 0.78, uTrueColor);

      // Phase 3.21: ZERO shader fog/smudge — pure #030304 OLED jet-black void (only specimen + obsidian mirror + crisp stardust)
      vec4 outCol = mainCol + reflCol * (1.0 - mainCol.a);
      outCol.rgb += spaceHue * horizon;
      outCol.a = clamp(outCol.a + horizon * 0.85, 0.0, 1.0);

      if (outCol.a <= 0.002) discard;
      gl_FragColor = outCol;
    }
  `;
