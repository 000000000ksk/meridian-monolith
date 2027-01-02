'use strict';
  /* =========================================================================
   * 1. Constants & Persistent State
   * ========================================================================= */
  const MAX_POINTS = 240000;
  const TIERS = [80000, 160000, 240000];
  const PRESET_NAMES = ['ORIGINIUM', 'FLUORITE NOIR', 'PLATINUM MONO', 'CHROMA VIVID', 'CHROMA SILK', 'CHROMA VELVET'];
  const MOTION_MODES = ['PULSE', 'ORBIT', 'STILL'];
  const QUALITY_MODES = ['ECO', 'BALANCED', 'ULTRA'];
  const QUALITY_LABELS = ['ECO', 'BAL', 'ULT'];
  const QUALITY_PROFILES = [
    { dprMax: 1.75, maxPoints: 70000,  texMax: 1536, scanDim: 512, sharpLevel: 0.45 },
    { dprMax: 2.60, maxPoints: 120000, texMax: 2048, scanDim: 512, sharpLevel: 0.78 },
    { dprMax: 3.00, maxPoints: 240000, texMax: 4096, scanDim: 768, sharpLevel: 1.0  }
  ];
  const FPS_CAPS = [0, 60, 30];
  const FPS_LABELS = ['FPS AUTO', '60FPS', '30FPS'];
  const ORIENT_MODES = ['auto', 'portrait', 'landscape'];
  const ORIENT_LABELS = ['回転AUTO', '縦固定', '横固定'];
  const JKT_WAVE_LABELS = ['JKT LOCK', 'JKT WAVE', 'JKT LIVE'];
  const IS_TABLET_DEFAULT = (Math.min(window.screen ? window.screen.width : 0, window.screen ? window.screen.height : 0) >= 600) ||
    (Math.max(window.innerWidth || 0, window.innerHeight || 0) >= 960);
  const ARC_LEN = 174.36;

  const state = {
    preset: 0,
    motionMode: 0,
    genreMode: 0,
    cosmosMode: 0,
    cosmosFrom: 0,
    cosmosMix: 1.0,
    modeWeights: [1.0, 0.0, 0.0],
    tierIdx: 1,
    bgCut: true,
    compMode: false,
    trueColor: false,
    lum: 0.82,
    den: 1.00,
    sen: 0.70,
    activeMode: 'lum',
    specimenName: 'Monolith No.00',
    audioTitle: '',
    hasUserImage: false,
    playerVisible: true,
    sheetOpen: false,
    isPlaying: false,
    hasAudioFile: false,
    micActive: false,
    transition: 1.0,
    transitionStart: 0,
    rotX: 0,
    rotY: 0,
    targetRotX: 0,
    targetRotY: 0,
    rotVelX: 0,
    rotVelY: 0,
    gyroX: 0,
    gyroY: 0,
    zoom: 1.0,
    targetZoom: 1.0,
    isDraggingCanvas: false,
    isDraggingDial: false,
    pageVisible: true,
    lastImageBitmap: null,
    buildTargetCount: 0,
    buildCursor: 0,
    buildMode: 'procedural',
    texAspect: 1.0,
    texW: 512,
    texH: 512,
    bgColor: [0, 0, 0],
    auraColor: [0.95, 0.42, 0.14],
    bgLuma: 0,
    bgTol: 0.16,
    hasUniformBg: false,
    nativeFftOverride: null,
    nativeConnected: false,
    lastNativeSource: '',
    pinCustomSpecimen: false,
    activeVaultId: null,
    vaultItems: [],
    lastNativeArtwork: null,
    currentImageDims: '',
    syncMs: 0,
    isBluetoothAudio: false,
    btSyncMs: 180,
    wiredSyncMs: 0,
    qualityMode: IS_TABLET_DEFAULT ? 1 : 2,
    fpsCapIdx: 0,
    orientMode: 0,
    adaptiveDpr: false,
    adaptiveDprScale: 1.0,
    dockPos: null,
    wav: 0.50,
    jktWaveMode: 1
  };

  function getActiveQualityProfile() {
    const idx = Math.max(0, Math.min(QUALITY_PROFILES.length - 1, state.qualityMode | 0));
    return QUALITY_PROFILES[idx];
  }

  /* =========================================================================
   * 2. DOM References & Helpers
   * ========================================================================= */
  const canvas = document.getElementById('gl-canvas');
  const playerAnchor = document.getElementById('player-anchor');
  const miniPlayer = document.getElementById('mini-player');
  const controlSheet = document.getElementById('control-sheet');
  const toastEl = document.getElementById('toast');
  const vuBar = document.getElementById('vu-bar');
  const inputImg = document.getElementById('input-img');
  const inputAud = document.getElementById('input-aud');
  const thumbBtn = document.getElementById('thumb-btn');
  const thumbImg = document.getElementById('thumb-img');
  const metaCol = document.getElementById('meta-col');
  const trackTitle = document.getElementById('track-title');
  const trackSub = document.getElementById('track-sub');
  const btnImg = document.getElementById('btn-img');
  const btnAud = document.getElementById('btn-aud');
  const btnBgCut = document.getElementById('btn-bgcut');
  const btnComp = document.getElementById('btn-comp');
  const btnTrue = document.getElementById('btn-true');
  const btnQuality = document.getElementById('btn-quality');
  const qualityText = document.getElementById('quality-text');
  const btnFps = document.getElementById('btn-fps');
  const fpsText = document.getElementById('fps-text');
  const btnOrient = document.getElementById('btn-orient');
  const orientText = document.getElementById('orient-text');
  const btnAdapt = document.getElementById('btn-adapt');
  const btnJktWave = document.getElementById('btn-jkt-wave');
  const jktWaveText = document.getElementById('jkt-wave-text');
  const btnMotion = document.getElementById('btn-motion');
  const motionText = document.getElementById('motion-text');
  const btnTier = document.getElementById('btn-tier');
  const tierText = document.getElementById('tier-text');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnPlay = document.getElementById('btn-play');
  const icoPlay = document.getElementById('ico-play');
  const icoPause = document.getElementById('ico-pause');
  const btnSheet = document.getElementById('btn-sheet');
  const presetBtns = Array.from(document.querySelectorAll('[data-preset-btn]'));
  const genreBtns = Array.from(document.querySelectorAll('[data-genre-btn]'));
  const GENRE_NAMES = ['AUTO', 'CLASSIC', 'BAND', 'VOCAL', 'ELECTRO'];
  const cosmosBtns = Array.from(document.querySelectorAll('[data-cosmos-btn]'));
  const COSMOS_NAMES = ['SPIRAL GALAXY', 'BARRED SPIRAL', 'RING GALAXY', 'PULSAR JETS', 'EVENT HORIZON', 'NEBULA SHELL', 'CHLADNI NODES', 'SOLAR ECLIPSE'];
  const dialRing = document.getElementById('prism-dial');
  const dialKnob = document.getElementById('dial-knob');
  const dialArcVal = document.getElementById('dial-arc-val');
  const modeBtns = {
    lum: document.getElementById('mode-lum'),
    den: document.getElementById('mode-den'),
    sen: document.getElementById('mode-sen'),
    zom: document.getElementById('mode-zom'),
    syn: document.getElementById('mode-syn'),
    wav: document.getElementById('mode-wav')
  };
  const modeVals = {
    lum: document.getElementById('val-lum'),
    den: document.getElementById('val-den'),
    sen: document.getElementById('val-sen'),
    zom: document.getElementById('val-zom'),
    syn: document.getElementById('val-syn'),
    wav: document.getElementById('val-wav')
  };
  const vaultStrip = document.getElementById('vault-strip');
  const vaultLabel = document.getElementById('vault-label');
  const vaultRes = document.getElementById('vault-res');

  let toastTimer = null;
  function showToast(msg) {
    if (!state.playerVisible) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
  }

  function haptic(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  function formatSpecimenName(raw) {
    const base = (raw || 'Specimen').replace(/\.[^.]+$/, '').trim();
    if (/^\d{6,}$/.test(base)) {
      return 'Specimen ' + base.slice(-4);
    }
    return base.slice(0, 20);
  }

  /* =========================================================================
   * 3. IndexedDB Storage
   * ========================================================================= */
  const DB_NAME = 'meridian_monolith_db';
  const DB_VER = 2;

  function withTimeout(promise, ms, label) {
    let tid;
    const timeout = new Promise((_, reject) => {
      tid = setTimeout(() => reject(new Error('IDB_TIMEOUT_' + label)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(tid));
  }

  function openDB() {
    return withTimeout(new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IDB_UNSUPPORTED'));
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('specimens')) db.createObjectStore('specimens', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('vault_meta')) db.createObjectStore('vault_meta', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('vault_blobs')) db.createObjectStore('vault_blobs', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }), 4500, 'OPEN');
  }

  function makeVaultThumbDataUrl(img) {
    try {
      const sz = 128;
      const c = document.createElement('canvas');
      c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      const iw = img.naturalWidth || img.width || 1;
      const ih = img.naturalHeight || img.height || 1;
      const side = Math.min(iw, ih);
      const sx = Math.floor((iw - side) * 0.5);
      const sy = Math.floor((ih - side) * 0.5);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, sz, sz);
      return c.toDataURL('image/jpeg', 0.82);
    } catch (_) {
      return '';
    }
  }

  function encodeImageToDataUrlFallback(img, maxDim) {
    try {
      const iw = img.naturalWidth || img.width || 0;
      const ih = img.naturalHeight || img.height || 0;
      if (!iw || !ih) return '';
      const cap = maxDim || 1600;
      const s = Math.min(1, cap / Math.max(iw, ih));
      const c = document.createElement('canvas');
      c.width = Math.max(16, Math.round(iw * s));
      c.height = Math.max(16, Math.round(ih * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const png = c.toDataURL('image/png');
      return (png.length <= 1900000) ? png : c.toDataURL('image/jpeg', 0.96);
    } catch (_) {
      return '';
    }
  }

  function persistSpecimenToNative(blobOrFile, name, img) {
    if (!window.MeridianAndroid || typeof window.MeridianAndroid.saveLocalSpecimen !== 'function') return;
    const safeName = name || (blobOrFile && blobOrFile.name) || 'Specimen';
    const sendDataUrl = (du) => {
      if (du && du.indexOf('data:') === 0) {
        try { window.MeridianAndroid.saveLocalSpecimen(du, safeName); } catch (_) {}
      }
    };
    if (blobOrFile && blobOrFile.size > 0 && blobOrFile.size <= 1400000) {
      try {
        const reader = new FileReader();
        reader.onload = () => sendDataUrl(String(reader.result || ''));
        reader.onerror = () => { if (img) sendDataUrl(encodeImageToDataUrlFallback(img, 1600)); };
        reader.readAsDataURL(blobOrFile);
        return;
      } catch (_) {}
    }
    if (img) sendDataUrl(encodeImageToDataUrlFallback(img, 1600));
  }

  async function loadSpecimenFromNative() {
    if (!window.MeridianAndroid || typeof window.MeridianAndroid.loadLocalSpecimen !== 'function') return null;
    try {
      const raw = window.MeridianAndroid.loadLocalSpecimen();
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.dataUrl) return null;
      const res = await fetch(obj.dataUrl);
      const blob = await res.blob();
      if (!blob || blob.size === 0) return null;
      return { blob, name: obj.name || 'Specimen', vaultId: null };
    } catch (_) {
      return null;
    }
  }

  async function saveSpecimenToVaultIDB(blobOrFile, name, img) {
    try {
      let buf = null;
      let mime = (blobOrFile && blobOrFile.type) || 'image/png';
      try {
        buf = await blobOrFile.arrayBuffer();
      } catch (_) {
        // Fallback when Android content:// handle expires before img.onload
        const du = img ? encodeImageToDataUrlFallback(img, 1800) : '';
        if (du) {
          const r = await fetch(du);
          const fb = await r.blob();
          buf = await fb.arrayBuffer();
          mime = fb.type || 'image/png';
        }
      }
      if (!buf || buf.byteLength === 0) return null;
      // mime resolved above
      const safeName = name || blobOrFile.name || 'Specimen';
      const size = buf.byteLength;
      const width = img ? (img.naturalWidth || img.width || 0) : 0;
      const height = img ? (img.naturalHeight || img.height || 0) : 0;
      const thumbDataUrl = img ? makeVaultThumbDataUrl(img) : '';
      const dedupKey = size + '_' + safeName;
      const now = Date.now();

      const existing = state.vaultItems.find((it) => it.dedupKey === dedupKey);
      const id = existing ? existing.id : ('sp_' + now + '_' + Math.random().toString(36).slice(2, 7));

      const db = await openDB();
      await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction(['specimens', 'vault_meta', 'vault_blobs'], 'readwrite');
        tx.objectStore('specimens').put({
          id: 'current', buf, mime, name: safeName, savedAt: now, vaultId: id
        });
        tx.objectStore('vault_meta').put({
          id, name: safeName, mime, size, width, height, thumbDataUrl, savedAt: now, dedupKey
        });
        tx.objectStore('vault_blobs').put({
          id, buf, mime
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }), 20000, 'VAULT_WRITE');
      db.close();
      return id;
    } catch (_) {
      return null;
    }
  }

  async function listVaultMetaFromIDB() {
    try {
      const db = await openDB();
      const items = await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction('vault_meta', 'readonly');
        const req = tx.objectStore('vault_meta').getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error);
      }), 6000, 'VAULT_LIST');
      db.close();
      items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
      return items;
    } catch (_) { return []; }
  }

  async function loadVaultOriginalFromIDB(id) {
    try {
      const db = await openDB();
      const rec = await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction(['vault_blobs', 'vault_meta'], 'readonly');
        let blobRec = null, metaRec = null;
        const r1 = tx.objectStore('vault_blobs').get(id);
        const r2 = tx.objectStore('vault_meta').get(id);
        r1.onsuccess = () => { blobRec = r1.result || null; };
        r2.onsuccess = () => { metaRec = r2.result || null; };
        tx.oncomplete = () => resolve({ blobRec, metaRec });
        tx.onerror = () => reject(tx.error);
      }), 15000, 'VAULT_READ');
      db.close();
      if (rec && rec.blobRec && rec.blobRec.buf) {
        return {
          blob: new Blob([rec.blobRec.buf], { type: rec.blobRec.mime || 'image/png' }),
          meta: rec.metaRec || { id, name: 'Specimen' }
        };
      }
      return null;
    } catch (_) { return null; }
  }

  async function setCurrentFromVaultIDB(id) {
    try {
      const loaded = await loadVaultOriginalFromIDB(id);
      if (!loaded) return null;
      const buf = await loaded.blob.arrayBuffer();
      const db = await openDB();
      await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction('specimens', 'readwrite');
        tx.objectStore('specimens').put({
          id: 'current', buf, mime: loaded.blob.type || 'image/png',
          name: loaded.meta.name || 'Specimen', savedAt: Date.now(), vaultId: id
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }), 15000, 'CURR_SYNC');
      db.close();
      return loaded;
    } catch (_) { return null; }
  }

  async function deleteVaultItemFromIDB(id) {
    try {
      const db = await openDB();
      await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction(['vault_meta', 'vault_blobs'], 'readwrite');
        tx.objectStore('vault_meta').delete(id);
        tx.objectStore('vault_blobs').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }), 6000, 'VAULT_DEL');
      db.close();
      return true;
    } catch (_) { return false; }
  }

  async function loadSpecimenFromIDB() {
    try {
      const db = await openDB();
      const rec = await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction('specimens', 'readonly');
        const req = tx.objectStore('specimens').get('current');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      }), 9000, 'READ');
      db.close();
      if (rec && rec.buf) {
        return {
          blob: new Blob([rec.buf], { type: rec.mime || 'image/png' }),
          name: rec.name || 'Specimen',
          vaultId: rec.vaultId || null
        };
      }
      return null;
    } catch (_) { return null; }
  }

  async function savePrefsToIDB() {
    const payload = {
      id: 'prefs', preset: state.preset, motionMode: state.motionMode, genreMode: state.genreMode, cosmosMode: state.cosmosMode, tierIdx: state.tierIdx, bgCut: state.bgCut, compMode: state.compMode, trueColor: state.trueColor,
      lum: state.lum, den: state.den, sen: state.sen,
      pinCustomSpecimen: state.pinCustomSpecimen, activeVaultId: state.activeVaultId, zoom: state.targetZoom, syncMs: state.syncMs, btSyncMs: state.btSyncMs, wiredSyncMs: state.wiredSyncMs,
      qualityMode: state.qualityMode, fpsCapIdx: state.fpsCapIdx, orientMode: state.orientMode, adaptiveDpr: state.adaptiveDpr, dockPos: state.dockPos,
      wav: state.wav, jktWaveMode: state.jktWaveMode
    };
    try {
      const json = JSON.stringify(payload);
      if (window.MeridianAndroid && typeof window.MeridianAndroid.saveLocalPrefs === 'function') {
        window.MeridianAndroid.saveLocalPrefs(json);
      }
      try { localStorage.setItem('meridian_monolith_prefs', json); } catch (_) {}
    } catch (_) {}
    try {
      const db = await openDB();
      await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction('settings', 'readwrite');
        tx.objectStore('settings').put(payload);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }), 5000, 'PREFS_WRITE');
      db.close();
    } catch (_) {}
  }

  async function loadPrefsFromIDB() {
    try {
      const db = await openDB();
      const rec = await withTimeout(new Promise((resolve, reject) => {
        const tx = db.transaction('settings', 'readonly');
        const req = tx.objectStore('settings').get('prefs');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      }), 3000, 'PREFS_READ');
      db.close();
      if (rec) return rec;
    } catch (_) {}
    try {
      if (window.MeridianAndroid && typeof window.MeridianAndroid.loadLocalPrefs === 'function') {
        const raw = window.MeridianAndroid.loadLocalPrefs();
        if (raw) return JSON.parse(raw);
      }
    } catch (_) {}
    try {
      const raw = localStorage.getItem('meridian_monolith_prefs');
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

