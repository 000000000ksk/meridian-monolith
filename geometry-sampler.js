'use strict';
  /* =========================================================================
   * 5. Crystal Geometry & Clean Outer-Ring Background Analysis
   * ========================================================================= */
  const bufPosFrom = new Float32Array(MAX_POINTS * 3);
  const bufPosTo = new Float32Array(MAX_POINTS * 3);
  const bufColFrom = new Float32Array(MAX_POINTS * 4);
  const bufColTo = new Float32Array(MAX_POINTS * 4);
  const bufMeta = new Float32Array(MAX_POINTS * 4);
  const bufNormal = new Float32Array(MAX_POINTS * 3);
  let activePointCount = 0;

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function buildProceduralCrystalCanvas() {
    const sz = 512;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    g.fillStyle = '#000000';
    g.fillRect(0, 0, sz, sz);

    const drawSpire = (cx, baseY, w, h, tilt) => {
      g.save();
      g.translate(cx, baseY);
      g.rotate(tilt);

      const tipY = -h;
      const shoulderY = -h * 0.72;
      const hw = w * 0.5;

      // Deep shadowed left face
      const gradL = g.createLinearGradient(-hw, shoulderY, 0, 0);
      gradL.addColorStop(0, 'rgba(65, 92, 118, 0.88)');
      gradL.addColorStop(0.55, 'rgba(22, 34, 48, 0.85)');
      gradL.addColorStop(1, 'rgba(10, 14, 20, 0.45)');
      g.fillStyle = gradL;
      g.beginPath();
      g.moveTo(0, tipY); g.lineTo(-hw, shoulderY); g.lineTo(-hw * 0.92, 0); g.lineTo(0, 0);
      g.closePath(); g.fill();

      // Internally glowing right face
      const gradR = g.createLinearGradient(0, tipY, hw, 0);
      gradR.addColorStop(0, 'rgba(220, 232, 244, 0.94)');
      gradR.addColorStop(0.38, 'rgba(116, 142, 164, 0.88)');
      gradR.addColorStop(1, 'rgba(24, 34, 46, 0.52)');
      g.fillStyle = gradR;
      g.beginPath();
      g.moveTo(0, tipY); g.lineTo(hw, shoulderY); g.lineTo(hw * 0.92, 0); g.lineTo(0, 0);
      g.closePath(); g.fill();

      // Diagonal internal cleavage veins
      g.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-hw * 0.78, shoulderY * 0.55); g.lineTo(hw * 0.62, shoulderY * 0.25);
      g.moveTo(-hw * 0.40, shoulderY * 0.80); g.lineTo(hw * 0.78, shoulderY * 0.48);
      g.stroke();

      // Fine growth striations
      g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      g.lineWidth = 0.7;
      for (let y = shoulderY; y < -16; y += 12) {
        g.beginPath(); g.moveTo(-hw * 0.84, y); g.lineTo(hw * 0.84, y + 2); g.stroke();
      }

      // Single crisp specular ridge
      const ridgeGrad = g.createLinearGradient(0, tipY, 0, 0);
      ridgeGrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
      ridgeGrad.addColorStop(0.35, 'rgba(200, 218, 232, 0.72)');
      ridgeGrad.addColorStop(1, 'rgba(60, 72, 86, 0.10)');
      g.strokeStyle = ridgeGrad;
      g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(0, tipY); g.lineTo(0, -10); g.stroke();

      g.restore();
    };

    drawSpire(172, 428, 88, 224, -0.22);
    drawSpire(344, 432, 94, 246, 0.20);
    drawSpire(256, 444, 148, 378, 0.02);
    drawSpire(288, 446, 76, 178, 0.10);
    return c;
  }

  const SPIRES = [
    { cx: 0.00, cy: -0.02, cz: 0.02, rx: 0.24, ry: 0.74, rz: 0.22, tilt: 0.02, w: 0.46 },
    { cx: -0.25, cy: -0.18, cz: 0.08, rx: 0.14, ry: 0.46, rz: 0.14, tilt: -0.17, w: 0.20 },
    { cx: 0.24, cy: -0.16, cz: -0.05, rx: 0.15, ry: 0.50, rz: 0.15, tilt: 0.15, w: 0.20 },
    { cx: 0.07, cy: -0.26, cz: 0.17, rx: 0.12, ry: 0.35, rz: 0.12, tilt: 0.07, w: 0.14 }
  ];

  function writeProceduralRange(startIdx, endIdx, totalCount) {
    const ambientThreshold = Math.floor(totalCount * 0.96);
    for (let i = startIdx; i < endIdx; i++) {
      const i3 = i * 3, i4 = i * 4;
      const seed = hash1(i + 1.37);
      const r1 = hash1(i * 1.91 + 7.1);
      const r2 = hash1(i * 2.73 + 13.3);
      const r3 = hash1(i * 3.17 + 29.7);

      let x, y, z, edge, luma, layer, size, nx, ny, nz;
      let cr, cg, cb;

      if (i >= ambientThreshold) {
        const ang = r1 * Math.PI * 2;
        const rad = 0.30 + Math.sqrt(r2) * 0.58;
        x = Math.cos(ang) * rad * 0.78;
        y = (r3 - 0.5) * 1.48;
        z = (hash1(i * 4.3) - 0.5) * 0.68;
        edge = 0.14; luma = 0.34 + seed * 0.32; layer = 3.0; size = 0.64 + seed * 0.34;
        nx = Math.cos(ang); ny = 0.28; nz = Math.sin(ang);
        cr = 0.72; cg = 0.72; cb = 0.72;
      } else {
        let acc = 0, sp = SPIRES[0];
        for (let s = 0; s < SPIRES.length; s++) {
          acc += SPIRES[s].w;
          if (r1 <= acc) { sp = SPIRES[s]; break; }
        }
        const h = r2;
        const tipTaper = h > 0.72 ? Math.max(0.01, 1.0 - (h - 0.72) / 0.28) : 1.0;
        const facetIdx = Math.floor(r3 * 6);
        const facetFrac = (r3 * 6) - facetIdx;
        const a0 = (facetIdx / 6) * Math.PI * 2 + 0.25;
        const a1 = ((facetIdx + 1) / 6) * Math.PI * 2 + 0.25;

        const isFracture = hash1(i * 5.13) < 0.24;
        const radialFill = isFracture ? (0.10 + hash1(i * 6.7) * 0.88) : (0.92 + hash1(i * 6.7) * 0.08);
        const lx = (Math.cos(a0) * (1 - facetFrac) + Math.cos(a1) * facetFrac) * sp.rx * tipTaper * radialFill;
        const lz = (Math.sin(a0) * (1 - facetFrac) + Math.sin(a1) * facetFrac) * sp.rz * tipTaper * radialFill;
        let ly = (h - 0.5) * sp.ry * 2.0;

        if (isFracture) {
          ly = (lx * 1.42 + lz * 0.68) + (hash1(i * 7.9) - 0.5) * 0.44;
          ly = Math.max(-sp.ry * 0.88, Math.min(sp.ry * 0.76, ly));
        }

        const ct = Math.cos(sp.tilt), st = Math.sin(sp.tilt);
        x = sp.cx + lx * ct - ly * st;
        y = sp.cy + lx * st + ly * ct;
        z = sp.cz + lz;

        const ridgeDist = Math.min(facetFrac, 1.0 - facetFrac);
        const isRidge = ridgeDist < 0.055 || Math.abs(h - 0.72) < 0.02 || isFracture;
        edge = isRidge ? (0.72 + seed * 0.28) : (0.06 + (1.0 - ridgeDist * 2.0) * 0.22);

        const band = Math.sin(y * 7.2 + x * 4.5 + z * 3.0) * 0.5 + 0.5;
        cr = 0.20 + band * 0.34; cg = 0.56 + (1.0 - band) * 0.30; cb = 0.72 + band * 0.24;
        luma = Math.min(1.0, 0.24 + edge * 0.58 + (isFracture ? 0.22 : 0.0));

        const lp = hash1(i * 9.31);
        if ((edge > 0.68 || isFracture) && lp < 0.09) { layer = 2.0; size = 1.35 + seed * 0.8; }
        else if (lp < 0.78) { layer = 0.0; size = 0.64 + seed * 0.34; }
        else { layer = 1.0; size = 0.92 + seed * 0.50; }

        const fa = (a0 + a1) * 0.5;
        nx = Math.cos(fa); ny = h > 0.72 ? 0.55 : 0.12; nz = Math.sin(fa);
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen; ny /= nLen; nz /= nLen;
      }

      bufPosTo[i3] = x; bufPosTo[i3 + 1] = y; bufPosTo[i3 + 2] = z;
      bufPosFrom[i3] = x; bufPosFrom[i3 + 1] = y; bufPosFrom[i3 + 2] = z;
      bufColTo[i4] = cr; bufColTo[i4 + 1] = cg; bufColTo[i4 + 2] = cb; bufColTo[i4 + 3] = luma;
      bufColFrom[i4] = cr; bufColFrom[i4 + 1] = cg; bufColFrom[i4 + 2] = cb; bufColFrom[i4 + 3] = luma;
      bufMeta[i4] = edge; bufMeta[i4 + 1] = layer; bufMeta[i4 + 2] = size; bufMeta[i4 + 3] = seed;
      bufNormal[i3] = nx; bufNormal[i3 + 1] = ny; bufNormal[i3 + 2] = nz;
    }
  }

  function startProgressiveProceduralCrystal(targetCount, immediateCount) {
    state.buildMode = 'procedural';
    state.buildTargetCount = targetCount;
    const first = Math.min(targetCount, immediateCount);
    writeProceduralRange(0, first, targetCount);
    activePointCount = first;
    state.buildCursor = first;
    state.transition = 1.0;
    uploadPointsRange(0, first);
  }

  // Reusable TypedArray pools eliminate GC stalls on track switching
  const MAX_SAMPLE_PIXELS = 512 * 512;
  const poolX = new Uint16Array(MAX_SAMPLE_PIXELS);
  const poolY = new Uint16Array(MAX_SAMPLE_PIXELS);
  const poolEdge = new Float32Array(MAX_SAMPLE_PIXELS);
  const poolAng = new Float32Array(MAX_SAMPLE_PIXELS);
  const poolW = new Float32Array(MAX_SAMPLE_PIXELS);
  let imgJob = null;

  function writeImageRange(startIdx, endIdx) {
    if (!imgJob) return;
    const { w, h, data, lumaMap, candLen, totalW, spanX, spanY, bodyCount } = imgJob;
    const phi = 0.61803398875;

    for (let i = startIdx; i < endIdx; i++) {
      const i3 = i * 3, i4 = i * 4;
      const seed = hash1(i + 2.71);

      if (i >= bodyCount) {
        const r1 = hash1(i * 1.73 + 5.1), r2 = hash1(i * 2.41 + 11.7), r3 = hash1(i * 3.89 + 19.3);
        const ang = r1 * Math.PI * 2;
        const rad = 0.40 + Math.sqrt(r2) * 0.50;
        bufPosTo[i3] = Math.cos(ang) * rad * Math.max(spanX, 0.52);
        bufPosTo[i3 + 1] = Math.sin(ang) * rad * Math.max(spanY, 0.52) + 0.08;
        bufPosTo[i3 + 2] = (r3 - 0.5) * 0.60;
        bufColTo[i4] = 0.68; bufColTo[i4 + 1] = 0.68; bufColTo[i4 + 2] = 0.68; bufColTo[i4 + 3] = 0.24 + seed * 0.16;
        bufMeta[i4] = 0.10; bufMeta[i4 + 1] = 3.0; bufMeta[i4 + 2] = 0.48 + seed * 0.24; bufMeta[i4 + 3] = seed;
        bufNormal[i3] = Math.cos(ang); bufNormal[i3 + 1] = Math.sin(ang); bufNormal[i3 + 2] = 0.35;
        continue;
      }

      const u = ((i + hash1(i * 1.37)) / bodyCount) * totalW;
      let lo = 0, hi = candLen - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (poolW[mid] < u) lo = mid + 1;
        else hi = mid;
      }

      const px = poolX[lo], py = poolY[lo], edge = poolEdge[lo], ang = poolAng[lo];
      const isSharp = edge > 0.24;
      // Tight contour locking on sharp edges (0.05px normal jitter), clean low-haze frost on flat planes
      const jA = (hash1(i * 3.11) - 0.5) * (isSharp ? 0.42 : 0.60);
      const jB = (hash1(i * 5.77) - 0.5) * (isSharp ? 0.05 : 0.48);
      const tx = -Math.sin(ang), ty = Math.cos(ang);
      const gx = Math.cos(ang), gy = Math.sin(ang);

      const nxCoord = ((px + tx * jA + gx * jB) / w - 0.5) * 2.0 * spanX;
      const nyCoord = (0.5 - (py + ty * jA + gy * jB) / h) * 2.0 * spanY + 0.08;

      const p4 = (py * w + px) * 4;
      const r = data[p4] / 255, g = data[p4 + 1] / 255, b = data[p4 + 2] / 255;
      const luma = lumaMap[py * w + px];

      const distCenter = Math.hypot(nxCoord / (spanX || 1), (nyCoord - 0.08) / (spanY || 1));
      const centerWeight = Math.max(0.24, 1.0 - distCenter * 0.52);
      const cleavageStep = Math.sin(nxCoord * 4.5 + nyCoord * 6.2) * 0.055;
      const z = (0.08 + Math.pow(luma, 0.76) * 0.20 + edge * 0.19) * centerWeight + cleavageStep - 0.12 + (seed - 0.5) * 0.016;

      const lp = ((i * phi) % 1);
      let layer, size;
      if ((edge > 0.54 || luma > 0.86) && lp < 0.06) { layer = 2.0; size = 1.12 + seed * 0.58; }
      else if (isSharp) { layer = 1.0; size = 0.48 + seed * 0.24; }
      else { layer = 0.0; size = 0.34 + seed * 0.18; }

      const nX = gx * 0.62 + (hash1(i * 7.13) - 0.5) * 0.72;
      const nY = -gy * 0.62 + (hash1(i * 8.27) - 0.5) * 0.72;
      const nZ = 0.70 + hash1(i * 9.41) * 0.42;
      const nLen = Math.hypot(nX, nY, nZ) || 1;

      bufPosTo[i3] = nxCoord; bufPosTo[i3 + 1] = nyCoord; bufPosTo[i3 + 2] = z;
      bufColTo[i4] = r; bufColTo[i4 + 1] = g; bufColTo[i4 + 2] = b; bufColTo[i4 + 3] = luma;
      bufMeta[i4] = edge; bufMeta[i4 + 1] = layer; bufMeta[i4 + 2] = size; bufMeta[i4 + 3] = seed;
      bufNormal[i3] = nX / nLen; bufNormal[i3 + 1] = nY / nLen; bufNormal[i3 + 2] = nZ / nLen;
    }
  }

  function stepProgressiveBuild() {
    if (state.buildCursor >= state.buildTargetCount) return;
    if (state.buildMode === 'procedural') {
      const start = state.buildCursor;
      const end = Math.min(state.buildTargetCount, start + 18000);
      writeProceduralRange(start, end, state.buildTargetCount);
      activePointCount = end;
      state.buildCursor = end;
      uploadPointsRange(start, end);
    } else if (state.buildMode === 'image' && imgJob) {
      const start = state.buildCursor;
      const end = Math.min(state.buildTargetCount, start + 22000);
      writeImageRange(start, end);
      activePointCount = Math.max(activePointCount, end);
      state.buildCursor = end;
      uploadPointsRange(start, end);
      if (state.buildCursor >= state.buildTargetCount) {
        state.buildMode = 'none';
        imgJob = null;
      }
    }
  }

  function snapshotCurrentToFrom() {
    const n3 = activePointCount * 3;
    const n4 = activePointCount * 4;
    bufPosFrom.set(bufPosTo.subarray(0, n3));
    bufColFrom.set(bufColTo.subarray(0, n4));
  }

  function sampleImageToHybrid(imgSource, count) {
    snapshotCurrentToFrom();

    const iw = imgSource.naturalWidth || imgSource.width || 512;
    const ih = imgSource.naturalHeight || imgSource.height || 512;
    state.texAspect = iw / ih;

    // Phase 3.38: Quality-aware high-res texture cap (ECO 1024 / BAL 2048 / ULTRA up to 4096)
    const qpTex = (typeof getActiveQualityProfile === 'function') ? getActiveQualityProfile() : { texMax: 2048, scanDim: 512 };
    const texMax = gl ? Math.min(qpTex.texMax, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 1024) : 1024;
    const tScale = Math.min(1, texMax / Math.max(iw, ih));
    const tw = Math.max(16, Math.round(iw * tScale));
    const th = Math.max(16, Math.round(ih * tScale));
    const texCanvas = document.createElement('canvas');
    texCanvas.width = tw;
    texCanvas.height = th;
    texCanvas.getContext('2d').drawImage(imgSource, 0, 0, tw, th);
    state.texW = tw;
    state.texH = th;
    uploadReliefTexture(texCanvas);

    // Quality-aware TypedArray scan for Pass 2 contour-focused crystal grains (512px or 768px ULTRA)
    const maxDim = qpTex.scanDim || 512;
    const scale = Math.min(1, maxDim / Math.max(iw, ih));
    const w = Math.max(16, Math.round(iw * scale));
    const h = Math.max(16, Math.round(ih * scale));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx2d = off.getContext('2d', { willReadFrequently: true });
    ctx2d.drawImage(imgSource, 0, 0, w, h);
    const data = ctx2d.getImageData(0, 0, w, h).data;

    let sumR = 0, sumG = 0, sumB = 0, countB = 0;
    const borderSamples = [];
    const step = Math.max(2, Math.floor(Math.min(w, h) / 28));
    for (let x = 0; x < w; x += step) {
      for (const y of [2, Math.min(h - 1, 8)]) {
        const p = (y * w + x) * 4;
        if (data[p + 3] > 30) {
          const r = data[p] / 255, g = data[p + 1] / 255, b = data[p + 2] / 255;
          sumR += r; sumG += g; sumB += b; countB++;
          borderSamples.push([r, g, b]);
        }
      }
    }
    for (let y = 0; y < Math.floor(h * 0.72); y += step) {
      for (const x of [2, w - 3]) {
        const p = (y * w + x) * 4;
        if (data[p + 3] > 30) {
          const r = data[p] / 255, g = data[p + 1] / 255, b = data[p + 2] / 255;
          sumR += r; sumG += g; sumB += b; countB++;
          borderSamples.push([r, g, b]);
        }
      }
    }

    const bgR = countB > 0 ? sumR / countB : 0;
    const bgG = countB > 0 ? sumG / countB : 0;
    const bgB = countB > 0 ? sumB / countB : 0;
    let avgDev = 0;
    for (let i = 0; i < borderSamples.length; i++) {
      const s = borderSamples[i];
      avgDev += Math.hypot(s[0] - bgR, s[1] - bgG, s[2] - bgB);
    }
    avgDev = borderSamples.length > 0 ? avgDev / borderSamples.length : 1;

    // Fast saturation-weighted dominant primary color extraction for climax backlight aura
    let aR = 0, aG = 0, aB = 0, aW = 0;
    const aStep = Math.max(4, Math.floor(Math.min(w, h) / 22));
    for (let y = aStep; y < h - aStep; y += aStep) {
      for (let x = aStep; x < w - aStep; x += aStep) {
        const p = (y * w + x) * 4;
        if (data[p + 3] < 40) continue;
        const r = data[p] / 255, g = data[p + 1] / 255, b = data[p + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = mx > 0.01 ? (mx - mn) / mx : 0;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const wt = (sat * sat + 0.04) * (lum > 0.10 && lum < 0.92 ? 1.0 : 0.2);
        aR += r * wt; aG += g * wt; aB += b * wt; aW += wt;
      }
    }
    if (aW > 0.001) {
      let nr = aR / aW, ng = aG / aW, nb = aB / aW;
      const mx = Math.max(nr, ng, nb, 0.001);
      state.auraColor = [nr / mx, ng / mx, nb / mx];
      applyChromaAccentVars();
    }

    state.bgColor = [bgR, bgG, bgB];
    state.bgLuma = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
    state.bgTol = Math.max(0.16, Math.min(0.32, avgDev * 2.1 + 0.12));
    state.hasUniformBg = (avgDev < 0.28);
    const cutBg = state.bgCut && state.hasUniformBg;

    const lumaMap = new Float32Array(w * h);
    for (let i = 0, p = 0; i < lumaMap.length; i++, p += 4) {
      const a = data[p + 3] / 255;
      lumaMap[i] = ((0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255) * a;
    }

    let candLen = 0;
    let totalW = 0;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      const ny = y / h;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const p4 = idx * 4;
        if (data[p4 + 3] < 20) continue;

        const nx = x / w;
        const r = data[p4] / 255, g = data[p4 + 1] / 255, b = data[p4 + 2] / 255;
        const luma = lumaMap[idx];
        const tl = lumaMap[idx - w - 1], tc = lumaMap[idx - w], tr = lumaMap[idx - w + 1];
        const ml = lumaMap[idx - 1],                           mr = lumaMap[idx + 1];
        const bl = lumaMap[idx + w - 1], bc = lumaMap[idx + w], br = lumaMap[idx + w + 1];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const edge = Math.min(1.0, Math.hypot(gx, gy) * 1.25);

        if (luma < 0.08 && edge < 0.12) continue;

        if (cutBg) {
          const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (distBg < state.bgTol && edge < 0.14 && sat < 0.24) continue;
          if ((nx > 0.72 && ny > 0.84) && sat < 0.12) continue;
        }

        // Strongly concentrate grains on crisp structural ridges & reduce broad-plane haze
        const weight = 0.08 + luma * 0.22 + Math.pow(edge, 1.35) * 4.8;
        poolX[candLen] = x;
        poolY[candLen] = y;
        poolEdge[candLen] = edge;
        poolAng[candLen] = Math.atan2(gy, gx);
        totalW += weight;
        poolW[candLen] = totalW;
        candLen++;
      }
    }

    if (candLen < 64) {
      startProgressiveProceduralCrystal(count, 16000);
      return;
    }

    const spanX = state.texAspect >= 1 ? 0.82 : 0.82 * state.texAspect;
    const spanY = state.texAspect >= 1 ? 0.82 / state.texAspect : 0.82;
    const ambientCount = Math.floor(count * 0.02);
    const bodyCount = count - ambientCount;

    imgJob = { w, h, data, lumaMap, candLen, totalW, spanX, spanY, bodyCount };
    state.buildMode = 'image';
    state.buildTargetCount = count;
    const firstChunk = Math.min(count, 24000);
    writeImageRange(0, firstChunk);
    activePointCount = firstChunk;
    state.buildCursor = firstChunk;
    state.transition = 0.0;
    state.transitionStart = performance.now();
    uploadPointsRange(0, firstChunk);
    if (firstChunk >= count) {
      state.buildMode = 'none';
      imgJob = null;
    }
  }

