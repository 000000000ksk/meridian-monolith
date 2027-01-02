'use strict';
  /* =========================================================================
   * 8. UI Sync, Sheet Toggle & Circular atan2 Jog Dial
   * ========================================================================= */
  function applyChromaAccentVars() {
    const s = document.body.style;
    if (state.preset >= 3 && state.auraColor) {
      // Adapt Liquid Glass UI accent from artwork hue (vivid for CHROMA, soft for SILK, warm muted for VELVET)
      const [ar, ag, ab] = state.auraColor;
      const soft = state.preset === 4 ? 0.72 : (state.preset === 5 ? 0.52 : 0.85);
      const lift = state.preset === 4 ? 0.24 : (state.preset === 5 ? 0.22 : 0.15);
      const warmB = state.preset === 5 ? 0.84 : 1.0;
      const r = Math.round(Math.min(255, (ar * soft + lift) * 255));
      const g = Math.round(Math.min(255, (ag * soft + lift) * 255));
      const b = Math.round(Math.min(255, (ab * soft + lift) * 255 * warmB));
      const br = Math.round(r * 0.28 + 255 * 0.72);
      const bg = Math.round(g * 0.28 + 255 * 0.72);
      const bb = Math.round(b * 0.28 + 255 * 0.72);
      s.setProperty('--accent', `rgb(${r}, ${g}, ${b})`);
      s.setProperty('--accent-bright', `rgb(${br}, ${bg}, ${bb})`);
      s.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.36)`);
      s.setProperty('--caustic', `rgba(${r}, ${g}, ${b}, 0.18)`);
    } else {
      s.removeProperty('--accent');
      s.removeProperty('--accent-bright');
      s.removeProperty('--accent-soft');
      s.removeProperty('--caustic');
    }
  }

  let autoHideTimer = null;
  function scheduleUiAutoHide() {
    if (autoHideTimer) clearTimeout(autoHideTimer);
    if (!state.playerVisible || state.sheetOpen || state.isDraggingDial) return;
    autoHideTimer = setTimeout(() => {
      if (state.playerVisible && !state.sheetOpen && !state.isDraggingDial) {
        setPlayerVisibility(false);
      }
    }, 6000);
  }

  function setPlayerVisibility(visible) {
    state.playerVisible = visible;
    playerAnchor.classList.toggle('is-hidden', !visible);
    if (!visible) {
      setSheetOpen(false);
      toastEl.classList.remove('is-visible');
      if (autoHideTimer) { clearTimeout(autoHideTimer); autoHideTimer = null; }
    } else {
      scheduleUiAutoHide();
    }
  }

  function syncUIState() {
    document.body.setAttribute('data-preset', String(state.preset));
    applyChromaAccentVars();
    tierText.textContent = (TIERS[state.tierIdx] / 1000) + 'K';
    motionText.textContent = MOTION_MODES[state.motionMode];
    btnBgCut.classList.toggle('is-active', state.bgCut);
    btnComp.classList.toggle('is-active', state.compMode);
    if (btnTrue) btnTrue.classList.toggle('is-active', state.trueColor);
    if (qualityText) qualityText.textContent = QUALITY_LABELS[state.qualityMode] || 'BAL';
    if (btnQuality) btnQuality.classList.toggle('is-active', state.qualityMode >= 1);
    if (fpsText) fpsText.textContent = FPS_LABELS[state.fpsCapIdx] || 'FPS AUTO';
    if (btnFps) btnFps.classList.toggle('is-active', state.fpsCapIdx > 0);
    if (orientText) orientText.textContent = ORIENT_LABELS[state.orientMode] || '回転AUTO';
    if (btnOrient) btnOrient.classList.toggle('is-active', state.orientMode > 0);
    if (btnAdapt) btnAdapt.classList.toggle('is-active', !!state.adaptiveDpr);
    if (jktWaveText) jktWaveText.textContent = JKT_WAVE_LABELS[state.jktWaveMode] || 'JKT WAVE';
    if (btnJktWave) btnJktWave.classList.toggle('is-active', state.jktWaveMode > 0);

    trackTitle.textContent = state.audioTitle || state.specimenName;
    const subPrefix = (state.pinCustomSpecimen && state.nativeConnected ? 'PIN · ' : '') + (state.trueColor ? 'TRUE · ' : '');
    trackSub.textContent = subPrefix + PRESET_NAMES[state.preset];

    presetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.presetBtn) === state.preset);
    });
    genreBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.genreBtn) === state.genreMode);
    });
    cosmosBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.cosmosBtn) === state.cosmosMode);
    });

    modeVals.lum.textContent = state.lum.toFixed(2);
    modeVals.den.textContent = state.den.toFixed(2);
    modeVals.sen.textContent = state.sen.toFixed(2);
    modeVals.zom.textContent = state.targetZoom.toFixed(2) + 'x';
    modeVals.syn.textContent = (state.isBluetoothAudio ? 'BT ' : '') + state.syncMs + 'ms';
    if (modeVals.wav) modeVals.wav.textContent = Math.round((state.wav || 0) * 100) + '%';
    ['lum', 'den', 'sen', 'zom', 'syn', 'wav'].forEach((m) => { if (modeBtns[m]) modeBtns[m].classList.toggle('is-active', state.activeMode === m); });

    const v = state.activeMode === 'zom'
      ? Math.max(0.0, Math.min(1.0, (Math.log(state.targetZoom) - Math.log(0.45)) / (Math.log(3.20) - Math.log(0.45))))
      : (state.activeMode === 'syn' ? Math.max(0.0, Math.min(1.0, state.syncMs / 360.0))
      : (state.activeMode === 'wav' ? Math.max(0.0, Math.min(1.0, (state.wav || 0) / 1.5)) : state[state.activeMode]));
    dialKnob.style.transform = 'rotate(' + (-135 + v * 270).toFixed(1) + 'deg)';
    dialArcVal.setAttribute('stroke-dashoffset', (ARC_LEN * (1.0 - v)).toFixed(2));
    dialRing.setAttribute('aria-valuenow', v.toFixed(2));
  }

  function setSheetOpen(open) {
    state.sheetOpen = open;
    controlSheet.classList.toggle('is-open', open);
    btnSheet.classList.toggle('is-active', open);
    scheduleUiAutoHide();
  }

  function togglePlayerVisibility() {
    setPlayerVisibility(!state.playerVisible);
  }

  let dialCx = 0, dialCy = 0, dialLastAngle = 0, dialHasAngle = false, lastDetent = -1;
  dialRing.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const rect = dialRing.getBoundingClientRect();
    dialCx = rect.left + rect.width * 0.5;
    dialCy = rect.top + rect.height * 0.5;
    const dx = e.clientX - dialCx, dy = e.clientY - dialCy;
    dialHasAngle = Math.hypot(dx, dy) >= 5;
    if (dialHasAngle) dialLastAngle = Math.atan2(dy, dx);
    state.isDraggingDial = true;
    const initNorm = state.activeMode === 'zom'
      ? (Math.log(state.targetZoom) - Math.log(0.45)) / (Math.log(3.20) - Math.log(0.45))
      : (state.activeMode === 'syn' ? state.syncMs / 360.0
      : (state.activeMode === 'wav' ? (state.wav || 0) / 1.5 : state[state.activeMode]));
    lastDetent = Math.round(initNorm * 25);
    dialRing.setPointerCapture(e.pointerId);
  });

  dialRing.addEventListener('pointermove', (e) => {
    if (!state.isDraggingDial) return;
    e.stopPropagation();
    const dx = e.clientX - dialCx, dy = e.clientY - dialCy;
    if (Math.hypot(dx, dy) < 5) return;
    const ang = Math.atan2(dy, dx);
    if (!dialHasAngle) { dialLastAngle = ang; dialHasAngle = true; return; }
    let delta = ang - dialLastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    else if (delta < -Math.PI) delta += Math.PI * 2;
    dialLastAngle = ang;
    if (state.activeMode === 'zom') {
      const curNorm = (Math.log(state.targetZoom) - Math.log(0.45)) / (Math.log(3.20) - Math.log(0.45));
      const nextNorm = Math.max(0.0, Math.min(1.0, curNorm + delta / (Math.PI * 1.45)));
      state.targetZoom = Math.exp(Math.log(0.45) + nextNorm * (Math.log(3.20) - Math.log(0.45)));
      const detent = Math.round(nextNorm * 28);
      if (detent !== lastDetent) { lastDetent = detent; haptic(5); }
    } else if (state.activeMode === 'syn') {
      const curNorm = state.syncMs / 360.0;
      const nextNorm = Math.max(0.0, Math.min(1.0, curNorm + delta / (Math.PI * 1.5)));
      state.syncMs = Math.round((nextNorm * 360.0) / 10) * 10;
      if (state.isBluetoothAudio) state.btSyncMs = state.syncMs;
      else state.wiredSyncMs = state.syncMs;
      const detent = Math.round(state.syncMs / 10);
      if (detent !== lastDetent) { lastDetent = detent; haptic(5); }
    } else if (state.activeMode === 'wav') {
      const curNorm = (state.wav || 0) / 1.5;
      const nextNorm = Math.max(0.0, Math.min(1.0, curNorm + delta / (Math.PI * 1.5)));
      state.wav = Math.round(nextNorm * 30) * 0.05;
      const detent = Math.round(state.wav * 20);
      if (detent !== lastDetent) { lastDetent = detent; haptic(5); }
    } else {
      const nextVal = Math.max(0.05, Math.min(1.0, state[state.activeMode] + delta / (Math.PI * 1.5)));
      state[state.activeMode] = nextVal;
      const detent = Math.round(nextVal * 25);
      if (detent !== lastDetent) { lastDetent = detent; haptic(5); }
    }
    syncUIState();
  });

  function endDialDrag(e) {
    if (!state.isDraggingDial) return;
    state.isDraggingDial = false;
    dialHasAngle = false;
    try { dialRing.releasePointerCapture(e.pointerId); } catch (_) {}
    savePrefsToIDB();
  }
  dialRing.addEventListener('pointerup', endDialDrag);
  dialRing.addEventListener('pointercancel', endDialDrag);

  /* =========================================================================
   * 9. Canvas Gestures (Native Touch 2-Finger Pinch + One-Hand Zoom + Mouse)
   * ========================================================================= */
  const MIN_ZOOM = 0.45, MAX_ZOOM = 3.20;
  let tapStartX = 0, tapStartY = 0, tapStartTime = 0, tapMoved = false;
  let lastTouchX = 0, lastTouchY = 0;
  let lastTapTime = 0, lastTapX = 0, lastTapY = 0, singleTapTimer = null;
  let prevPinchDist = 0, pinchSessionActive = false;
  let oneHandZoomArmed = false, oneHandZoomDragging = false, oneHandStartY = 0, oneHandStartZoom = 1.0;
  let touchActive = false, mouseDown = false, mousePrevX = 0, mousePrevY = 0;

  function applyZoomValue(z, showHud) {
    state.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    if (modeVals.zom) modeVals.zom.textContent = state.targetZoom.toFixed(2) + 'x';
    if (state.activeMode === 'zom') syncUIState();
    if (showHud) showToast('Zoom · ' + state.targetZoom.toFixed(2) + 'x');
  }

  function applyCanvasDrag(dx, dy) {
    const maxRad = 18 * (Math.PI / 180);
    const rawY = state.targetRotY + dx * 0.0036;
    const rawX = state.targetRotX + dy * 0.0036;
    state.targetRotY = Math.tanh(rawY / maxRad) * maxRad;
    state.targetRotX = Math.tanh(rawX / maxRad) * maxRad;
    state.rotVelY = Math.max(-1.6, Math.min(1.6, dx * 0.055));
    state.rotVelX = Math.max(-1.6, Math.min(1.6, dy * 0.055));
  }

  function touchDist(t0, t1) {
    return Math.max(10, Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY));
  }

  // Native Touch Events: 100% ground-truth multi-finger tracking on Android WebView (zero stuck pointer IDs)
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchActive = true;
    const n = e.touches.length;
    if (n >= 2) {
      if (singleTapTimer) { clearTimeout(singleTapTimer); singleTapTimer = null; }
      pinchSessionActive = true;
      oneHandZoomArmed = false;
      oneHandZoomDragging = false;
      state.isDraggingCanvas = false;
      tapMoved = true;
      prevPinchDist = touchDist(e.touches[0], e.touches[1]);
      return;
    }
    if (n === 1) {
      const t = e.touches[0];
      const now = performance.now();
      const isSecondTap = (now - lastTapTime < 380) && (Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 64);
      if (isSecondTap) {
        if (singleTapTimer) { clearTimeout(singleTapTimer); singleTapTimer = null; }
        oneHandZoomArmed = true;
        oneHandZoomDragging = false;
        oneHandStartY = t.clientY;
        oneHandStartZoom = state.targetZoom;
        state.isDraggingCanvas = false;
      } else {
        oneHandZoomArmed = false;
        oneHandZoomDragging = false;
        state.isDraggingCanvas = true;
      }
      tapStartX = t.clientX; tapStartY = t.clientY;
      lastTouchX = t.clientX; lastTouchY = t.clientY;
      tapStartTime = now;
      tapMoved = false;
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const n = e.touches.length;
    if (n >= 2) {
      pinchSessionActive = true;
      const dist = touchDist(e.touches[0], e.touches[1]);
      if (prevPinchDist > 0) {
        const ratio = Math.pow(dist / prevPinchDist, 1.35);
        applyZoomValue(state.targetZoom * ratio, false);
      }
      prevPinchDist = dist;
      return;
    }
    if (pinchSessionActive || n !== 1) return;

    const t = e.touches[0];
    if (oneHandZoomArmed) {
      const totalDy = t.clientY - oneHandStartY;
      if (!oneHandZoomDragging && Math.abs(totalDy) >= 6) {
        oneHandZoomDragging = true;
        tapMoved = true;
        haptic(5);
      }
      if (oneHandZoomDragging) {
        applyZoomValue(oneHandStartZoom * Math.exp(totalDy * 0.011), false);
      }
      return;
    }

    const dx = t.clientX - lastTouchX;
    const dy = t.clientY - lastTouchY;
    lastTouchX = t.clientX; lastTouchY = t.clientY;
    if (Math.hypot(t.clientX - tapStartX, t.clientY - tapStartY) >= 8) tapMoved = true;
    if (tapMoved) applyCanvasDrag(dx, dy);
  }, { passive: false });

  function endCanvasTouch(e) {
    const n = e.touches.length;
    if (n >= 2) {
      prevPinchDist = touchDist(e.touches[0], e.touches[1]);
      return;
    }
    if (n === 1) {
      // One finger lifted during pinch: keep pinchSessionActive so remaining finger won't jerk rotation
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
      prevPinchDist = 0;
      return;
    }
    // All fingers lifted
    state.isDraggingCanvas = false;
    const wasPinch = pinchSessionActive;
    const wasOneHandDrag = oneHandZoomDragging;
    const wasOneHandArmed = oneHandZoomArmed;
    pinchSessionActive = false;
    prevPinchDist = 0;
    oneHandZoomArmed = false;
    oneHandZoomDragging = false;
    setTimeout(() => { touchActive = false; }, 320);

    if (wasPinch || wasOneHandDrag) {
      lastTapTime = 0;
      savePrefsToIDB();
      showToast('Zoom · ' + state.targetZoom.toFixed(2) + 'x');
      return;
    }

    const dt = performance.now() - tapStartTime;
    if (!tapMoved && dt < 280) {
      if (wasOneHandArmed) {
        state.targetRotX = 0; state.targetRotY = 0; state.rotVelX = 0; state.rotVelY = 0;
        applyZoomValue(1.0, false);
        savePrefsToIDB();
        lastTapTime = 0;
        haptic(6);
        showToast('Reset View · 1.00x');
      } else {
        lastTapTime = performance.now();
        lastTapX = tapStartX;
        lastTapY = tapStartY;
        if (singleTapTimer) clearTimeout(singleTapTimer);
        singleTapTimer = setTimeout(() => {
          singleTapTimer = null;
          togglePlayerVisibility();
        }, 260);
      }
    }
  }
  canvas.addEventListener('touchend', endCanvasTouch, { passive: false });
  canvas.addEventListener('touchcancel', endCanvasTouch, { passive: false });

  // Desktop / Mouse fallback (ignored while touch events are active)
  canvas.addEventListener('mousedown', (e) => {
    if (touchActive || e.button !== 0) return;
    mouseDown = true;
    state.isDraggingCanvas = true;
    mousePrevX = e.clientX; mousePrevY = e.clientY;
    tapStartX = e.clientX; tapStartY = e.clientY;
    tapStartTime = performance.now();
    tapMoved = false;
  });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDown) return;
    const dx = e.clientX - mousePrevX, dy = e.clientY - mousePrevY;
    mousePrevX = e.clientX; mousePrevY = e.clientY;
    if (Math.hypot(e.clientX - tapStartX, e.clientY - tapStartY) >= 6) tapMoved = true;
    if (tapMoved) applyCanvasDrag(dx, dy);
  });
  window.addEventListener('mouseup', () => {
    if (!mouseDown) return;
    mouseDown = false;
    state.isDraggingCanvas = false;
    if (!tapMoved && (performance.now() - tapStartTime) < 260) {
      const now = performance.now();
      if (now - lastTapTime < 340) {
        if (singleTapTimer) { clearTimeout(singleTapTimer); singleTapTimer = null; }
        state.targetRotX = 0; state.targetRotY = 0;
        applyZoomValue(1.0, false);
        savePrefsToIDB();
        lastTapTime = 0;
        showToast('Reset View · 1.00x');
      } else {
        lastTapTime = now;
        if (singleTapTimer) clearTimeout(singleTapTimer);
        singleTapTimer = setTimeout(() => { singleTapTimer = null; togglePlayerVisibility(); }, 250);
      }
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    applyZoomValue(state.targetZoom * Math.exp(-Math.sign(e.deltaY) * 0.12), false);
    savePrefsToIDB();
  }, { passive: false });

  window.addEventListener('deviceorientation', (e) => {
    if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
    const maxGyro = 8 * (Math.PI / 180);
    state.gyroX = Math.max(-1, Math.min(1, (e.beta - 45) / 45)) * maxGyro;
    state.gyroY = Math.max(-1, Math.min(1, e.gamma / 45)) * maxGyro;
  }, true);

  /* =========================================================================
   * 10. Buttons, Image Loading & Android Native Bridge Hook
   * ========================================================================= */
  function renderVaultStrip() {
    if (!vaultStrip) return;
    const items = state.vaultItems || [];
    if (vaultLabel) vaultLabel.textContent = 'VAULT · ' + items.length;
    if (vaultRes) {
      if (!state.pinCustomSpecimen && (state.nativeConnected || state.lastNativeArtwork)) {
        vaultRes.textContent = 'LIVE SYNC';
      } else {
        vaultRes.textContent = state.currentImageDims || 'ORIGINAL';
      }
    }

    vaultStrip.innerHTML = '';

    if (state.nativeConnected || state.lastNativeArtwork) {
      const liveBtn = document.createElement('button');
      liveBtn.type = 'button';
      liveBtn.className = 'vault-live' + (!state.pinCustomSpecimen ? ' is-active' : '');
      liveBtn.setAttribute('aria-label', 'Live Artwork Sync');
      liveBtn.innerHTML = '<span class="vault-live-dot"></span><span>LIVE</span>';
      liveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        haptic(6);
        state.pinCustomSpecimen = false;
        state.activeVaultId = null;
        savePrefsToIDB();
        if (state.lastNativeArtwork && state.lastNativeArtwork.dataUrl) {
          applyNativeArtwork(state.lastNativeArtwork.dataUrl, state.lastNativeArtwork.label);
        }
        renderVaultStrip();
        showToast('Live Artwork Sync');
      });
      vaultStrip.appendChild(liveBtn);
    }

    if (items.length === 0) {
      if (!state.nativeConnected && !state.lastNativeArtwork) {
        const empty = document.createElement('div');
        empty.className = 'vault-empty';
        empty.textContent = '標本を読み込むと原寸で自動保存されます';
        vaultStrip.appendChild(empty);
      }
      return;
    }

    items.forEach((item) => {
      const wrap = document.createElement('div');
      wrap.className = 'vault-item' + (state.pinCustomSpecimen && state.activeVaultId === item.id ? ' is-active' : '');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vault-thumb-btn';
      btn.title = item.name + (item.width && item.height ? ' (' + item.width + 'x' + item.height + ')' : '');
      btn.setAttribute('aria-label', 'Recall ' + item.name);

      const imgEl = document.createElement('img');
      imgEl.alt = item.name || 'Specimen';
      if (item.thumbDataUrl) imgEl.src = item.thumbDataUrl;
      btn.appendChild(imgEl);

      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        haptic(6);
        scheduleUiAutoHide();
        const loaded = await setCurrentFromVaultIDB(item.id);
        if (!loaded) { showToast('Vault Read Failed'); return; }
        state.pinCustomSpecimen = true;
        state.activeVaultId = item.id;
        savePrefsToIDB();
        loadBlobIntoSpecimen(loaded.blob, loaded.meta.name || item.name, {
          onLoaded: (img) => {
            persistSpecimenToNative(loaded.blob, loaded.meta.name || item.name, img);
            const w = img.naturalWidth || item.width || 0;
            const h = img.naturalHeight || item.height || 0;
            state.currentImageDims = (w && h) ? (w + '×' + h) : 'ORIGINAL';
            renderVaultStrip();
            showToast(w && h ? ('Original · ' + w + '×' + h) : 'Specimen Recalled');
          }
        });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'vault-del';
      delBtn.setAttribute('aria-label', 'Delete ' + item.name);
      delBtn.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><line x1="2.2" y1="2.2" x2="7.8" y2="7.8"/><line x1="7.8" y1="2.2" x2="2.2" y2="7.8"/></svg>';
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        haptic(8);
        scheduleUiAutoHide();
        await deleteVaultItemFromIDB(item.id);
        state.vaultItems = state.vaultItems.filter((x) => x.id !== item.id);
        if (state.activeVaultId === item.id) {
          state.activeVaultId = null;
          savePrefsToIDB();
        }
        renderVaultStrip();
        showToast('Removed from Vault');
      });

      wrap.appendChild(btn);
      wrap.appendChild(delBtn);
      vaultStrip.appendChild(wrap);
    });
  }

  function applyNativeArtwork(dataUrl, label) {
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      thumbImg.src = dataUrl;
      thumbBtn.classList.add('has-img');
      state.lastImageBitmap = img;
      state.hasUserImage = true;
      state.currentImageDims = (img.naturalWidth && img.naturalHeight) ? (img.naturalWidth + '×' + img.naturalHeight) : '';
      if (label) state.specimenName = formatSpecimenName(label);
      syncUIState();
      renderVaultStrip();
      sampleImageToHybrid(img, TIERS[state.tierIdx]);
    };
    img.src = dataUrl;
  }

  function loadBlobIntoSpecimen(blob, name, opts) {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (currentThumbUrl) URL.revokeObjectURL(currentThumbUrl);
      currentThumbUrl = url;
      thumbImg.src = url;
      thumbBtn.classList.add('has-img');
      state.lastImageBitmap = img;
      state.hasUserImage = true;
      state.specimenName = formatSpecimenName(name);
      state.currentImageDims = (img.naturalWidth && img.naturalHeight) ? (img.naturalWidth + '×' + img.naturalHeight) : 'ORIGINAL';
      syncUIState();
      renderVaultStrip();
      sampleImageToHybrid(img, TIERS[state.tierIdx]);
      if (opts && typeof opts.onLoaded === 'function') opts.onLoaded(img);
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast('Image Failed'); };
    img.src = url;
  }

  window.MERIDIAN_NATIVE_BRIDGE = {
    setTrackMeta({ title, artist }) {
      const nextTitle = title || '';
      if (nextTitle && nextTitle !== state.audioTitle) {
        audioMetrics.onsetTimes.length = 0;
        audioMetrics.bpmConf *= 0.20;
        audioMetrics.climaxActive = false;
        audioMetrics.climax *= 0.25;
        if (typeof resetSongDynamicRange === 'function') resetSongDynamicRange(nextTitle + '|' + (artist || ''));
      }
      state.audioTitle = nextTitle;
      if (artist && !state.pinCustomSpecimen) state.specimenName = formatSpecimenName(artist);
      syncUIState();
    },
    setArtworkDataUrl(dataUrl, label) {
      if (!dataUrl) return;
      state.lastNativeArtwork = { dataUrl, label: label || '' };
      if (state.pinCustomSpecimen) {
        renderVaultStrip();
        return;
      }
      state.activeVaultId = null;
      applyNativeArtwork(dataUrl, label);
    },
    setPlaybackState(playing) {
      state.isPlaying = Boolean(playing);
      syncPlayUI();
    },
    setNativeConnected(connected, sourceName) {
      state.nativeConnected = Boolean(connected);
      renderVaultStrip();
      if (connected && sourceName && state.lastNativeSource !== sourceName) {
        state.lastNativeSource = sourceName;
        showToast('Linked · ' + sourceName);
      }
    },
    setFft(bass, mid, treble, onset, pitch, vocal, sustain, tonality, attackSlope, reverbTail, pluck, kickHit, snareHit, lowBass, crest, zcr, rolloff, chromaFlux, harmonicTension) {
      const pkt = {
        t: performance.now(),
        bass: bass || 0,
        mid: mid || 0,
        treble: treble || 0,
        onset: onset || 0,
        pitch: typeof pitch === 'number' ? pitch : undefined,
        vocal: typeof vocal === 'number' ? vocal : undefined,
        sustain: typeof sustain === 'number' ? sustain : undefined,
        tonality: typeof tonality === 'number' ? tonality : undefined,
        attackSlope: typeof attackSlope === 'number' ? attackSlope : undefined,
        reverbTail: typeof reverbTail === 'number' ? reverbTail : undefined,
        pluck: typeof pluck === 'number' ? pluck : undefined,
        kickHit: typeof kickHit === 'number' ? kickHit : undefined,
        snareHit: typeof snareHit === 'number' ? snareHit : undefined,
        lowBass: typeof lowBass === 'number' ? lowBass : undefined,
        crest: typeof crest === 'number' ? crest : undefined,
        zcr: typeof zcr === 'number' ? zcr : undefined,
        rolloff: typeof rolloff === 'number' ? rolloff : undefined,
        chromaFlux: typeof chromaFlux === 'number' ? chromaFlux : undefined,
        harmonicTension: typeof harmonicTension === 'number' ? harmonicTension : undefined
      };
      state.nativeFftOverride = pkt;
      nativeFftRing.push(pkt);
      if (nativeFftRing.length > 48) nativeFftRing.shift();
    },
    clearNativeFft() { state.nativeFftOverride = null; nativeFftRing.length = 0; },
    setAudioOutputRoute(isBluetooth) {
      const bt = Boolean(isBluetooth);
      const changed = state.isBluetoothAudio !== bt;
      state.isBluetoothAudio = bt;
      state.syncMs = bt ? state.btSyncMs : state.wiredSyncMs;
      syncUIState();
      if (changed) {
        showToast(bt ? ('BT Auto-Sync · ' + state.syncMs + 'ms') : ('Speaker Sync · ' + state.syncMs + 'ms'));
      }
    }
  };

  thumbBtn.addEventListener('click', () => { haptic(6); inputImg.value = ''; inputImg.click(); });
  btnImg.addEventListener('click', () => { haptic(6); inputImg.value = ''; inputImg.click(); });
  inputImg.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const fileName = file.name || 'Specimen';
    state.pinCustomSpecimen = true;
    // Phase 3.39: Eagerly copy Android content:// file into a memory-backed Blob before temporary URI permission can expire
    let safeBlob = file;
    try {
      const ab = await file.arrayBuffer();
      if (ab && ab.byteLength > 0) {
        safeBlob = new Blob([ab], { type: file.type || 'image/png' });
        safeBlob.name = fileName;
      }
    } catch (_) {}
    loadBlobIntoSpecimen(safeBlob, fileName, {
      onLoaded: async (img) => {
        const w = img.naturalWidth || 0;
        const h = img.naturalHeight || 0;
        persistSpecimenToNative(safeBlob, fileName, img);
        const savedId = await saveSpecimenToVaultIDB(safeBlob, fileName, img);
        if (savedId) {
          state.activeVaultId = savedId;
          state.vaultItems = await listVaultMetaFromIDB();
          savePrefsToIDB();
          renderVaultStrip();
          showToast(w && h ? ('Saved Original · ' + w + '×' + h) : 'Saved Original');
        } else {
          savePrefsToIDB();
          showToast(w && h ? ('Saved · ' + w + '×' + h) : 'Specimen Saved');
        }
      }
    });
  });

  btnAud.addEventListener('click', () => { haptic(6); inputAud.value = ''; inputAud.click(); });
  inputAud.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleAudioFile(file);
  });

  let dockDragActive = false, dockDragMoved = false, dockJustDragged = false;
  let dockStartX = 0, dockStartY = 0, dockOrigLeft = 0, dockOrigTop = 0;

  function updateSheetSide() {
    const isTabletLand = window.innerWidth >= 768 && window.innerWidth > window.innerHeight;
    if (!isTabletLand || !state.dockPos) {
      controlSheet.classList.remove('sheet-left');
      return;
    }
    const rect = playerAnchor.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    controlSheet.classList.toggle('sheet-left', centerX > window.innerWidth * 0.62);
  }

  function applyDockPos() {
    if (!state.dockPos || typeof state.dockPos.rx !== 'number' || typeof state.dockPos.ry !== 'number') {
      playerAnchor.classList.remove('has-custom-pos');
      playerAnchor.style.left = '';
      playerAnchor.style.top = '';
      updateSheetSide();
      return;
    }
    playerAnchor.classList.add('has-custom-pos');
    const rect = playerAnchor.getBoundingClientRect();
    const w = Math.max(200, rect.width || 334);
    const h = Math.max(52, rect.height || 64);
    const pad = 12;
    const maxL = Math.max(pad, window.innerWidth - w - pad);
    const maxT = Math.max(pad, window.innerHeight - h - pad);
    const left = Math.round(pad + Math.max(0, Math.min(1, state.dockPos.rx)) * Math.max(0, maxL - pad));
    const top = Math.round(pad + Math.max(0, Math.min(1, state.dockPos.ry)) * Math.max(0, maxT - pad));
    playerAnchor.style.left = left + 'px';
    playerAnchor.style.top = top + 'px';
    updateSheetSide();
  }

  miniPlayer.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('.circle-btn, #thumb-btn')) return;
    dockDragActive = true;
    dockDragMoved = false;
    dockStartX = e.clientX;
    dockStartY = e.clientY;
    const rect = playerAnchor.getBoundingClientRect();
    dockOrigLeft = rect.left;
    dockOrigTop = rect.top;
    if (miniPlayer.setPointerCapture) {
      try { miniPlayer.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  miniPlayer.addEventListener('pointermove', (e) => {
    if (!dockDragActive) return;
    const dx = e.clientX - dockStartX;
    const dy = e.clientY - dockStartY;
    if (!dockDragMoved && Math.hypot(dx, dy) > 8) {
      dockDragMoved = true;
      playerAnchor.classList.add('is-dragging', 'has-custom-pos');
      scheduleUiAutoHide();
    }
    if (!dockDragMoved) return;
    const rect = playerAnchor.getBoundingClientRect();
    const w = Math.max(200, rect.width || 334);
    const h = Math.max(52, rect.height || 64);
    const pad = 12;
    const maxL = Math.max(pad, window.innerWidth - w - pad);
    const maxT = Math.max(pad, window.innerHeight - h - pad);
    const left = Math.max(pad, Math.min(maxL, dockOrigLeft + dx));
    const top = Math.max(pad, Math.min(maxT, dockOrigTop + dy));
    playerAnchor.style.left = Math.round(left) + 'px';
    playerAnchor.style.top = Math.round(top) + 'px';
  });

  function finishDockDrag(e) {
    if (!dockDragActive) return;
    dockDragActive = false;
    playerAnchor.classList.remove('is-dragging');
    if (miniPlayer.releasePointerCapture && e && e.pointerId !== undefined) {
      try { miniPlayer.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    if (dockDragMoved) {
      dockJustDragged = true;
      setTimeout(() => { dockJustDragged = false; }, 120);
      const rect = playerAnchor.getBoundingClientRect();
      const pad = 12;
      const spanX = Math.max(1, window.innerWidth - rect.width - pad * 2);
      const spanY = Math.max(1, window.innerHeight - rect.height - pad * 2);
      state.dockPos = {
        rx: Math.max(0, Math.min(1, (rect.left - pad) / spanX)),
        ry: Math.max(0, Math.min(1, (rect.top - pad) / spanY))
      };
      updateSheetSide();
      savePrefsToIDB();
      scheduleUiAutoHide();
    }
  }
  miniPlayer.addEventListener('pointerup', finishDockDrag);
  miniPlayer.addEventListener('pointercancel', finishDockDrag);

  metaCol.addEventListener('dblclick', () => {
    if (!state.dockPos) return;
    haptic(8);
    state.dockPos = null;
    applyDockPos();
    savePrefsToIDB();
    showToast('Player · Reset Position');
  });

  metaCol.addEventListener('click', () => {
    if (dockJustDragged) return;
    haptic(6);
    updateSheetSide();
    setSheetOpen(!state.sheetOpen);
  });
  btnSheet.addEventListener('click', () => {
    haptic(6);
    updateSheetSide();
    setSheetOpen(!state.sheetOpen);
  });
  function triggerSkipNext() {
    haptic(8);
    if (window.MeridianAndroid && typeof window.MeridianAndroid.skipNext === 'function') {
      if (state.pinCustomSpecimen) {
        state.pinCustomSpecimen = false;
        state.activeVaultId = null;
        savePrefsToIDB();
        syncUIState();
      }
      window.MeridianAndroid.skipNext();
      showToast('Next Track');
    } else {
      showToast('Native App Only');
    }
  }
  function triggerSkipPrev() {
    haptic(8);
    if (window.MeridianAndroid && typeof window.MeridianAndroid.skipPrevious === 'function') {
      if (state.pinCustomSpecimen) {
        state.pinCustomSpecimen = false;
        state.activeVaultId = null;
        savePrefsToIDB();
        syncUIState();
      }
      window.MeridianAndroid.skipPrevious();
      showToast('Prev Track');
    } else {
      showToast('Native App Only');
    }
  }
  btnPrev.addEventListener('click', triggerSkipPrev);
  btnNext.addEventListener('click', triggerSkipNext);

  // Mini-player gestures: swipe left = Next Track, swipe right = Prev Track, swipe down = Hide UI bar
  let mpStartX = 0, mpStartY = 0, mpSwiping = false;
  miniPlayer.addEventListener('pointerdown', (e) => {
    scheduleUiAutoHide();
    if (e.target.closest('button')) return;
    mpStartX = e.clientX; mpStartY = e.clientY; mpSwiping = true;
  });
  miniPlayer.addEventListener('pointerup', (e) => {
    if (!mpSwiping) return;
    mpSwiping = false;
    const dx = e.clientX - mpStartX, dy = e.clientY - mpStartY;
    if (dy > 34 && dy > Math.abs(dx) * 1.4) {
      haptic(6);
      setPlayerVisibility(false);
    } else if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) triggerSkipNext();
      else triggerSkipPrev();
    }
  });
  miniPlayer.addEventListener('pointercancel', () => { mpSwiping = false; });
  btnPlay.addEventListener('click', () => { haptic(8); togglePlay(); });

  btnBgCut.addEventListener('click', () => {
    haptic(6);
    state.bgCut = !state.bgCut;
    syncUIState();
    savePrefsToIDB();
    if (state.hasUserImage && state.lastImageBitmap) sampleImageToHybrid(state.lastImageBitmap, TIERS[state.tierIdx]);
  });

  btnComp.addEventListener('click', () => {
    haptic(6);
    state.compMode = !state.compMode;
    syncUIState();
    savePrefsToIDB();
    showToast(state.compMode ? 'Space · COMP (補色)' : 'Space · SYNC (同調)');
  });

  function applyOrientationMode() {
    const mode = ORIENT_MODES[state.orientMode] || 'auto';
    if (window.MeridianAndroid && typeof window.MeridianAndroid.setScreenOrientation === 'function') {
      try { window.MeridianAndroid.setScreenOrientation(mode); } catch (_) {}
    } else if (screen.orientation && typeof screen.orientation.lock === 'function') {
      if (mode === 'auto') {
        try { screen.orientation.unlock(); } catch (_) {}
      } else {
        screen.orientation.lock(mode).catch(() => {});
      }
    }
  }

  if (btnTrue) {
    btnTrue.addEventListener('click', () => {
      haptic(6);
      state.trueColor = !state.trueColor;
      syncUIState();
      savePrefsToIDB();
      showToast(state.trueColor ? 'Artwork · TRUE (原画忠実)' : 'Artwork · STYLED');
    });
  }

  if (btnQuality) {
    btnQuality.addEventListener('click', () => {
      haptic(6);
      state.qualityMode = (state.qualityMode + 1) % QUALITY_MODES.length;
      state.adaptiveDprScale = 1.0;
      syncUIState();
      savePrefsToIDB();
      resizeCanvas();
      showToast('Display · ' + QUALITY_MODES[state.qualityMode]);
    });
  }

  if (btnFps) {
    btnFps.addEventListener('click', () => {
      haptic(6);
      state.fpsCapIdx = (state.fpsCapIdx + 1) % FPS_CAPS.length;
      syncUIState();
      savePrefsToIDB();
      showToast('Frame Cap · ' + FPS_LABELS[state.fpsCapIdx]);
    });
  }

  if (btnOrient) {
    btnOrient.addEventListener('click', () => {
      haptic(6);
      state.orientMode = (state.orientMode + 1) % ORIENT_MODES.length;
      syncUIState();
      savePrefsToIDB();
      applyOrientationMode();
      showToast('Screen · ' + ORIENT_LABELS[state.orientMode]);
    });
  }

  if (btnAdapt) {
    btnAdapt.addEventListener('click', () => {
      haptic(6);
      state.adaptiveDpr = !state.adaptiveDpr;
      if (!state.adaptiveDpr) state.adaptiveDprScale = 1.0;
      syncUIState();
      savePrefsToIDB();
      resizeCanvas();
      showToast(state.adaptiveDpr ? 'Adaptive DPR · ON' : 'Adaptive DPR · OFF');
    });
  }

  if (btnJktWave) {
    btnJktWave.addEventListener('click', () => {
      haptic(6);
      state.jktWaveMode = ((state.jktWaveMode | 0) + 1) % JKT_WAVE_LABELS.length;
      syncUIState();
      savePrefsToIDB();
      showToast('Jacket · ' + JKT_WAVE_LABELS[state.jktWaveMode]);
    });
  }

  btnMotion.addEventListener('click', () => {
    haptic(6);
    state.motionMode = (state.motionMode + 1) % MOTION_MODES.length;
    syncUIState();
    savePrefsToIDB();
    showToast('Mode · ' + MOTION_MODES[state.motionMode]);
  });

  btnTier.addEventListener('click', () => {
    haptic(6);
    state.tierIdx = (state.tierIdx + 1) % TIERS.length;
    syncUIState();
    savePrefsToIDB();
    const cnt = TIERS[state.tierIdx];
    if (state.hasUserImage && state.lastImageBitmap) sampleImageToHybrid(state.lastImageBitmap, cnt);
    else startProgressiveProceduralCrystal(cnt, 16000);
    showToast((cnt / 1000) + 'K Sparkles');
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic(6);
      state.preset = Number(btn.dataset.presetBtn);
      syncUIState();
      savePrefsToIDB();
    });
  });

  genreBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic(6);
      state.genreMode = Number(btn.dataset.genreBtn);
      syncUIState();
      showToast('PROFILE · ' + GENRE_NAMES[state.genreMode]);
      savePrefsToIDB();
    });
  });

  cosmosBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic(6);
      const next = Number(btn.dataset.cosmosBtn);
      if (next !== state.cosmosMode) {
        state.cosmosFrom = state.cosmosMode;
        state.cosmosMode = next;
        state.cosmosMix = 0.0;
      }
      if (state.motionMode === 2) state.motionMode = 0;
      syncUIState();
      showToast('COSMOS · ' + COSMOS_NAMES[state.cosmosMode]);
      savePrefsToIDB();
    });
  });

  ['lum', 'den', 'sen', 'zom', 'syn', 'wav'].forEach((m) => {
    if (!modeBtns[m]) return;
    modeBtns[m].addEventListener('click', () => {
      haptic(6);
      if (m === 'zom' && state.activeMode === 'zom') {
        state.targetZoom = 1.0;
        savePrefsToIDB();
        showToast('Zoom · 1.00x');
      } else if (m === 'syn' && state.activeMode === 'syn') {
        const defMs = state.isBluetoothAudio ? 180 : 0;
        state.syncMs = defMs;
        if (state.isBluetoothAudio) state.btSyncMs = defMs;
        else state.wiredSyncMs = defMs;
        savePrefsToIDB();
        showToast((state.isBluetoothAudio ? 'BT Sync · ' : 'Sync · ') + defMs + 'ms');
      } else if (m === 'wav' && state.activeMode === 'wav') {
        state.wav = 0.50;
        savePrefsToIDB();
        showToast('Wave · 50%');
      }
      state.activeMode = m;
      syncUIState();
    });
  });

  playerAnchor.addEventListener('pointerdown', (e) => { e.stopPropagation(); scheduleUiAutoHide(); });

  /* =========================================================================
   * 11. Resize, Visibility & Context Recovery
   * ========================================================================= */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resizeCanvas(); applyDockPos(); }, 60);
  });
  window.addEventListener('orientationchange', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resizeCanvas(); applyDockPos(); }, 120);
  });

  document.addEventListener('visibilitychange', () => {
    state.pageVisible = !document.hidden;
    if (state.pageVisible) startLoop();
    else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  });

  canvas.addEventListener('webglcontextrestored', () => {
    if (initWebGL()) {
      if (state.hasUserImage && state.lastImageBitmap) sampleImageToHybrid(state.lastImageBitmap, TIERS[state.tierIdx]);
      else { uploadReliefTexture(buildProceduralCrystalCanvas()); uploadPointsRange(0, activePointCount); }
      startLoop();
    }
  });

  /* =========================================================================
   * 12. 0ms Non-Blocking Boot Sequence
   * ========================================================================= */
  function bootApp() {
    syncUIState();
    if (!initWebGL()) return;

    state.texAspect = 1.0;
    state.bgColor = [0, 0, 0];
    state.hasUniformBg = false;
    uploadReliefTexture(buildProceduralCrystalCanvas());
    startProgressiveProceduralCrystal(TIERS[state.tierIdx], 16000);
    startLoop();
    scheduleUiAutoHide();

    setTimeout(async () => {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const prefs = await loadPrefsFromIDB();
      if (prefs) {
        if (typeof prefs.preset === 'number') state.preset = prefs.preset % PRESET_NAMES.length;
        if (typeof prefs.genreMode === 'number') state.genreMode = Math.max(0, Math.min(4, prefs.genreMode | 0));
        if (typeof prefs.cosmosMode === 'number') { state.cosmosMode = Math.max(0, Math.min(5, prefs.cosmosMode | 0)); state.cosmosFrom = state.cosmosMode; state.cosmosMix = 1.0; }
        if (typeof prefs.motionMode === 'number') {
          state.motionMode = prefs.motionMode % MOTION_MODES.length;
          state.modeWeights = [state.motionMode === 0 ? 1 : 0, state.motionMode === 1 ? 1 : 0, state.motionMode === 2 ? 1 : 0];
        }
        if (typeof prefs.tierIdx === 'number') state.tierIdx = prefs.tierIdx % TIERS.length;
        if (typeof prefs.bgCut === 'boolean') state.bgCut = prefs.bgCut;
        if (typeof prefs.compMode === 'boolean') state.compMode = prefs.compMode;
        if (typeof prefs.trueColor === 'boolean') state.trueColor = prefs.trueColor;
        if (typeof prefs.qualityMode === 'number') state.qualityMode = Math.max(0, Math.min(QUALITY_MODES.length - 1, prefs.qualityMode | 0));
        if (typeof prefs.fpsCapIdx === 'number') state.fpsCapIdx = Math.max(0, Math.min(FPS_CAPS.length - 1, prefs.fpsCapIdx | 0));
        if (typeof prefs.orientMode === 'number') state.orientMode = Math.max(0, Math.min(ORIENT_MODES.length - 1, prefs.orientMode | 0));
        if (typeof prefs.adaptiveDpr === 'boolean') state.adaptiveDpr = prefs.adaptiveDpr;
        if (prefs.dockPos && typeof prefs.dockPos.rx === 'number' && typeof prefs.dockPos.ry === 'number') {
          state.dockPos = { rx: prefs.dockPos.rx, ry: prefs.dockPos.ry };
        }
        resizeCanvas();
        applyDockPos();
        applyOrientationMode();
        if (typeof prefs.lum === 'number') state.lum = Math.max(0.25, prefs.lum);
        if (typeof prefs.den === 'number') state.den = prefs.den;
        if (typeof prefs.sen === 'number') state.sen = prefs.sen;
        if (typeof prefs.pinCustomSpecimen === 'boolean') state.pinCustomSpecimen = prefs.pinCustomSpecimen;
        if (typeof prefs.activeVaultId === 'string') state.activeVaultId = prefs.activeVaultId;
        if (typeof prefs.zoom === 'number' && prefs.zoom >= 0.45 && prefs.zoom <= 3.20) {
          state.targetZoom = prefs.zoom; state.zoom = prefs.zoom;
        }
        if (typeof prefs.btSyncMs === 'number' && prefs.btSyncMs >= 0 && prefs.btSyncMs <= 360) {
          state.btSyncMs = Math.round(prefs.btSyncMs);
        }
        if (typeof prefs.wiredSyncMs === 'number' && prefs.wiredSyncMs >= 0 && prefs.wiredSyncMs <= 360) {
          state.wiredSyncMs = Math.round(prefs.wiredSyncMs);
        }
        if (typeof prefs.syncMs === 'number' && prefs.syncMs >= 0 && prefs.syncMs <= 360) {
          state.syncMs = state.isBluetoothAudio ? state.btSyncMs : Math.round(prefs.syncMs);
        }
        if (typeof prefs.wav === 'number' && prefs.wav >= 0 && prefs.wav <= 1.5) {
          state.wav = Math.round(prefs.wav * 20) / 20;
        }
        if (typeof prefs.jktWaveMode === 'number' && prefs.jktWaveMode >= 0 && prefs.jktWaveMode < JKT_WAVE_LABELS.length) {
          state.jktWaveMode = prefs.jktWaveMode | 0;
        }
        syncUIState();
        if (!state.hasUserImage && TIERS[state.tierIdx] !== state.buildTargetCount) {
          startProgressiveProceduralCrystal(TIERS[state.tierIdx], 16000);
        }
      }
      state.vaultItems = await listVaultMetaFromIDB();
      renderVaultStrip();

      let saved = await loadSpecimenFromIDB();
      if (!saved || !saved.blob) {
        saved = await loadSpecimenFromNative();
      }
      if (saved && saved.blob) {
        const shouldRestore = !state.hasUserImage || state.pinCustomSpecimen;
        if (shouldRestore) {
          if (saved.vaultId) state.activeVaultId = saved.vaultId;
          loadBlobIntoSpecimen(saved.blob, saved.name, {
            onLoaded: async (img) => {
              if (state.vaultItems.length === 0) {
                const migratedId = await saveSpecimenToVaultIDB(saved.blob, saved.name, img);
                if (migratedId) {
                  state.activeVaultId = migratedId;
                  state.vaultItems = await listVaultMetaFromIDB();
                  renderVaultStrip();
                }
              }
            }
          });
        }
      }
    }, 80);
  }

  bootApp();

