/* =========================================================
   星铃物语 · STARBELL REVERIE
   游戏主逻辑：探索 / 连斩 / Boss 战 / UI / 镜头 / 音效
   ========================================================= */
(function () {
  'use strict';

  window.__ERR__ = window.__ERR__ || [];
  window.addEventListener('error', function (e) {
    var msg = (e.message || 'Error') + ' @' + (e.filename || '') + ':' + (e.lineno || 0);
    window.__ERR__.push(msg);
    if (!window.__BOOT_HIDDEN__) {
      var b = document.getElementById('bootText');
      if (b) {
        b.textContent = '启动失败：' + (e.message || '未知错误') + '。请刷新页面，或换用 Chrome / Edge 浏览器打开。';
        b.classList.add('error');
      }
    }
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__ERR__.push('Promise: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
  });

  var SB = window.SB;
  if (!SB || !window.THREE) {
    var bootText0 = document.getElementById('bootText');
    if (bootText0) {
      bootText0.textContent = '核心脚本未能加载，请确认 js 文件夹与 index.html 在同一个目录中。';
      bootText0.classList.add('error');
    }
    return;
  }

  var TAU = Math.PI * 2, PI = Math.PI;
  var $ = SB.$;
  var clamp = SB.clamp, lerp = SB.lerp, damp = SB.damp, dampAngle = SB.dampAngle;

  function easeOut(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }
  function easeIn(k) { k = clamp(k, 0, 1); return k * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function pct(a, b) { return clamp(a / b, 0, 1); }
  function angleTo(dx, dz) { return Math.atan2(dx, dz); }
  function dist2(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }

  var isTouch = false;
  try { isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches; } catch (e) { }

  /* =========================================================
     设置存档
     ========================================================= */
  var STORE_KEY = 'xingling-reverie-save-v1';
  var settings = { muted: false, quality: isTouch ? 'performance' : 'high', bestTime: 0, bestScore: 0 };
  function loadSettings() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (typeof o.muted === 'boolean') settings.muted = o.muted;
        if (o.quality === 'high' || o.quality === 'performance') settings.quality = o.quality;
        if (o.bestTime > 0) settings.bestTime = o.bestTime;
        if (o.bestScore > 0) settings.bestScore = o.bestScore;
      }
    } catch (e) { }
  }
  function saveSettings() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({
        muted: settings.muted, quality: settings.quality,
        bestTime: settings.bestTime, bestScore: settings.bestScore
      }));
    } catch (e) { }
  }
  loadSettings();

  /* =========================================================
     全局状态
     ========================================================= */
  var G = {
    phase: 'boot', time: 0, runTime: 0, finalTime: 0, score: 0, bells: 0, kills: 0,
    combo: 0, comboTimer: 0, maxCombo: 0, objectivePhase: 'collect',
    bossCountdown: 0, cinematic: null, cutin: null, lockTimer: 0,
    shake: 0, shakeTime: 0, slow: 0, booted: false,
    audioUnlocked: false, tipTimer: 0, bannerTimer: 0,
    tutorial: { combat: false, ult: false, bossJump: false, lowHp: false, collectTip: false },
    settings: settings, debugGod: false,
    lastComboShown: 0, modal: null
  };

  /* =========================================================
     DOM 缓存
     ========================================================= */
  var dom = {
    boot: $('boot'), bootText: $('bootText'), app: $('app'),
    titleScreen: $('titleScreen'), titleSoundBtn: $('titleSoundBtn'), titleHelpBtn: $('titleHelpBtn'),
    startBtn: $('startBtn'), howtoBtn: $('howtoBtn'), bestRecord: $('bestRecord'),
    hud: $('hud'), portrait: $('portrait'),
    hpFill: $('hpFill'), hpText: $('hpText'), energyFill: $('energyFill'), energyText: $('energyText'),
    objectiveText: $('objectiveText'), objectiveCount: $('objectiveCount'), bellDots: $('bellDots'), timer: $('timer'),
    helpBtn: $('helpBtn'), soundBtn: $('soundBtn'), fullBtn: $('fullBtn'), pauseBtn: $('pauseBtn'),
    minimap: $('minimap'), bossBar: $('bossBar'), bossFill: $('bossFill'), bossPhase: $('bossPhase'),
    combo: $('combo'), comboNum: $('comboNum'), tip: $('tip'), toasts: $('toasts'),
    skillDock: $('skillDock'), skAttack: $('skAttack'), skSkill: $('skSkill'), skDash: $('skDash'), skUlt: $('skUlt'),
    touchControls: $('touchControls'), joyBase: document.querySelector('#joystick .joy-base'), joyKnob: $('joyKnob'),
    tJump: $('tJump'), tDash: $('tDash'), tSkill: $('tSkill'), tAttack: $('tAttack'), tUlt: $('tUlt'),
    letterbox: $('letterbox'), hurtFx: $('hurtFx'), whiteFx: $('whiteFx'),
    banner: $('banner'), bannerKicker: $('bannerKicker'), bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'),
    cutin: $('cutin'), cutinPortrait: $('cutinPortrait'),
    pauseModal: $('pauseModal'), resumeBtn: $('resumeBtn'), restartBtn: $('restartBtn'), pauseHelpBtn: $('pauseHelpBtn'),
    toTitleBtn: $('toTitleBtn'), pauseSoundBtn: $('pauseSoundBtn'), qualityBtn: $('qualityBtn'),
    helpModal: $('helpModal'), helpCloseBtn: $('helpCloseBtn'),
    resultModal: $('resultModal'), resultCard: $('resultCard'), resultKicker: $('resultKicker'),
    resultTitle: $('resultTitle'), resultDesc: $('resultDesc'), resultRankWrap: $('resultRankWrap'),
    resultRank: $('resultRank'), resultRetryBtn: $('resultRetryBtn'), resultTitleBtn: $('resultTitleBtn'),
    statTime: $('statTime'), statBells: $('statBells'), statKills: $('statKills'),
    statCombo: $('statCombo'), statScore: $('statScore'),
    cameraHint: document.querySelector('.camera-hint')
  };

  var uiCache = {
    hp: -1, energy: -1, bells: -1, phase: '', timerMin: -1, bossHp: -1, bossShow: null,
    objective: '', skillCd: -1, dashCd: -1, ultCharge: -1, comboNum: -1, comboOn: null
  };
  var modalState = { open: null, helpReturn: null };

  /* =========================================================
     UI 基础
     ========================================================= */
  function setPhase(next) {
    G.phase = next;
    document.body.dataset.state = next;
  }

  function hideBoot() {
    if (!dom.boot) return;
    window.__BOOT_HIDDEN__ = true;
    dom.boot.classList.add('boot-hidden');
    setTimeout(function () { if (dom.boot && dom.boot.parentNode) dom.boot.parentNode.removeChild(dom.boot); dom.boot = null; }, 800);
  }
  function showBootError(message) {
    if (dom.bootText) {
      dom.bootText.textContent = message;
      dom.bootText.classList.add('error');
    }
  }

  function setUseIcon(useEl, id) {
    if (!useEl) return;
    try { useEl.setAttribute('href', id); } catch (e) { }
    try { useEl.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', id); } catch (e) { }
  }
  function updateSoundUI() {
    var id = settings.muted ? '#i-mute' : '#i-sound';
    var uses = document.querySelectorAll('#soundBtn use, #titleSoundBtn use');
    for (var i = 0; i < uses.length; i++) setUseIcon(uses[i], id);
    if (dom.pauseSoundBtn) dom.pauseSoundBtn.textContent = settings.muted ? '关闭' : '开启';
    [dom.soundBtn, dom.titleSoundBtn].forEach(function (b) {
      if (!b) return;
      b.classList.toggle('muted', settings.muted);
      b.title = settings.muted ? '声音：关闭 (M)' : '声音：开启 (M)';
    });
  }
  function updateQualityUI() {
    if (dom.qualityBtn) dom.qualityBtn.textContent = settings.quality === 'performance' ? '流畅' : '高清';
  }
  function updateBestRecordUI() {
    if (!dom.bestRecord) return;
    dom.bestRecord.textContent = settings.bestTime > 0 ? ('最佳纪录 · ' + formatTime(settings.bestTime)) : '最佳纪录 · --:--';
  }

  function toggleMute() {
    settings.muted = !settings.muted;
    window.BellAudio.setMuted(settings.muted);
    if (!settings.muted) {
      window.BellAudio.init();
      if (G.phase === 'title' && window.BellAudio.getMode() === 'none') window.BellAudio.setMode('title');
    }
    saveSettings();
    updateSoundUI();
    if (!settings.muted) window.BellAudio.sfx('ui');
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function toggleFullscreen() {
    var el = document.documentElement;
    if (!isFullscreen()) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try {
          var r = req.call(el);
          if (r && r.catch) r.catch(function () { });
        } catch (e) { }
      }
    } else {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { exit.call(document); } catch (e) { } }
    }
  }
  function updateFullscreenUI() {
    if (!dom.fullBtn) return;
    dom.fullBtn.title = isFullscreen() ? '退出全屏 (F)' : '全屏 (F)';
  }

  function toast(html, kind) {
    if (!dom.toasts) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || 'gold');
    el.innerHTML = '<span class="dot"></span><span>' + html + '</span>';
    dom.toasts.appendChild(el);
    while (dom.toasts.children.length > 4) dom.toasts.removeChild(dom.toasts.firstChild);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2950);
  }

  function showTip(html, duration, force) {
    if (!dom.tip) return;
    if (!force && (G.phase !== 'playing' || G.cinematic || G.cutin)) return;
    dom.tip.innerHTML = html;
    dom.tip.classList.add('show');
    clearTimeout(G.tipTimer);
    G.tipTimer = setTimeout(function () { if (dom.tip) dom.tip.classList.remove('show'); }, duration || 5000);
  }
  function hideTip() {
    clearTimeout(G.tipTimer);
    if (dom.tip) dom.tip.classList.remove('show');
  }

  function showBanner(kicker, title, sub, duration) {
    if (!dom.banner) return;
    dom.bannerKicker.textContent = kicker || '';
    dom.bannerTitle.textContent = title || '';
    dom.bannerSub.textContent = sub || '';
    dom.banner.classList.remove('show');
    // 强制重排以重播入场动画
    void dom.banner.offsetWidth;
    dom.banner.classList.add('show');
    clearTimeout(G.bannerTimer);
    G.bannerTimer = setTimeout(function () { if (dom.banner) dom.banner.classList.remove('show'); }, (duration || 2.8) * 1000);
  }
  function hideBanner() {
    clearTimeout(G.bannerTimer);
    if (dom.banner) dom.banner.classList.remove('show');
  }

  function showCutin() {
    if (!dom.cutin) return;
    dom.cutin.classList.remove('active');
    void dom.cutin.offsetWidth;
    dom.cutin.classList.add('active');
  }
  function hideCutin() {
    if (dom.cutin) dom.cutin.classList.remove('active');
  }

  function flashHurt() {
    if (!dom.hurtFx) return;
    dom.hurtFx.classList.add('on');
    setTimeout(function () { if (dom.hurtFx) dom.hurtFx.classList.remove('on'); }, 140);
  }
  function flashWhite() {
    if (!dom.whiteFx) return;
    dom.whiteFx.classList.add('on');
    setTimeout(function () { if (dom.whiteFx) dom.whiteFx.classList.remove('on'); }, 130);
  }
  function setLetterbox(on) {
    if (dom.letterbox) dom.letterbox.classList.toggle('active', !!on);
  }
  function setHudHidden(hidden) {
    document.body.classList.toggle('ui-hidden', !!hidden);
  }

  function openModal(name) {
    modalState.open = name;
    var el = name === 'pause' ? dom.pauseModal : (name === 'help' ? dom.helpModal : dom.resultModal);
    if (!el) return;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeModal(name) {
    var el = name === 'pause' ? dom.pauseModal : (name === 'help' ? dom.helpModal : dom.resultModal);
    if (el) {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    }
    if (modalState.open === name) modalState.open = null;
  }
  function closeAllModals() {
    closeModal('pause'); closeModal('help'); closeModal('result');
    modalState.open = null; modalState.helpReturn = null;
  }
  function anyModalOpen() { return !!modalState.open; }

  function screenFlashWhite() { flashWhite(); }

  /* ---------- 提示文字 ---------- */
  function tutorialCombat() {
    if (G.tutorial.combat) return;
    G.tutorial.combat = true;
    showTip(isTouch ? '遭遇蚀影！点击右下角的连斩按钮攻击，瞬步按钮可闪避并短暂无敌'
      : '遭遇蚀影！<kbd>J</kbd> / 左键 连斩 · <kbd>Shift</kbd> 瞬步 · <kbd>K</kbd> 星轮斩', 6500);
  }
  function tutorialUlt() {
    if (G.tutorial.ult) return;
    G.tutorial.ult = true;
    showTip(isTouch ? '星辉已满！点击右下角的终式按钮释放「星铃终式 · 流星群」'
      : '星辉已满！按 <kbd>R</kbd> 释放「星铃终式 · 流星群」', 6000);
  }
  function tutorialBoss() {
    if (G.tutorial.bossJump) return;
    G.tutorial.bossJump = true;
    showTip(isTouch ? '红色光圈是攻击预告！用瞬步穿过攻击，或跳起越过扩散光环'
      : '紫色光圈是攻击预告！<kbd>Shift</kbd> 穿过攻击，或 <kbd>Space</kbd> 跃过扩散光环', 8000);
  }
  function tutorialLowHp() {
    if (G.tutorial.lowHp) return;
    G.tutorial.lowHp = true;
    showTip('生命值告急！触碰星铃与粉色光球可以恢复生命', 5500);
  }

  /* =========================================================
     后续逻辑所需的全局变量（在 init 中赋值）
     ========================================================= */
  var renderer = null, scene = null, camera = null, env = null, clock = null;
  var heroRig = null, bossRig = null;
  var heroShadow = null, bossShadow = null, bossCircle = null, playerCircle = null, heroSlash = null;
  var minimapBase = null, minimapCtx = null;
  var P = null, B = null, cam = null, input = null;
  var bells = [], enemies = [], pickups = [], enemyShots = [], playerShots = [];
  var telegraphs = [], rings = [], floatTexts = [], particles = [], particleGeo = null, particleAttr = null, particleColAttr = null;
  var shotsMatCore = null, shotsGeoCore = null;
  var lastFrame = 0;

  /* =========================================================
     粒子 / 光环 / 浮字 / 弹道 / 预警圈
     ========================================================= */
  var FX_MAX = 720;
  var fxPalette = {};
  var ringGeoFX = null, teleRingGeo = null, teleDiscGeo = null;
  var shotGeoCore = null, shotMatCore = null, shotGeoOrb = null;
  var scratchV = new THREE.Vector3(), scratchV2 = new THREE.Vector3(), scratchV3 = new THREE.Vector3(), camDirTmp = new THREE.Vector3();
  var BOSS_MAX_HP = 1500, BOSS_PHASE2_RATIO = 0.55;
  var ATTACK_DUR = [0.40, 0.38, 0.56], ATTACK_HIT = [0.145, 0.13, 0.205];
  var ATTACK_DMG = [22, 24, 42], ATTACK_RANGE = [3.05, 3.05, 3.72], ATTACK_ARC = [1.06, 1.06, 1.36];
  var TITLE_FACING = Math.atan2(-2.85, 4.95);
  var MOVE_SPEED = 6.2, GRAVITY = -27, JUMP_V = 9.2, DASH_SPEED = 23.5;
  var DASH_TIME = 0.18, DASH_CD = 1.15, SKILL_CD = 5.5, SKILL_COST = 35;

  function fxColor(hex) {
    if (!fxPalette[hex]) fxPalette[hex] = new THREE.Color(hex);
    return fxPalette[hex];
  }

  function spawnBurst(x, y, z, color, count, speed, life, gravity) {
    count = count || 10; speed = speed === undefined ? 4.5 : speed;
    life = life === undefined ? 0.55 : life; gravity = gravity === undefined ? 5 : gravity;
    var base = fxColor(color);
    for (var i = 0; i < count; i++) {
      if (particles.length >= FX_MAX) particles.shift();
      var a = Math.random() * TAU;
      var up = Math.random() * 1.1 + 0.15;
      var hor = Math.sqrt(Math.max(0, 1 - Math.min(1, up * up)));
      var sp = speed * (0.35 + Math.random() * 0.65);
      particles.push({
        x: x + (Math.random() - 0.5) * 0.18, y: y + (Math.random() - 0.5) * 0.18, z: z + (Math.random() - 0.5) * 0.18,
        vx: Math.cos(a) * hor * sp * 1.5, vy: up * sp, vz: Math.sin(a) * hor * sp * 1.5,
        life: life * (0.7 + Math.random() * 0.6), max: life, color: base, gravity: gravity
      });
    }
  }

  function spawnRing(x, z, r0, r1, color, dur, y, opacity) {
    if (!ringGeoFX) return;
    var mat = new THREE.MeshBasicMaterial({
      color: color, transparent: true, opacity: opacity === undefined ? 0.82 : opacity,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    var mesh = new THREE.Mesh(ringGeoFX, mat);
    mesh.position.set(x, y === undefined ? 0.07 : y, z);
    mesh.scale.setScalar(r0);
    mesh.renderOrder = 4;
    scene.add(mesh);
    rings.push({ mesh: mesh, mat: mat, t: 0, dur: dur || 0.4, r0: r0, r1: r1, opacity: mat.opacity });
  }

  function spawnFloatText(x, y, z, text, color, big) {
    var canvas = document.createElement('canvas');
    canvas.width = 320; canvas.height = 128;
    var ctx = canvas.getContext('2d');
    var font = '800 56px "Microsoft YaHei","PingFang SC","Hiragino Sans GB",sans-serif';
    ctx.font = font;
    var tw = ctx.measureText(text).width;
    if (tw > 292) {
      var fs = Math.floor(56 * 292 / tw);
      font = '800 ' + Math.max(24, fs) + 'px "Microsoft YaHei","PingFang SC","Hiragino Sans GB",sans-serif';
      ctx.font = font;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 11; ctx.strokeStyle = big ? 'rgba(58,22,60,.9)' : 'rgba(32,14,52,.85)';
    ctx.strokeText(text, 160, 66);
    ctx.fillStyle = color || '#fff4fb';
    ctx.fillText(text, 160, 66);
    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = SB.aniso || 4;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    var sp = new THREE.Sprite(mat);
    var sc = big ? 1.38 : 1.02;
    sp.scale.set(sc, sc * 0.4, 1);
    sp.position.set(x + (Math.random() - 0.5) * 0.28, y, z + (Math.random() - 0.5) * 0.18);
    sp.renderOrder = 30;
    scene.add(sp);
    floatTexts.push({ sprite: sp, mat: mat, tex: tex, t: 0, dur: big ? 0.95 : 0.8, baseX: sc, baseY: sc * 0.4, vy: 0.85 });
  }

  function spawnTelegraph(x, z, radius, fuse, damage, color, kind) {
    if (!teleRingGeo) return null;
    var group = new THREE.Group();
    group.position.set(x, 0.07, z);
    var ringMat = new THREE.MeshBasicMaterial({
      color: color || 0xff4f9f, transparent: true, opacity: 0.86, depthWrite: false,
      side: THREE.DoubleSide
    });
    var ring = new THREE.Mesh(teleRingGeo, ringMat);
    ring.scale.setScalar(radius);
    ring.renderOrder = 4;
    group.add(ring);
    var discMat = new THREE.MeshBasicMaterial({
      color: color || 0xff62b8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide
    });
    var disc = new THREE.Mesh(teleDiscGeo, discMat);
    disc.scale.setScalar(radius * 0.15);
    disc.renderOrder = 3;
    group.add(disc);
    scene.add(group);
    var t = {
      group: group, ring: ring, disc: disc, ringMat: ringMat, discMat: discMat,
      x: x, z: z, radius: radius, fuse: fuse, damage: damage, color: color || 0xff62b8,
      t: 0, kind: kind || 'boss', done: false
    };
    telegraphs.push(t);
    return t;
  }

  function spawnEnemyShot(x, y, z, dx, dy, dz, speed, damage, color, radius) {
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var group = new THREE.Group();
    var core = new THREE.Mesh(shotGeoCore, shotMatCore);
    core.scale.setScalar(1.05);
    group.add(core);
    var glow = SB.sprite(SB.tex.glow, color || 0xff70dc, 1.35, 1.35, 0.62, true);
    group.add(glow);
    var halo = SB.sprite(SB.tex.spark, 0xffe4fb, 0.4, 0.4, 0.8, true);
    group.add(halo);
    group.position.set(x, y, z);
    scene.add(group);
    enemyShots.push({
      group: group, glowMat: glow.material, haloMat: halo.material,
      vel: new THREE.Vector3(dx / len * speed, dy / len * speed, dz / len * speed),
      radius: radius || 0.42, damage: damage || 12, life: 5.5, t: 0, spin: Math.random() * TAU
    });
  }

  function spawnPlayerShot(dir) {
    var group = new THREE.Group();
    var slash = SB.sprite(SB.tex.slashPlayer, 0xffffff, 3.15, 2.25, 0.95, true);
    slash.material.depthTest = false; slash.material.rotation = -0.5; slash.renderOrder = 16;
    group.add(slash);
    var glow = SB.sprite(SB.tex.glow, 0x9fe6ff, 1.8, 1.2, 0.5, true);
    group.add(glow);
    group.position.set(P.pos.x + dir.x * 1.15, 1.05 + P.y * 0.55, P.pos.z + dir.z * 1.15);
    scene.add(group);
    playerShots.push({
      group: group, spriteMat: slash.material, glowMat: glow.material,
      dir: dir.clone(), speed: 24, life: 1.16, damage: 96, radius: 1.08,
      hit: new Set(), trail: 0, t: 0, spin: 0
    });
  }

  function removeShot(shot) {
    scene.remove(shot.group);
    if (shot.glowMat) shot.glowMat.dispose();
    if (shot.haloMat) shot.haloMat.dispose();
  }
  function clearEnemyShots() {
    for (var i = 0; i < enemyShots.length; i++) removeShot(enemyShots[i]);
    enemyShots.length = 0;
  }
  function removePlayerShot(shot) {
    scene.remove(shot.group);
    if (shot.spriteMat) shot.spriteMat.dispose();
    if (shot.glowMat) shot.glowMat.dispose();
  }
  function clearPlayerShots() {
    for (var i = 0; i < playerShots.length; i++) removePlayerShot(playerShots[i]);
    playerShots.length = 0;
  }
  function removeTelegraph(t) {
    if (!t) return;
    scene.remove(t.group);
    t.ringMat.dispose(); t.discMat.dispose();
  }
  function clearTelegraphs() {
    for (var i = 0; i < telegraphs.length; i++) removeTelegraph(telegraphs[i]);
    telegraphs.length = 0;
  }
  function removeRing(r) {
    scene.remove(r.mesh); r.mat.dispose();
  }
  function clearFloatTexts() {
    for (var i = 0; i < floatTexts.length; i++) {
      var f = floatTexts[i];
      scene.remove(f.sprite); f.mat.dispose(); f.tex.dispose();
    }
    floatTexts.length = 0;
  }
  function clearRings() {
    for (var i = 0; i < rings.length; i++) removeRing(rings[i]);
    rings.length = 0;
  }
  function clearParticles() {
    particles.length = 0;
    if (particleAttr) {
      for (var i = 0; i < FX_MAX; i++) { particleAttr.array[i * 3] = 0; particleAttr.array[i * 3 + 1] = -999; particleAttr.array[i * 3 + 2] = 0; }
      particleAttr.needsUpdate = true;
      if (particleColAttr) particleColAttr.needsUpdate = true;
    }
  }

  function spawnPickupObj(type, x, z) {
    var model = SB.buildPickup(type);
    model.group.position.set(x, 1.0, z);
    scene.add(model.group);
    pickups.push({ type: type, x: x, z: z, model: model, phase: Math.random() * TAU, t: 0, baseY: 0.95 });
  }
  function removePickup(p) {
    scene.remove(p.model.group);
    disposeGroup(p.model.group);
  }
  function clearPickups() {
    for (var i = 0; i < pickups.length; i++) removePickup(pickups[i]);
    pickups.length = 0;
  }

  function disposeGroup(root) {
    if (!root) return;
    var geos = new Set(), mats = new Set();
    root.traverse(function (o) {
      if (o.isMesh || o.isSprite) {
        if (o.geometry && !o.isSprite) geos.add(o.geometry);
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(function (m) { if (m !== SB.outlineMat) mats.add(m); });
          else if (o.material !== SB.outlineMat) mats.add(o.material);
        }
      }
    });
    geos.forEach(function (g) { try { g.dispose(); } catch (e) { } });
    mats.forEach(function (m) { try { m.dispose(); } catch (e) { } });
  }

  function updateFX(dt) {
    // 粒子
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.025 && p.gravity > 0) { p.y = 0.025; p.vy *= -0.32; p.vx *= 0.7; p.vz *= 0.68; }
    }
    if (particleAttr) {
      var n = particles.length;
      for (var j = 0; j < FX_MAX; j++) {
        if (j < n) {
          var q = particles[j];
          particleAttr.array[j * 3] = q.x; particleAttr.array[j * 3 + 1] = q.y; particleAttr.array[j * 3 + 2] = q.z;
          var fade = clamp(q.life / q.max, 0, 1);
          particleColAttr.array[j * 3] = q.color.r * fade;
          particleColAttr.array[j * 3 + 1] = q.color.g * fade;
          particleColAttr.array[j * 3 + 2] = q.color.b * fade;
        } else {
          particleAttr.array[j * 3] = 0; particleAttr.array[j * 3 + 1] = -999; particleAttr.array[j * 3 + 2] = 0;
          particleColAttr.array[j * 3] = 0; particleColAttr.array[j * 3 + 1] = 0; particleColAttr.array[j * 3 + 2] = 0;
        }
      }
      particleAttr.needsUpdate = true; particleColAttr.needsUpdate = true;
    }
    // 光环
    for (var k = rings.length - 1; k >= 0; k--) {
      var r = rings[k];
      r.t += dt;
      var kk = clamp(r.t / r.dur, 0, 1);
      r.mesh.scale.setScalar(lerp(r.r0, r.r1, easeOut(kk)));
      r.mat.opacity = r.opacity * Math.pow(1 - kk, 1.4);
      if (r.t >= r.dur) { removeRing(r); rings.splice(k, 1); }
    }
    // 浮字
    for (var f = floatTexts.length - 1; f >= 0; f--) {
      var ft = floatTexts[f];
      ft.t += dt;
      ft.sprite.position.y += ft.vy * dt;
      var fk = clamp(ft.t / ft.dur, 0, 1);
      ft.mat.opacity = 1 - Math.pow(fk, 2.2);
      var s = 1 + Math.sin(Math.min(1, fk * 2.4) * Math.PI * 0.5) * 0.24;
      ft.sprite.scale.set(ft.baseX * s, ft.baseY * s, 1);
      if (ft.t >= ft.dur) {
        scene.remove(ft.sprite); ft.mat.dispose(); ft.tex.dispose();
        floatTexts.splice(f, 1);
      }
    }
  }

  function updateEnemyShots(dt) {
    for (var i = enemyShots.length - 1; i >= 0; i--) {
      var s = enemyShots[i];
      s.t += dt; s.life -= dt;
      s.group.position.addScaledVector(s.vel, dt);
      s.spin += dt * 6;
      s.group.scale.setScalar(1 + Math.sin(s.spin) * 0.008);
      var px = s.group.position.x, py = s.group.position.y, pz = s.group.position.z;
      var cy = P.y + 1.0;
      var dx = px - P.pos.x, dy = py - cy, dz = pz - P.pos.z;
      var rr = s.radius + 0.52;
      if (!P.dead && dx * dx + dy * dy + dz * dz < rr * rr) {
        var hit = hurtPlayer(s.damage, { x: px, z: pz });
        if (hit) { removeShot(s); enemyShots.splice(i, 1); continue; }
      }
      if (s.life <= 0 || px * px + pz * pz > 40 * 40 || py < -2 || py > 20) {
        removeShot(s); enemyShots.splice(i, 1);
      }
    }
  }

  function updatePlayerShots(dt) {
    for (var i = playerShots.length - 1; i >= 0; i--) {
      var s = playerShots[i];
      s.t += dt; s.life -= dt;
      s.group.position.x += s.dir.x * s.speed * dt;
      s.group.position.z += s.dir.z * s.speed * dt;
      s.spriteMat.rotation += dt * 5.2;
      s.spriteMat.opacity = 0.92 - clamp(s.t / 1.2, 0, 1) * 0.35;
      s.trail -= dt;
      if (s.trail <= 0) {
        s.trail = 0.045;
        spawnBurst(s.group.position.x, s.group.position.y, s.group.position.z, 0x9feaff, 2, 1.2, 0.3, 0.2);
      }
      // 命中敌人
      for (var e = 0; e < enemies.length; e++) {
        var en = enemies[e];
        if (en.dead || s.hit.has(en)) continue;
        if (dist2(s.group.position.x, s.group.position.z, en.pos.x, en.pos.z) < en.radius + s.radius) {
          s.hit.add(en);
          applyDamageToEnemy(en, s.damage, false, true);
          spawnBurst(en.pos.x, en.centerY, en.pos.z, 0x9feaff, 8, 3.5, 0.35, 1.2);
          window.BellAudio.sfx('skillHit');
          spawnRing(en.pos.x, en.pos.z, 0.25, 1.3, 0x8fe4ff, 0.26, 0.065, 0.55);
        }
      }
      // 命中 Boss
      if (B && B.active && B.fighting && !B.dead && !B.invuln && !s.hit.has(B)) {
        if (dist2(s.group.position.x, s.group.position.z, B.pos.x, B.pos.z) < 1.25 + s.radius) {
          s.hit.add(B);
          damageBoss(s.damage, false);
          spawnBurst(B.pos.x, 2.5, B.pos.z, 0x9feaff, 14, 5, 0.4, 1.5);
          spawnRing(B.pos.x, B.pos.z, 0.4, 2.1, 0x9feaff, 0.32, 0.07, 0.55);
          window.BellAudio.sfx('skillHit');
        }
      }
      var px = s.group.position.x, pz = s.group.position.z;
      if (s.life <= 0 || px * px + pz * pz > 40 * 40) {
        removePlayerShot(s); playerShots.splice(i, 1);
      }
    }
  }

  function updateTelegraphs(dt) {
    for (var i = telegraphs.length - 1; i >= 0; i--) {
      var t = telegraphs[i];
      if (t.done) {
        // 爆炸后短暂保留
        t.t += dt;
        if (t.t > 0.12) { removeTelegraph(t); telegraphs.splice(i, 1); }
        continue;
      }
      t.t += dt;
      var k = clamp(t.t / t.fuse, 0, 1);
      var pulse = 0.72 + 0.24 * Math.sin(t.t * 16);
      t.ringMat.opacity = pulse;
      t.ring.scale.setScalar(t.radius * (1 + 0.022 * Math.sin(t.t * 11)));
      t.disc.scale.setScalar(t.radius * (0.15 + 0.85 * easeIn(k)));
      t.discMat.opacity = 0.08 + 0.24 * k;
      if (t.t >= t.fuse) {
        t.done = true; t.t = 0;
        t.ring.scale.setScalar(t.radius); t.ringMat.opacity = 0.85; t.disc.scale.setScalar(t.radius);
        t.discMat.opacity = 0.28;
        spawnRing(t.x, t.z, t.radius * 0.35, t.radius * 1.16, t.color, 0.38, 0.075, 0.8);
        spawnBurst(t.x, 0.7, t.z, t.color, t.kind === 'boss' ? 26 : 14, 6.5, 0.62, 3.5);
        spawnRing(t.x, t.z, t.radius * 0.1, t.radius * 0.55, 0xffffff, 0.25, 0.08, 0.45);
        G.shake = Math.max(G.shake, t.kind === 'boss' ? 0.5 : 0.22);
        window.BellAudio.sfx('explode');
        if (!P.dead && Math.hypot(P.pos.x - t.x, P.pos.z - t.z) <= t.radius && P.y < 1.55) {
          hurtPlayer(t.damage, { x: t.x, z: t.z });
        }
        t.ring.visible = false; t.disc.visible = false;
      }
    }
  }

  /* =========================================================
     镜头
     ========================================================= */
  function cameraBlockersT(look, pos) {
    var dir = camDirTmp.copy(pos).sub(look);
    var best = 1;
    if (!SB.cameraBlockers) return 1;
    for (var b = 0; b < SB.cameraBlockers.length; b++) {
      var box = SB.cameraBlockers[b];
      var tmin = 0, tmax = 1, hit = true;
      var axes = [
        { a: look.x, d: dir.x, lo: box.x0, hi: box.x1 },
        { a: look.y, d: dir.y, lo: box.y0, hi: box.y1 },
        { a: look.z, d: dir.z, lo: box.z0, hi: box.z1 }
      ];
      for (var k = 0; k < 3; k++) {
        var ax = axes[k];
        if (Math.abs(ax.d) < 0.00001) {
          if (ax.a < ax.lo || ax.a > ax.hi) { hit = false; break; }
        } else {
          var t1 = (ax.lo - ax.a) / ax.d, t2 = (ax.hi - ax.a) / ax.d;
          if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }
          if (t1 > tmin) tmin = t1;
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) { hit = false; break; }
        }
      }
      if (hit && tmin > 0.02 && tmin < best) best = tmin;
    }
    return best;
  }

  function computeCameraDesired(outPos, outLook) {
    var t = G.time;
    var fov = 42, lambda = 7.5;
    if (G.phase === 'title') {
      if (camera.aspect < 0.8) {
        // 竖屏标题：把镜头拉远一些并让角色落在画面下半部，避免角色完全出画
        outPos.set(P.pos.x - 1.5 + Math.sin(t * 0.22) * 0.08, 2.05 + Math.sin(t * 0.17) * 0.04, P.pos.z + 5.35);
        outLook.set(P.pos.x + 0.18, 2.12, P.pos.z - 2.2);
        fov = 46; lambda = 2.6;
      } else {
        outPos.set(P.pos.x - 2.85 + Math.sin(t * 0.22) * 0.12, 2.22 + Math.sin(t * 0.17) * 0.05, P.pos.z + 4.95);
        outLook.set(P.pos.x - 1.15, 1.5, P.pos.z - 2.8);
        fov = 37; lambda = 2.6;
      }
    } else if (G.cinematic && G.cinematic.type === 'bossIntro') {
      var tt = G.cinematic.t;
      var ang = -0.16 + smooth(clamp(tt / G.cinematic.dur, 0, 1)) * 0.28;
      outPos.set(B.pos.x + Math.sin(ang) * 11.4, 4.8 + Math.sin(tt * 0.4) * 0.18, B.pos.z + Math.cos(ang) * 11.4);
      outLook.set(B.pos.x, 2.75, B.pos.z - 0.2);
      fov = 40; lambda = 3.0;
    } else if (G.cinematic && G.cinematic.type === 'bossDeath') {
      var cxm = B.pos.x * 0.65 + P.pos.x * 0.35, czm = B.pos.z * 0.65 + P.pos.z * 0.35;
      var a = t * 0.2 + 0.4;
      outPos.set(cxm + Math.sin(a) * 8.8, 4.7, czm + Math.cos(a) * 8.8);
      outLook.set(cxm, 2.45, czm);
      fov = 36; lambda = 2.2;
    } else if (G.cinematic && G.cinematic.type === 'defeat') {
      var a2 = t * 0.18 + 0.6;
      outPos.set(P.pos.x + Math.sin(a2) * 6.6, 2.35, P.pos.z + Math.cos(a2) * 6.6);
      outLook.set(P.pos.x, 0.85, P.pos.z);
      fov = 38; lambda = 2.4;
    } else if (G.cutin) {
      var k = clamp(G.cutin.t / G.cutin.dur, 0, 1);
      var angC = cam.yaw + 0.45 + k * 0.22;
      var tgtY = P.y * 0.6 + 1.32;
      outPos.set(P.pos.x + Math.sin(angC) * 4.9, tgtY + 0.55, P.pos.z + Math.cos(angC) * 4.9);
      outLook.set(P.pos.x, tgtY, P.pos.z);
      fov = 35; lambda = 6.5;
    } else if (G.phase === 'victory') {
      var av = t * 0.22 + 0.7;
      outPos.set(P.pos.x + Math.sin(av) * 7.8, 3.35, P.pos.z + Math.cos(av) * 7.8);
      outLook.set(P.pos.x, 1.1, P.pos.z);
      fov = 38; lambda = 2.2;
    } else {
      // 第三人称跟随
      var ty = 1.28 + P.y * 0.6;
      var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      outPos.set(P.pos.x + Math.sin(cam.yaw) * cp * cam.dist, ty + sp * cam.dist, P.pos.z + Math.cos(cam.yaw) * cp * cam.dist);
      outLook.set(P.pos.x, ty + 0.12, P.pos.z);
      fov = 42 + (P.dashT > 0 ? 3.2 : 0);
      lambda = 8;
    }
    // 不在建筑里
    var hitT = cameraBlockersT(outLook, outPos);
    if (hitT < 1) {
      var ndx = outPos.x - outLook.x, ndy = outPos.y - outLook.y, ndz = outPos.z - outLook.z;
      var nt = Math.max(0.08, hitT - 0.035);
      outPos.set(outLook.x + ndx * nt, outLook.y + ndy * nt, outLook.z + ndz * nt);
    }
    if (outPos.y < 0.45) outPos.y = 0.45;
    return { fov: fov, lambda: lambda };
  }

  function updateCamera(dt) {
    if (!camera || !cam || !P) return;
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.6);
    // 方向键旋转镜头
    if (G.phase === 'playing' && !G.cinematic && !G.cutin && G.lockTimer <= 0) {
      var yawIn = (input.keys.ArrowLeft ? 1 : 0) - (input.keys.ArrowRight ? 1 : 0);
      var pitchIn = (input.keys.ArrowUp ? 1 : 0) - (input.keys.ArrowDown ? 1 : 0);
      if (yawIn) cam.yaw += yawIn * 1.75 * dt;
      if (pitchIn) cam.pitch = clamp(cam.pitch + pitchIn * 1.1 * dt, 0.10, 1.02);
    }
    var info = computeCameraDesired(scratchV, scratchV2);
    if (cam.snap) {
      cam.pos.copy(scratchV); cam.look.copy(scratchV2); cam.fov = info.fov; cam.snap = false;
    } else {
      var k = 1 - Math.exp(-info.lambda * dt);
      cam.pos.lerp(scratchV, k); cam.look.lerp(scratchV2, 1 - Math.exp(-Math.max(info.lambda, 5.5) * dt));
      cam.fov = damp(cam.fov, info.fov, 4.5, dt);
    }
    camera.position.copy(cam.pos);
    if (G.shake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * G.shake * 0.22;
      camera.position.y += (Math.random() - 0.5) * G.shake * 0.18;
      camera.position.z += (Math.random() - 0.5) * G.shake * 0.1;
    }
    camera.lookAt(cam.look);
    if (Math.abs(camera.fov - cam.fov) > 0.01) {
      camera.fov = cam.fov;
      camera.updateProjectionMatrix();
    }
  }

  /* =========================================================
     主角动画与外观
     ========================================================= */
  function updateHeroSlash() {
    if (!heroSlash) return;
    var visible = false, opacity = 0, rot = 0, sx = 3.0, sy = 2.2;
    if (G.cutin) {
      var cp = clamp(G.cutin.t / G.cutin.dur, 0, 1);
      if (cp < 0.75) {
        visible = true; opacity = 0.75; rot = -0.2; sx = 3.8; sy = 2.9;
      }
    } else if (P.attack.active) {
      var idx = P.attack.index;
      var p = clamp(P.attack.t / P.attack.dur, 0, 1);
      if (p > 0.06 && p < 0.8) {
        var k = clamp((p - 0.06) / 0.74, 0, 1);
        visible = true; opacity = 0.88 * Math.sin(k * Math.PI);
        if (idx === 0) { rot = -0.8 + k * 1.65; sx = 3.0; sy = 2.25; }
        else if (idx === 1) { rot = 0.8 - k * 1.65; sx = 3.0; sy = 2.25; }
        else { rot = -0.15 + k * 0.3; sx = 3.55; sy = 2.85; }
      }
    } else if (P.castT > 0) {
      var ck = clamp(P.castT / 0.28, 0, 1);
      visible = true; opacity = 0.65 * Math.sin(ck * Math.PI); rot = 0.25; sx = 3.1; sy = 2.0;
    }
    heroSlash.visible = visible;
    if (visible) {
      heroSlash.material.opacity = opacity;
      heroSlash.material.rotation = rot;
      heroSlash.scale.set(sx, sy, 1);
    }
  }

  function updateHeroVisual(dt) {
    if (!heroRig || !P) return;
    var rig = heroRig, R = SB.HERO_REST, t = G.time;
    var moving = P.moving && P.onGround && !P.attack.active && P.castT <= 0 && P.dashT <= 0;

    var armRx = R.armRx, armRz = R.armRz, armLx = R.armLx, armLz = R.armLz;
    var elbowRx = R.elbowRx, elbowLx = R.elbowLx;
    var swordRx = R.swordRx, swordRy = 0, swordRz = R.swordRz;
    var bodyX = 0, bodyY = 0, bodyZ = 0, bodyYPos = 0;
    var legLx = 0, legRx = 0, headX = R.headX, headZ = R.headZ;
    var lambda = 12;

    if (P.dead) {
      // 倒地保持，不再重设姿势
      P.moving = false;
      updateHeroSlash();
      return;
    } else if (G.cutin) {
      armRx = -2.45; armRz = 0.16; elbowRx = -0.1; swordRx = 0.05; swordRz = -0.1;
      armLx = -0.6; armLz = -0.9; elbowLx = -0.35;
      bodyY = -0.35; bodyX = 0.02; legLx = -0.2; legRx = 0.25; headZ = -0.06; legRx = 0.28;
      bodyYPos = 0.055 + Math.sin(t * 8) * 0.01;
      lambda = 16;
    } else if (P.dashT > 0) {
      bodyX = 0.36; armLx = 0.95; armLz = -0.3; armRx = 0.75; armRz = 0.45;
      elbowRx = -0.1; elbowLx = -0.1; swordRx = 0.05; swordRz = -0.4;
      legLx = -0.55; legRx = 0.45; lambda = 22;
    } else if (P.attack.active) {
      var idx = P.attack.index;
      var p = clamp(P.attack.t / P.attack.dur, 0, 1);
      var e = smooth(clamp((p - 0.04) / 0.68, 0, 1));
      legLx = -0.27; legRx = 0.3;
      if (idx < 2) {
        armRx = -1.25; armRz = 0.02; elbowRx = -0.25; swordRx = 0.1; swordRz = -0.05;
        bodyY = idx === 0 ? lerp(-0.78, 0.8, e) : lerp(0.78, -0.8, e);
        armLx = -0.45; armLz = -0.85; elbowLx = -0.5; bodyX = 0.04; headX = 0;
      } else {
        armRx = lerp(-2.45, -0.45, e); armRz = 0.08; elbowRx = -0.18;
        swordRx = lerp(0.32, 0.05, e); swordRz = -0.08;
        bodyY = lerp(0.18, -0.12, e); bodyX = lerp(-0.06, 0.1, e);
        armLx = -0.7; armLz = -0.35; elbowLx = -0.4; legLx = -0.2; legRx = 0.25;
      }
      lambda = 20;
    } else if (P.castT > 0) {
      armRx = -2.05; armRz = 0.12; elbowRx = -0.15; swordRx = 0.05; swordRz = -0.15;
      bodyY = -0.25; bodyX = 0.02; armLx = -0.3; armLz = -0.55; legLx = -0.2; legRx = 0.25;
      lambda = 20;
    } else if (!P.onGround) {
      legLx = -0.35; legRx = 0.3; armLx = 0.25; armLz = -0.65;
      armRx = -0.15; armRz = 0.6; elbowRx = -0.5; bodyX = P.vy < 0 ? 0.08 : -0.04; lambda = 10;
    } else if (moving) {
      P.walkT += dt * 8.2;
      var s = Math.sin(P.walkT);
      legLx = -s * 0.68; legRx = s * 0.68;
      armLx = s * 0.55; armLz = R.armLz;
      armRx = R.armRx - s * 0.28; armRz = R.armRz + 0.03;
      elbowLx = R.elbowLx - Math.max(0, -s) * 0.35; elbowRx = R.elbowRx - Math.max(0, s) * 0.2;
      bodyYPos = Math.abs(Math.cos(P.walkT)) * 0.035; bodyX = 0.07; bodyZ = s * 0.025;
      headX = R.headX - 0.02; headZ = R.headZ - s * 0.02; lambda = 16;
    } else {
      bodyYPos = Math.sin(t * 2.0) * 0.006;
      armLx = R.armLx + Math.sin(t * 1.6) * 0.015;
      armRx = R.armRx + Math.sin(t * 1.6 + 0.6) * 0.015;
      bodyZ = Math.sin(t * 0.9) * 0.008;
      headX = R.headX + Math.sin(t * 0.6) * 0.01;
      headZ = R.headZ + Math.sin(t * 0.8) * 0.012;
      lambda = 8;
    }

    rig.body.position.y = damp(rig.body.position.y, bodyYPos, 16, dt);
    rig.body.rotation.x = damp(rig.body.rotation.x, bodyX, lambda, dt);
    rig.body.rotation.y = damp(rig.body.rotation.y, bodyY, lambda * 1.15, dt);
    rig.body.rotation.z = damp(rig.body.rotation.z, bodyZ, 10, dt);
    rig.armR.rotation.x = damp(rig.armR.rotation.x, armRx, lambda, dt);
    rig.armR.rotation.z = damp(rig.armR.rotation.z, armRz, lambda, dt);
    rig.armL.rotation.x = damp(rig.armL.rotation.x, armLx, lambda, dt);
    rig.armL.rotation.z = damp(rig.armL.rotation.z, armLz, lambda, dt);
    rig.elbowR.rotation.x = damp(rig.elbowR.rotation.x, elbowRx, lambda, dt);
    rig.elbowL.rotation.x = damp(rig.elbowL.rotation.x, elbowLx, lambda, dt);
    rig.sword.rotation.x = damp(rig.sword.rotation.x, swordRx, lambda, dt);
    rig.sword.rotation.z = damp(rig.sword.rotation.z, swordRz, lambda, dt);
    rig.legL.rotation.x = damp(rig.legL.rotation.x, legLx, 20, dt);
    rig.legR.rotation.x = damp(rig.legR.rotation.x, legRx, 20, dt);
    rig.head.rotation.x = damp(rig.head.rotation.x, headX, 8, dt);
    rig.head.rotation.z = damp(rig.head.rotation.z, headZ, 8, dt);

    // 双马尾与呆毛
    var trail = (P.attack.active || P.dashT > 0 || moving || G.cutin) ? 0.17 : 0;
    rig.tailL.rotation.x = damp(rig.tailL.rotation.x, trail + Math.sin(t * 1.9 + 0.4) * 0.05, 8, dt);
    rig.tailR.rotation.x = damp(rig.tailR.rotation.x, trail + Math.sin(t * 1.9 + 1.4) * 0.05, 8, dt);
    rig.tailL.rotation.z = damp(rig.tailL.rotation.z, Math.sin(t * 1.4) * 0.075 - (moving ? 0.07 : 0) - (P.dashT > 0 ? 0.12 : 0), 8, dt);
    rig.tailR.rotation.z = damp(rig.tailR.rotation.z, Math.sin(t * 1.4 + 0.7) * 0.075 + (moving ? 0.07 : 0) + (P.dashT > 0 ? 0.12 : 0), 8, dt);
    rig.ahoge.rotation.z = Math.sin(t * 2.4) * 0.13 + (moving ? 0.14 : 0);
    rig.ahoge.rotation.x = Math.sin(t * 1.7) * 0.08;
    rig.bladeGlow.material.opacity = 0.28 + Math.sin(t * 4.0) * 0.08 + (P.attack.active ? 0.16 : 0);

    // 眨眼
    P.blinkT -= dt;
    if (P.blinkT <= 0) { P.blinkT = 2.1 + Math.random() * 3.2; P.blinking = 0.13; }
    if (P.blinking > 0) {
      P.blinking -= dt;
      if (rig.faceMat.map !== rig.faceBlink) { rig.faceMat.map = rig.faceBlink; rig.faceMat.needsUpdate = true; }
    } else if (rig.faceMat.map !== rig.faceOpen) {
      rig.faceMat.map = rig.faceOpen; rig.faceMat.needsUpdate = true;
    }

    rig.root.position.set(P.pos.x, P.y, P.pos.z);
    rig.root.rotation.y = P.facing;
    heroShadow.position.set(P.pos.x, 0.019, P.pos.z);
    heroShadow.material.opacity = 0.82 * clamp(1 - P.y * 0.22, 0.32, 1);
    updateHeroSlash();
  }

  /* =========================================================
     主角动作
     ========================================================= */
  function createPlayerState() {
    return {
      pos: new THREE.Vector3(SB.LOC.start.x, 0, SB.LOC.start.z), y: 0, vy: 0, onGround: true,
      facing: TITLE_FACING, hp: 100, maxHp: 100, energy: 0,
      invuln: 0, dashT: 0, dashCd: 0, dashCdMax: DASH_CD, dashDir: new THREE.Vector3(),
      skillCd: 0, skillCdMax: SKILL_CD, castT: 0, dead: false, deadT: 0,
      attack: { active: false, index: 0, t: 0, dur: 0, hitT: 0, hitDone: false, queued: false },
      chainTimer: 0, comboNext: 0, walkT: 0, moving: false, blinkT: 1.8, blinking: 0
    };
  }

  function canAct() {
    return G.phase === 'playing' && !G.cinematic && !G.cutin && !P.dead && G.lockTimer <= 0 && !anyModalOpen();
  }

  function getMoveInput() {
    var x = 0, y = 0;
    if (input.keys.KeyW) y += 1;
    if (input.keys.KeyS) y -= 1;
    if (input.keys.KeyD) x += 1;
    if (input.keys.KeyA) x -= 1;
    x += input.joy.x; y += input.joy.y;
    var len = Math.sqrt(x * x + y * y);
    if (len > 1) { x /= len; y /= len; }
    return { x: x, y: y, len: Math.min(1, len) };
  }

  function inputToWorld(x, y, out) {
    var sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    // forward = (-sin, -cos)，right = (cos, -sin)
    out.x = cy * x - sy * y;
    out.z = -sy * x - cy * y;
    return out;
  }

  function findNearestTarget(maxDist) {
    var best = null, bestD = maxDist;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var d = dist2(P.pos.x, P.pos.z, e.pos.x, e.pos.z);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (B && B.active && B.fighting && !B.dead && !B.invuln) {
      var bd = dist2(P.pos.x, P.pos.z, B.pos.x, B.pos.z) - 0.9;
      if (bd < bestD) { bestD = bd; best = B; }
    }
    return best;
  }
  function aimAtNearest(maxDist) {
    var target = findNearestTarget(maxDist);
    if (!target) return false;
    var tx = target === B ? B.pos.x : target.pos.x;
    var tz = target === B ? B.pos.z : target.pos.z;
    P.facing = Math.atan2(tx - P.pos.x, tz - P.pos.z);
    return true;
  }

  function registerComboHit() {
    G.combo++;
    G.comboTimer = 2.35;
    if (G.combo > G.maxCombo) G.maxCombo = G.combo;
  }
  function addEnergy(amount) {
    if (P.energy >= 100) return;
    P.energy = clamp(P.energy + amount, 0, 100);
    if (P.energy >= 100) tutorialUlt();
  }
  function healPlayer(amount) {
    P.hp = clamp(P.hp + amount, 0, P.maxHp);
  }
  function denySkill(el, msg) {
    if (el) {
      el.classList.remove('denied');
      void el.offsetWidth;
      el.classList.add('denied');
      setTimeout(function () { if (el) el.classList.remove('denied'); }, 360);
    }
    window.BellAudio.sfx('deny');
    if (msg) toast(msg, 'cyan');
  }

  function startAttack(idx) {
    P.attack.active = true; P.attack.index = idx; P.attack.t = 0;
    P.attack.dur = ATTACK_DUR[idx]; P.attack.hitT = ATTACK_HIT[idx];
    P.attack.hitDone = false; P.attack.queued = false;
    P.chainTimer = 0; P.castT = 0; P.comboNext = (idx + 1) % 3;
    aimAtNearest(6.4);
    window.BellAudio.sfx('slash', idx);
  }

  function requestAttack() {
    if (!canAct()) return;
    if (P.dashT > 0) return;
    if (P.attack.active) { P.attack.queued = true; return; }
    if (P.castT > 0) return;
    var idx = P.chainTimer > 0 ? P.comboNext : 0;
    startAttack(idx);
  }

  function requestSkill() {
    if (!canAct()) return;
    if (P.dashT > 0 || P.castT > 0) return;
    if (P.skillCd > 0) { denySkill(dom.skSkill); return; }
    if (P.energy < SKILL_COST) { denySkill(dom.skSkill, '星辉不足'); return; }
    P.energy -= SKILL_COST;
    P.skillCd = SKILL_CD;
    P.attack.active = false; P.attack.queued = false; P.chainTimer = 0; P.comboNext = 0;
    P.castT = 0.28;
    aimAtNearest(14.5);
    var dir = new THREE.Vector3(Math.sin(P.facing), 0, Math.cos(P.facing));
    spawnPlayerShot(dir);
    spawnRing(P.pos.x + dir.x * 0.9, P.pos.z + dir.z * 0.9, 0.35, 1.6, 0x9feaff, 0.28, 0.065, 0.55);
    spawnBurst(P.pos.x + dir.x * 1.15, 1.05, P.pos.z + dir.z * 1.15, 0xa9ecff, 10, 4.5, 0.35, 0.6);
    window.BellAudio.sfx('skill');
    G.shake = Math.max(G.shake, 0.16);
  }

  function requestDash() {
    if (!canAct()) return;
    if (P.dashCd > 0 || P.dashT > 0) return;
    var mv = getMoveInput();
    var dir = scratchV.set(0, 0, 0);
    if (mv.len > 0.05) { inputToWorld(mv.x, mv.y, dir); dir.normalize(); }
    else { dir.set(Math.sin(P.facing), 0, Math.cos(P.facing)); }
    P.dashDir.copy(dir);
    P.dashT = DASH_TIME; P.dashCd = DASH_CD; P.invuln = Math.max(P.invuln, 0.34);
    P.attack.active = false; P.attack.queued = false; P.castT = 0; P.chainTimer = 0;
    P.facing = Math.atan2(dir.x, dir.z);
    spawnBurst(P.pos.x, 0.8 + P.y, P.pos.z, 0x9fe8ff, 12, 3.2, 0.34, 1.2);
    spawnRing(P.pos.x, P.pos.z, 0.2, 1.2, 0x9fe8ff, 0.25, 0.065, 0.45);
    window.BellAudio.sfx('dash');
    G.shake = Math.max(G.shake, 0.12);
  }

  function requestJump() {
    if (!canAct()) return;
    if (!P.onGround || P.attack.active || P.castT > 0 || P.dashT > 0) return;
    P.vy = JUMP_V; P.onGround = false;
    window.BellAudio.sfx('jump');
    spawnBurst(P.pos.x, 0.15, P.pos.z, 0xfff0dc, 5, 1.6, 0.28, 0.8);
  }

  function requestUltimate() {
    if (!canAct()) return;
    if (P.energy < 100) { denySkill(dom.skUlt, '星辉尚未充满'); return; }
    P.energy = 0;
    G.tutorial.ult = false;
    P.attack.active = false; P.attack.queued = false; P.castT = 0; P.chainTimer = 0; P.dashT = 0;
    P.invuln = Math.max(P.invuln, 2.7);
    G.cutin = { t: 0, dur: 1.55, damageTime: 0.92, damaged: false };
    hideTip(); setHudHidden(true);
    showCutin();
    window.BellAudio.sfx('ultStart');
    G.shake = Math.max(G.shake, 0.25);
    aimAtNearest(16);
  }

  function updateAttack(dt) {
    if (!P.attack.active) {
      if (P.chainTimer > 0) {
        P.chainTimer -= dt;
        if (P.chainTimer <= 0) { P.chainTimer = 0; P.comboNext = 0; }
      }
      return;
    }
    var a = P.attack;
    a.t += dt;
    if (!a.hitDone && a.t >= a.hitT) {
      a.hitDone = true;
      doMeleeHit(a.index);
    }
    if (a.queued && a.index < 2 && a.t >= a.dur * 0.62) {
      var next = a.index + 1;
      a.active = false;
      startAttack(next);
      return;
    }
    if (a.t >= a.dur) {
      var last = a.index;
      a.active = false; a.queued = false;
      P.comboNext = (last + 1) % 3; P.chainTimer = 0.85;
    }
  }

  function doMeleeHit(index) {
    var dmg = ATTACK_DMG[index], range = ATTACK_RANGE[index], half = ATTACK_ARC[index];
    var fx = Math.sin(P.facing), fz = Math.cos(P.facing), cosHalf = Math.cos(half);
    var hitAny = false, energyGain = 0, hitCount = 0;
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) continue;
      var dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d - e.radius > range) continue;
      var dot = d > 0.001 ? (dx * fx + dz * fz) / d : 1;
      if (d > 1.75 && dot < cosHalf) continue;
      var crit = Math.random() < 0.17;
      var val = Math.round(dmg * (crit ? 1.65 : 1) * (0.94 + Math.random() * 0.12));
      applyDamageToEnemy(e, val, crit, false);
      hitAny = true; hitCount++; energyGain += index === 2 ? 12 : 8;
    }
    if (B && B.active && B.fighting && !B.dead && !B.invuln) {
      var bdx = B.pos.x - P.pos.x, bdz = B.pos.z - P.pos.z;
      var bd = Math.sqrt(bdx * bdx + bdz * bdz);
      if (bd - 1.15 <= range) {
        var bdot = bd > 0.001 ? (bdx * fx + bdz * fz) / bd : 1;
        if (bd < 2.05 || bdot >= cosHalf) {
          var bcrit = Math.random() < 0.17;
          var bval = Math.round(dmg * (bcrit ? 1.65 : 1) * (0.94 + Math.random() * 0.12));
          damageBoss(bval, bcrit);
          hitAny = true; hitCount++; energyGain += index === 2 ? 14 : 9;
        }
      }
    }
    if (hitAny) {
      addEnergy(energyGain);
      if (index === 2) {
        G.shake = Math.max(G.shake, 0.38);
        spawnRing(P.pos.x + fx * 1.9, P.pos.z + fz * 1.9, 0.3, 2.8, 0xffe2aa, 0.32, 0.065, 0.5);
      } else {
        G.shake = Math.max(G.shake, 0.10 + hitCount * 0.02);
      }
    }
  }

  /* =========================================================
     伤害结算
     ========================================================= */
  function applyDamageToEnemy(e, dmg, crit, fromSkill) {
    if (!e || e.dead) return;
    e.hp -= dmg;
    e.hitFlash = 0.2;
    e.aggro = true;
    registerComboHit();
    G.score += Math.round(dmg * 2 * (crit ? 1.2 : 1));
    tutorialCombat();
    spawnFloatText(e.pos.x, e.centerY + 0.62, e.pos.z, (crit ? '暴击 ' : '') + dmg, crit ? '#ffe08a' : '#fff5fc', crit);
    spawnBurst(e.pos.x, e.centerY, e.pos.z, e.type === 'shade' ? 0xc56bff : 0xff83df, crit ? 12 : 7, 3.8, 0.35, 2.4);
    window.BellAudio.sfx(crit ? 'crit' : 'hit');
    if (e.type === 'shade') {
      var l = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) || 1;
      e.knock.x += (e.pos.x - P.pos.x) / l * 5.2;
      e.knock.y += (e.pos.z - P.pos.z) / l * 5.2;
    }
    if (e.hp <= 0) killEnemy(e, true);
  }

  function killEnemy(e, allowDrop) {
    if (!e || e.dead) return;
    e.dead = true; e.hp = 0; e.deadT = 0; e.state = 'dead';
    G.kills++;
    G.score += e.add ? 260 : 320;
    spawnBurst(e.pos.x, e.centerY, e.pos.z, e.type === 'shade' ? 0x9a4dff : 0xff69d8, 24, 6, 0.7, 3.2);
    spawnRing(e.pos.x, e.pos.z, 0.25, 1.9, e.type === 'shade' ? 0xb96bff : 0xff7be2, 0.36, 0.065, 0.7);
    window.BellAudio.sfx('enemyDie');
    if (allowDrop && !e.add) {
      if (Math.random() < 0.86) spawnPickupObj('energy', e.pos.x + SB.rand(-0.3, 0.3), e.pos.z + SB.rand(-0.3, 0.3));
      if (Math.random() < 0.32) spawnPickupObj('heal', e.pos.x + SB.rand(-0.35, 0.35), e.pos.z + SB.rand(-0.35, 0.35));
    }
  }

  function removeEnemy(e) {
    scene.remove(e.model.group);
    disposeGroup(e.model.group);
    if (e.shadow) { scene.remove(e.shadow); if (e.shadow.material) e.shadow.material.dispose(); if (e.shadow.geometry) e.shadow.geometry.dispose(); }
  }

  function damageBoss(amount, crit) {
    if (!B || !B.active || !B.fighting || B.dead) return 0;
    if (B.invuln) return 0;
    B.hp = Math.max(0, B.hp - amount);
    B.flash = 0.18;
    registerComboHit();
    G.score += Math.round(amount * 2.4 * (crit ? 1.2 : 1));
    spawnFloatText(B.pos.x, B.baseY + 3.15 + Math.random() * 0.25, B.pos.z, (crit ? '暴击 ' : '') + amount, crit ? '#ffe08a' : '#fff2fd', crit);
    spawnBurst(B.pos.x, 2.45, B.pos.z, 0xff83e2, crit ? 16 : 9, 4.5, 0.42, 2.2);
    window.BellAudio.sfx(crit ? 'crit' : 'hit');
    if (B.hp <= 0) {
      if (G.cutin) { B.pendingDeath = true; B.fighting = false; B.invuln = true; }
      else startBossDeath();
      return amount;
    }
    if (B.phase === 1 && B.hp <= B.maxHp * BOSS_PHASE2_RATIO) {
      if (G.cutin) B.pendingPhase2 = true;
      else startBossPhase2();
    }
    return amount;
  }

  function hurtPlayer(dmg, sourcePos) {
    if (!P || P.dead) return false;
    if (G.phase !== 'playing' || G.cinematic || G.cutin) return false;
    if (P.invuln > 0 || P.dashT > 0 || G.debugGod) return false;
    P.hp = Math.max(0, P.hp - dmg);
    P.invuln = 0.8;
    G.combo = 0; G.comboTimer = 0;
    G.shake = Math.max(G.shake, 0.55);
    flashHurt();
    window.BellAudio.sfx('hurt');
    spawnFloatText(P.pos.x, P.y + 1.95, P.pos.z, '-' + dmg, '#ff9bb7', false);
    if (sourcePos) {
      var dx = P.pos.x - sourcePos.x, dz = P.pos.z - sourcePos.z;
      var l = Math.sqrt(dx * dx + dz * dz) || 1;
      P.pos.x += dx / l * 0.55; P.pos.z += dz / l * 0.55;
      var tmp = { x: P.pos.x, z: P.pos.z };
      SB.collide(tmp, 0.42);
      P.pos.x = tmp.x; P.pos.z = tmp.z;
    }
    if (P.hp <= 0) { playerDie(); return true; }
    if (P.hp <= 26) tutorialLowHp();
    return true;
  }

  function playerDie() {
    if (P.dead) return;
    P.dead = true; P.deadT = 0; P.hp = 0;
    P.attack.active = false; P.attack.queued = false; P.castT = 0; P.dashT = 0; P.moving = false;
    P.invuln = 999;
    G.combo = 0; G.comboTimer = 0;
    clearEnemyShots(); clearTelegraphs(); clearPlayerShots();
    hideTip(); hideCrosshairSlash(); setHudHidden(true);
    window.BellAudio.setMode('none');
    window.BellAudio.sfx('lose');
    G.finalTime = G.runTime;
    G.cinematic = { type: 'defeat', t: 0, dur: 2.05 };
    G.shake = Math.max(G.shake, 0.6);
  }
  function hideCrosshairSlash() { if (heroSlash) heroSlash.visible = false; }

  function onBossDefeated() {
    if (G.cutin) { B.pendingDeath = true; B.fighting = false; B.invuln = true; return; }
    startBossDeath();
  }

  function removeAllEnemiesForVictory() {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      spawnBurst(e.pos.x, e.centerY, e.pos.z, e.type === 'shade' ? 0x9a4dff : 0xff69d8, 12, 4.5, 0.7, 2.0);
      removeEnemy(e);
      enemies.splice(i, 1);
    }
    clearTelegraphs();
  }

  /* =========================================================
     夜蚀女王：登场 / 攻击 / 二阶段 / 退场
     ========================================================= */
  function createBossState() {
    return {
      active: false, fighting: false, state: 'idle', phase: 1, hp: BOSS_MAX_HP, maxHp: BOSS_MAX_HP,
      pos: new THREE.Vector3(SB.LOC.bossHome.x, 0, SB.LOC.bossHome.z),
      baseY: 0.55, facing: 0, invuln: false, flash: 0, dead: false, deathT: 0,
      pendingDeath: false, pendingPhase2: false, t: 0, cd: 1.2, action: null, step: 0, data: {},
      patternIndex: 0, circleVisible: false, circleAlpha: 0, spawnedAdds: false
    };
  }

  function resetBossRigPose() {
    if (!bossRig) return;
    var R = SB.BOSS_REST, rig = bossRig;
    rig.root.rotation.set(0, 0, 0);
    rig.root.position.set(B.pos.x, B.baseY, B.pos.z);
    rig.root.scale.setScalar(1);
    rig.body.position.set(0, 0, 0);
    rig.body.rotation.set(0, 0, 0);
    rig.head.rotation.set(0, 0, 0);
    rig.armL.rotation.set(R.armLx, 0, R.armLz);
    rig.armR.rotation.set(R.armRx, 0, R.armRz);
    rig.elbowL.rotation.x = R.elbowLx; rig.elbowR.rotation.x = R.elbowRx;
    rig.scythe.rotation.set(R.scytheRx, 0, R.scytheRz);
    rig.wingL.rotation.set(0.05, 0.12, -0.16);
    rig.wingR.rotation.set(0.05, -0.12, 0.16);
    rig.tailL.rotation.set(0, 0, 0); rig.tailR.rotation.set(0, 0, 0);
    rig.aura.material.color.setHex(0x7f36ff);
    rig.aura.material.opacity = 0.2;
    rig.hitGlow.material.opacity = 0;
    rig.scytheGlow.material.opacity = 0.45;
    rig.scytheOrb.scale.setScalar(1);
  }

  function startBossIntro() {
    if (!B || B.active) return;
    G.bossCountdown = 0;
    G.objectivePhase = 'awakening';
    G.cinematic = null;
    P.attack.active = false; P.attack.queued = false; P.castT = 0; P.chainTimer = 0; P.dashT = 0;
    P.invuln = Math.max(P.invuln, 8);
    clearEnemyShots(); clearTelegraphs(); clearPlayerShots();
    hideTip(); hideCutin(); hideBanner();
    setHudHidden(true);
    B.active = true; B.fighting = false; B.state = 'intro'; B.phase = 1; B.hp = B.maxHp;
    B.invuln = true; B.dead = false; B.flash = 0; B.pendingDeath = false; B.pendingPhase2 = false;
    B.action = null; B.t = 0; B.cd = 1.1; B.patternIndex = 0; B.spawnedAdds = false;
    B.pos.set(SB.LOC.bossHome.x, 0, SB.LOC.bossHome.z);
    B.landed = false;
    var ty = Math.atan2(P.pos.x - B.pos.x, P.pos.z - B.pos.z);
    B.facing = ty - 2.5;
    resetBossRigPose();
    B.rig.root.visible = true;
    B.rig.root.position.set(B.pos.x, 18, B.pos.z);
    B.rig.root.rotation.set(0, B.facing, 0);
    B.circleVisible = true; B.circleAlpha = 0; B.circle.visible = true;
    B.circle.material.opacity = 0; B.circle.position.set(B.pos.x, 0.06, B.pos.z); B.circle.scale.setScalar(0.75);
    if (bossShadow) { bossShadow.visible = true; bossShadow.material.opacity = 0; }
    G.cinematic = { type: 'bossIntro', t: 0, dur: 3.75, bannerShown: false, musicStarted: false };
    setLetterbox(true);
    G.shake = Math.max(G.shake, 0.2);
    window.BellAudio.sfx('portal');
  }

  function updateBossIntro(dt) {
    var c = G.cinematic; c.t += dt;
    var t = c.t;
    var fall = easeOut(clamp(t / 1.85, 0, 1));
    var ty = Math.atan2(P.pos.x - B.pos.x, P.pos.z - B.pos.z);
    B.facing = dampAngle(B.facing, ty, 2.4, dt);
    B.rig.root.position.set(B.pos.x, lerp(18, B.baseY, fall), B.pos.z);
    B.rig.root.rotation.y = B.facing;
    B.circleAlpha = clamp(t / 1.15, 0, 1) * 0.45;
    if (bossShadow) bossShadow.material.opacity = clamp(t / 1.5, 0, 1) * 0.5;
    if (B.rig && t > 0.2) {
      B.rig.armL.rotation.z = damp(B.rig.armL.rotation.z, -1.0, 3, dt);
      B.rig.armR.rotation.z = damp(B.rig.armR.rotation.z, 1.0, 3, dt);
    }
    if (t >= 0.95 && !c.musicStarted) {
      c.musicStarted = true;
      window.BellAudio.setMode('boss');
      window.BellAudio.sfx('bossPhase');
    }
    if (t >= 1.15 && !c.bannerShown) {
      c.bannerShown = true;
      showBanner('THE NIGHT QUEEN', '夜蚀女王 · 夜琉璃', '被星铃封印的旧日影子，在黄昏尽头醒来', 2.55);
    }
    if (fall >= 1 && !B.landed) { B.landed = true; G.shake = Math.max(G.shake, 0.55); }
    if (t >= c.dur) endBossIntro();
  }

  function endBossIntro() {
    B.landed = false;
    B.facing = Math.atan2(P.pos.x - B.pos.x, P.pos.z - B.pos.z);
    B.rig.root.position.set(B.pos.x, B.baseY, B.pos.z);
    B.rig.root.rotation.y = B.facing;
    B.rig.root.visible = true;
    B.fighting = true; B.state = 'idle'; B.invuln = false; B.t = 0; B.cd = 1.2;
    B.action = null; B.patternIndex = 0; B.spawnedAdds = false;
    B.circleVisible = true; B.circleAlpha = 0.42;
    G.cinematic = null;
    G.objectivePhase = 'boss';
    setLetterbox(false);
    setHudHidden(false);
    G.tutorial.bossJump = false;
    P.invuln = Math.max(P.invuln, 0.6);
    P.energy = clamp(P.energy + 30, 0, 100);
    if (P.energy >= 100) tutorialUlt();
    P.hp = clamp(P.hp + 25, 0, P.maxHp);
    setTimeout(function () { if (G.phase === 'playing' && B.active && B.fighting) tutorialBoss(); }, 500);
    setLetterbox(false);
    toast('星铃的加护：生命与星辉恢复', 'pink');
  }

  function nextBossAction() {
    var seq = B.phase === 2
      ? ['orbs', 'aoes', 'ring', 'blink', 'aoes', 'orbs', 'ring', 'blink']
      : ['orbs', 'aoes', 'orbs', 'blink', 'ring', 'aoes'];
    var act = seq[B.patternIndex % seq.length];
    B.patternIndex++;
    return act;
  }

  function startBossAction(name) {
    B.state = 'action'; B.action = name; B.t = 0; B.step = 0;
    var p2 = B.phase === 2;
    if (name === 'orbs') {
      var volleys = p2 ? 4 : 3;
      B.data = {
        fired: 0, nextFire: 0.72, volleys: volleys, interval: 0.25,
        count: p2 ? 4 : 3, spread: p2 ? 0.18 : 0.21, speed: p2 ? 11.3 : 10.4,
        dur: 0.72 + volleys * 0.25 + 0.4
      };
    } else if (name === 'aoes') {
      B.data = {
        spawned: false, spawnTime: 0.32, extra: p2 ? 4 : 3, offsetR: 2.9,
        radius: 2.35, fuse: 1.32, damage: p2 ? 24 : 20, dur: 1.0
      };
    } else if (name === 'ring') {
      var count = p2 ? 22 : 16;
      B.data = {
        fire1: 0.95, fire2: p2 ? 1.4 : 999, ring1: false, ring2: false,
        count: count, speed: p2 ? 8.0 : 7.2, offset: Math.random() * TAU,
        spacing: TAU / count, dur: p2 ? 2.45 : 2.15
      };
    } else if (name === 'blink') {
      B.data = { teleTime: 0.34, tele: false, telegraph: false, dur: 2.0 };
      B.invuln = true;
    }
    window.BellAudio.sfx('bossCast');
  }

  function fireBossFan(count, spread, speed) {
    var ox = B.pos.x + Math.sin(B.facing) * 0.55;
    var oz = B.pos.z + Math.cos(B.facing) * 0.55;
    var oy = 1.45;
    var tx = P.pos.x, ty = P.y + 1.0, tz = P.pos.z;
    var dx = tx - ox, dz = tz - oz;
    for (var i = 0; i < count; i++) {
      var off = (i - (count - 1) / 2) * spread;
      var c = Math.cos(off), s = Math.sin(off);
      var rx = dx * c + dz * s;
      var rz = -dx * s + dz * c;
      var dirx = rx, diry = ty - oy, dirz = rz;
      var len = Math.sqrt(dirx * dirx + diry * diry + dirz * dirz) || 1;
      spawnEnemyShot(ox, oy, oz, dirx / len, diry / len, dirz / len, speed, 12, 0xff7be6, 0.42);
    }
  }

  function fireBossRing(count, speed, offset, damage, color) {
    for (var i = 0; i < count; i++) {
      var a = offset + i * TAU / count;
      var dx = Math.sin(a), dz = Math.cos(a);
      spawnEnemyShot(B.pos.x + dx * 0.85, 1.04, B.pos.z + dz * 0.85, dx, 0, dz, speed, damage, color || 0xff7bdf, 0.42);
    }
  }

  function updateBossAction(dt) {
    var d = B.data;
    if (B.action === 'orbs') {
      if (d.fired < d.volleys && B.t >= d.nextFire) {
        d.fired++;
        d.nextFire += d.interval;
        fireBossFan(d.count, d.spread, d.speed);
        window.BellAudio.sfx('bossAoe');
      }
      if (B.t >= d.dur) endBossAction();
    } else if (B.action === 'aoes') {
      if (!d.spawned && B.t >= d.spawnTime) {
        d.spawned = true;
        spawnTelegraph(P.pos.x, P.pos.z, d.radius, d.fuse, d.damage, 0xff5fae, 'boss');
        var base = Math.random() * TAU;
        for (var i = 0; i < d.extra; i++) {
          var a = base + i * TAU / d.extra;
          spawnTelegraph(P.pos.x + Math.cos(a) * d.offsetR, P.pos.z + Math.sin(a) * d.offsetR,
            d.radius, d.fuse + i * 0.025, d.damage, 0xff5fae, 'boss');
        }
        window.BellAudio.sfx('bossAoe');
        G.shake = Math.max(G.shake, 0.22);
      }
      if (B.t >= d.dur) endBossAction();
    } else if (B.action === 'ring') {
      if (!d.ring1 && B.t >= d.fire1) {
        d.ring1 = true;
        fireBossRing(d.count, d.speed, d.offset, 14, 0xff7bdf);
        window.BellAudio.sfx('bossAoe');
        G.shake = Math.max(G.shake, 0.3);
      }
      if (d.ring2 === false && B.t >= d.fire2) {
        d.ring2 = true;
        fireBossRing(d.count, d.speed * 1.06, d.offset + d.spacing * 0.5, 14, 0xff9be9);
        window.BellAudio.sfx('bossAoe');
        G.shake = Math.max(G.shake, 0.3);
      }
      if (B.t >= d.dur) endBossAction();
    } else if (B.action === 'blink') {
      if (!d.tele && B.t >= d.teleTime) {
        d.tele = true;
        var oldX = B.pos.x, oldZ = B.pos.z;
        var hx = SB.LOC.bossHome.x, hz = SB.LOC.bossHome.z;
        var dxh = hx - P.pos.x, dzh = hz - P.pos.z;
        var l = Math.sqrt(dxh * dxh + dzh * dzh);
        var nx, nz;
        if (l < 0.4) {
          var ra = Math.random() * TAU;
          nx = P.pos.x + Math.sin(ra) * 3.0; nz = P.pos.z + Math.cos(ra) * 3.0;
        } else {
          nx = P.pos.x + dxh / l * 3.1; nz = P.pos.z + dzh / l * 3.1;
        }
        var tmp = { x: nx, z: nz };
        SB.collide(tmp, 0.7, { ignorePond: true });
        nx = tmp.x; nz = tmp.z;
        B.pos.set(nx, 0, nz);
        B.facing = Math.atan2(P.pos.x - nx, P.pos.z - nz);
        B.rig.root.position.x = nx; B.rig.root.position.z = nz;
        spawnBurst(oldX, 2.1, oldZ, 0xc56bff, 26, 6.5, 0.62, 1.2);
        spawnRing(oldX, oldZ, 0.4, 2.8, 0xd06bff, 0.42, 0.07, 0.65);
        spawnBurst(nx, 2.1, nz, 0xff6fde, 26, 6.5, 0.62, 1.2);
        spawnRing(nx, nz, 0.4, 3.5, 0xff7be6, 0.46, 0.07, 0.75);
        window.BellAudio.sfx('portal');
        G.shake = Math.max(G.shake, 0.32);
      }
      if (!d.telegraph && B.t >= d.teleTime + 0.14) {
        d.telegraph = true;
        spawnTelegraph(B.pos.x, B.pos.z, 4.35, 0.95, 24, 0xff70dd, 'boss');
        window.BellAudio.sfx('bossAoe');
      }
      if (B.t >= d.dur) endBossAction();
    }
  }

  function endBossAction() {
    var act = B.action;
    B.invuln = false;
    B.state = 'idle'; B.t = 0; B.step = 0; B.action = null;
    var base = B.phase === 2 ? 0.8 : 1.15;
    if (act === 'blink') base -= 0.15;
    if (act === 'aoes') base += 0.28;
    B.cd = base;
  }

  function startBossPhase2() {
    if (B.phase === 2 || B.dead) return;
    B.phase = 2; B.state = 'roar'; B.t = 0; B.invuln = true;
    B.action = null; B.cd = 1.0; B.patternIndex = 0; B.pendingPhase2 = false;
    B.spawnedAdds = false; B.circleAlpha = 0.52;
    clearEnemyShots(); clearTelegraphs();
    if (B.rig) {
      B.rig.aura.material.color.setHex(0xff58cc);
      B.rig.aura.material.opacity = 0.34;
    }
    spawnRing(B.pos.x, B.pos.z, 0.6, 4.9, 0xff7be0, 0.55, 0.07, 0.75);
    spawnRing(B.pos.x, B.pos.z, 0.4, 3.0, 0xffd58f, 0.45, 0.075, 0.65);
    spawnBurst(B.pos.x, 2.2, B.pos.z, 0xff78dc, 36, 7.5, 0.85, 1.6);
    window.BellAudio.sfx('bossPhase');
    G.shake = Math.max(G.shake, 0.9);
    flashWhite();
    showBanner('PHASE II · NIGHT ECLIPSE', '夜蚀满月', '月轮被染成深紫，女王的影子分成了两半', 2.3);
    toast('夜蚀女王进入第二阶段', 'purple');
  }

  function updateBossRoar(dt) {
    if (!B.spawnedAdds && B.t >= 0.8) {
      B.spawnedAdds = true;
      var e1 = spawnEnemy('shade', SB.LOC.bossHome.x - 5.0, SB.LOC.bossHome.z + 1.0, { add: true, aggro: true, hp: 78 });
      var e2 = spawnEnemy('shade', SB.LOC.bossHome.x + 5.0, SB.LOC.bossHome.z + 1.0, { add: true, aggro: true, hp: 78 });
      if (e1) e1.aggro = true; if (e2) e2.aggro = true;
    }
    if (B.t >= 1.8) {
      B.state = 'idle'; B.invuln = false; B.t = 0; B.cd = 0.85; B.action = null;
    }
  }

  function updateBossAI(dt) {
    if (!B || !B.active || !B.fighting || B.dead) return;
    var dx = P.pos.x - B.pos.x, dz = P.pos.z - B.pos.z;
    var yaw = Math.atan2(dx, dz);
    B.facing = dampAngle(B.facing, yaw, 5, dt);
    if (B.state === 'roar') {
      B.t += dt;
      updateBossRoar(dt);
      B.rig.root.position.set(B.pos.x, B.baseY + Math.sin(G.time * 2.2) * 0.16 + 0.12, B.pos.z);
      B.rig.root.rotation.y = B.facing;
      return;
    }
    if (B.state === 'idle') {
      B.cd -= dt;
      if (B.cd <= 0) startBossAction(nextBossAction());
    } else if (B.state === 'action') {
      B.t += dt;
      updateBossAction(dt);
    }
    B.rig.root.position.set(B.pos.x, B.baseY + Math.sin(G.time * 1.6) * 0.10, B.pos.z);
    B.rig.root.rotation.y = B.facing;
  }

  function updateBossVisuals(dt) {
    if (!bossRig || !B) return;
    var rig = B.rig, R = SB.BOSS_REST, t = G.time, p2 = B.phase === 2;
    var armRx = R.armRx, armRz = R.armRz, armLx = R.armLx, armLz = R.armLz;
    var elbowRx = R.elbowRx, elbowLx = R.elbowLx, scyRx = R.scytheRx, scyRz = R.scytheRz;
    var headX = 0;
    if (B.state === 'action') {
      if (B.action === 'orbs') {
        armRx = -1.7; armRz = 0.45; elbowRx = -0.55; armLx = -0.55; armLz = -0.9; elbowLx = -0.4; scyRx = 0.15; scyRz = -0.42;
      } else if (B.action === 'aoes') {
        armRx = -1.25; armRz = 0.55; elbowRx = -0.7; armLx = -1.15; armLz = -1.0; elbowLx = -0.4; scyRx = 0.15; scyRz = -0.4;
      } else if (B.action === 'ring') {
        armRx = -1.2; armRz = 1.0; elbowRx = -0.1; armLx = -1.2; armLz = -1.0; elbowLx = -0.1; scyRx = 0.05; scyRz = -0.8;
      } else if (B.action === 'blink') {
        armRx = -2.0; armRz = 0.2; elbowRx = -0.2; armLx = -0.45; armLz = -0.75; scyRx = 0.1; scyRz = -0.18;
      }
    } else if (B.state === 'roar') {
      armRx = -1.35; armRz = 1.15; elbowRx = -0.1; armLx = -1.35; armLz = -1.15; elbowLx = -0.1;
      scyRx = 0.0; scyRz = -0.95; headX = -0.22;
    } else if (B.state === 'intro') {
      armRx = -0.5; armRz = 1.0; armLx = -0.45; armLz = -1.0; scyRx = 0.2; scyRz = -0.7;
    }
    rig.armR.rotation.x = damp(rig.armR.rotation.x, armRx, 4.5, dt);
    rig.armR.rotation.z = damp(rig.armR.rotation.z, armRz, 4.5, dt);
    rig.armL.rotation.x = damp(rig.armL.rotation.x, armLx, 4.5, dt);
    rig.armL.rotation.z = damp(rig.armL.rotation.z, armLz, 4.5, dt);
    rig.elbowR.rotation.x = damp(rig.elbowR.rotation.x, elbowRx, 4.5, dt);
    rig.elbowL.rotation.x = damp(rig.elbowL.rotation.x, elbowLx, 4.5, dt);
    rig.scythe.rotation.x = damp(rig.scythe.rotation.x, scyRx, 4, dt);
    rig.scythe.rotation.z = damp(rig.scythe.rotation.z, scyRz, 4, dt);
    rig.head.rotation.x = damp(rig.head.rotation.x, headX, 4, dt);

    var amp = p2 ? 1.3 : 1.0;
    rig.tailL.rotation.z = damp(rig.tailL.rotation.z, -0.12 - 0.1 * amp + Math.sin(t * 1.7) * 0.08 * amp, 3, dt);
    rig.tailR.rotation.z = damp(rig.tailR.rotation.z, 0.12 + 0.1 * amp - Math.sin(t * 1.7 + 0.6) * 0.08 * amp, 3, dt);
    rig.tailL.rotation.x = Math.sin(t * 1.3) * 0.07;
    rig.tailR.rotation.x = Math.sin(t * 1.3 + 0.8) * 0.07;
    rig.wingL.rotation.z = damp(rig.wingL.rotation.z, -0.16 - 0.15 * amp + Math.sin(t * 1.5) * 0.05, 3, dt);
    rig.wingR.rotation.z = damp(rig.wingR.rotation.z, 0.16 + 0.15 * amp - Math.sin(t * 1.5 + 0.5) * 0.05, 3, dt);
    rig.wingL.rotation.y = damp(rig.wingL.rotation.y, 0.12 + 0.1 * amp, 3, dt);
    rig.wingR.rotation.y = damp(rig.wingR.rotation.y, -0.12 - 0.1 * amp, 3, dt);
    rig.aura.material.opacity = damp(rig.aura.material.opacity, (p2 ? 0.3 : 0.2) + Math.sin(t * 2.3) * 0.04, 3, dt);
    rig.scytheGlow.material.opacity = 0.36 + Math.sin(t * 4.2) * 0.14 + (B.state === 'action' ? 0.22 : 0);
    rig.scytheOrb.scale.setScalar(1 + Math.sin(t * 4.6) * 0.09);
    rig.hitGlow.material.opacity = clamp(B.flash * 5.5, 0, 1);
    if (B.flash > 0) B.flash = Math.max(0, B.flash - dt);
  }

  function updateBossCircle(dt) {
    if (!bossCircle || !B) return;
    if (B.circleVisible && B.active) {
      bossCircle.visible = true;
      bossCircle.position.set(B.pos.x, 0.059, B.pos.z);
      bossCircle.rotation.y += dt * (B.phase === 2 ? 0.28 : 0.18);
      bossCircle.material.opacity = damp(bossCircle.material.opacity, B.circleAlpha, 4, dt);
      var sc = B.phase === 2 ? 1.16 : 1.0;
      bossCircle.scale.setScalar(damp(bossCircle.scale.x, sc, 3, dt));
    } else {
      bossCircle.material.opacity = damp(bossCircle.material.opacity, 0, 6, dt);
      if (bossCircle.material.opacity < 0.012) bossCircle.visible = false;
    }
    if (bossShadow) {
      if (B.circleVisible && B.active) {
        bossShadow.visible = true;
        bossShadow.position.set(B.pos.x, 0.022, B.pos.z);
        bossShadow.material.opacity = damp(bossShadow.material.opacity, 0.52, 4, dt);
      } else {
        bossShadow.material.opacity = damp(bossShadow.material.opacity, 0, 6, dt);
        if (bossShadow.material.opacity < 0.012) bossShadow.visible = false;
      }
    }
  }

  function startBossDeath() {
    if (!B) return;
    if (G.cinematic && G.cinematic.type === 'bossDeath') return;
    B.dead = true; B.fighting = false; B.invuln = true; B.state = 'dead';
    B.deathT = 0; B.pendingDeath = false; B.pendingPhase2 = false; B.action = null;
    G.finalTime = G.runTime;
    G.objectivePhase = 'clear'; G.bossCountdown = 0;
    clearEnemyShots(); clearTelegraphs(); clearPlayerShots();
    removeAllEnemiesForVictory();
    hideTip(); hideCutin(); setLetterbox(true); setHudHidden(true);
    P.invuln = 10; P.attack.active = false; P.attack.queued = false; P.castT = 0; P.dashT = 0; P.chainTimer = 0;
    G.combo = 0; G.comboTimer = 0;
    G.shake = 1.15; flashWhite();
    window.BellAudio.setMode('none');
    window.BellAudio.sfx('bossDie');
    G.cinematic = { type: 'bossDeath', t: 0, dur: 3.35, burst: -1, shrunk: false };
    showBanner('NIGHT QUEEN VANISHED', '夜蚀消散', '八枚星铃重新响起，天边透出微光', 2.7);
  }

  function updateBossDeathCinematic(dt) {
    var c = G.cinematic; c.t += dt;
    var t = c.t;
    B.root.position.x = B.pos.x; B.root.position.z = B.pos.z;
    B.root.position.y = B.baseY + t * 0.58;
    B.root.rotation.y += dt * 1.35;
    if (t > 1.25) {
      var shrink = clamp(1 - (t - 1.25) / 0.72, 0, 1);
      B.root.scale.setScalar(Math.max(0.001, shrink));
    }
    B.circleAlpha = clamp(0.45 * (1 - t / 1.55), 0, 1);
    if (t > 1.6) B.circleVisible = false;
    if (bossShadow) bossShadow.material.opacity = clamp(0.5 * (1 - t / 1.4), 0, 1);
    if (bossRig) bossRig.hitGlow.material.opacity = 0.7 + Math.sin(t * 20) * 0.25;
    var bi = Math.floor(t / 0.34);
    if (bi > c.burst) {
      c.burst = bi;
      spawnBurst(B.pos.x, B.root.position.y + 1.8, B.pos.z, bi % 2 ? 0xffd58e : 0xe178ff, 18, 6.5, 0.85, 1.1);
      spawnRing(B.pos.x, B.pos.z, 0.5, 3.0 + bi * 0.55, bi % 2 ? 0xffe1a5 : 0xe878ff, 0.62, 0.07, 0.6);
      G.shake = Math.max(G.shake, 0.32);
    }
    if (t >= 1.75 && !c.shrunk) {
      c.shrunk = true;
      B.root.visible = false;
      if (bossShadow) bossShadow.visible = false;
      bossCircle.visible = false;
      flashWhite();
    }
    if (t >= c.dur) finishVictory();
  }

  function finishVictory() {
    if (G.phase === 'victory') return;
    B.circleVisible = false; B.active = false; B.fighting = false; B.dead = true;
    setHudHidden(false);
    if (bossCircle) { bossCircle.visible = false; bossCircle.material.opacity = 0; }
    if (bossShadow) { bossShadow.visible = false; bossShadow.material.opacity = 0; }
    if (bossRig) bossRig.root.visible = false;
    G.cinematic = null;
    setLetterbox(false);
    hideBanner();
    hideTip();
    // 通关奖励
    var bonus = 1500 + Math.max(0, Math.round((360 - Math.min(360, G.finalTime)) * 3.2));
    G.score += bonus;
    if (!settings.bestTime || G.finalTime < settings.bestTime) settings.bestTime = G.finalTime;
    if (G.score > settings.bestScore) settings.bestScore = G.score;
    saveSettings();
    updateBestRecordUI();
    setPhase('victory');
    window.BellAudio.setMode('none');
    window.BellAudio.sfx('win');
    showResultModal(true);
  }

  function updateDefeatCinematic(dt) {
    var c = G.cinematic; c.t += dt;
    if (heroRig) {
      heroRig.root.rotation.x = damp(heroRig.root.rotation.x, -1.25, 2.6, dt);
      heroRig.root.rotation.z = damp(heroRig.root.rotation.z, 0.12, 2.6, dt);
      heroRig.root.position.y = damp(heroRig.root.position.y, -0.08, 2.6, dt);
    }
    if (c.t >= c.dur) finishDefeat();
  }

  function finishDefeat() {
    if (G.phase === 'defeat') return;
    G.cinematic = null;
    hideTip(); hideBanner(); setLetterbox(false); setHudHidden(false);
    setPhase('defeat');
    window.BellAudio.sfx('lose');
    showResultModal(false);
  }

  function updateCinematic(dt) {
    if (!G.cinematic) return;
    if (G.cinematic.type === 'bossIntro') updateBossIntro(dt);
    else if (G.cinematic.type === 'bossDeath') updateBossDeathCinematic(dt);
    else if (G.cinematic.type === 'defeat') updateDefeatCinematic(dt);
  }

  /* =========================================================
     星铃终式 · 流星群
     ========================================================= */
  function ultBlast() {
    flashWhite();
    G.shake = Math.max(G.shake, 1.0);
    window.BellAudio.sfx('ultHit');
    spawnRing(P.pos.x, P.pos.z, 0.8, 15, 0xffe3a8, 0.8, 0.07, 0.78);
    spawnRing(P.pos.x, P.pos.z, 0.5, 11, 0x9feaff, 0.72, 0.075, 0.65);
    spawnRing(P.pos.x, P.pos.z, 0.3, 8, 0xff86c8, 0.62, 0.08, 0.7);
    spawnBurst(P.pos.x, 1.2, P.pos.z, 0xfff2b8, 44, 10, 1.0, 1.6);
    spawnBurst(P.pos.x, 1.4, P.pos.z, 0xa9efff, 30, 8, 0.9, 1.2);
    clearEnemyShots(); clearTelegraphs();
    var dmg = 280;
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) continue;
      if (dist2(P.pos.x, P.pos.z, e.pos.x, e.pos.z) <= 16) {
        applyDamageToEnemy(e, dmg, true, true);
      }
    }
    if (B && B.active && B.fighting && !B.dead && !B.invuln) {
      if (dist2(P.pos.x, P.pos.z, B.pos.x, B.pos.z) <= 16) damageBoss(dmg, true);
    }
    healPlayer(35);
    spawnFloatText(P.pos.x, P.y + 2.15, P.pos.z, '+35 生命', '#b8ffd9', false);
    P.invuln = Math.max(P.invuln, 0.6);
  }

  function updateCutin(dt) {
    if (!G.cutin) return;
    G.cutin.t += dt;
    if (!G.cutin.damaged && G.cutin.t >= G.cutin.damageTime) {
      G.cutin.damaged = true;
      ultBlast();
    }
    if (G.cutin.t >= G.cutin.dur) finishCutin();
  }

  function finishCutin() {
    hideCutin();
    G.cutin = null;
    setHudHidden(false);
    if (B && B.pendingDeath) startBossDeath();
    else if (B && B.pendingPhase2) startBossPhase2();
    P.invuln = Math.max(P.invuln, 0.35);
  }

  /* =========================================================
     蚀影、灯影与掉落物
     ========================================================= */
  function spawnEnemy(type, x, z, opts) {
    opts = opts || {};
    var model = type === 'wisp' ? SB.buildWisp() : SB.buildShade();
    model.group.position.set(x, 0, z);
    scene.add(model.group);
    var hp = opts.hp || (type === 'shade' ? 82 : 68);
    var e = {
      type: type, model: model, pos: new THREE.Vector3(x, 0, z),
      hp: hp, maxHp: hp, radius: type === 'shade' ? 0.62 : 0.52,
      aggro: !!opts.aggro, state: 'chase', t: 0, cd: SB.rand(0.35, 1.25),
      facing: Math.atan2(P.pos.x - x, P.pos.z - z), dead: false, deadT: 0, hitFlash: 0,
      bob: SB.rand(0, TAU), add: !!opts.add, strafe: Math.random() < 0.5 ? 1 : -1,
      knock: new THREE.Vector2(), centerY: type === 'shade' ? 0.92 : 1.62, shadow: null
    };
    if (type === 'shade') {
      e.shadow = SB.makeBlobShadow(1.12, 0.7);
      e.shadow.position.set(x, 0.021, z);
      scene.add(e.shadow);
    }
    enemies.push(e);
    return e;
  }

  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      // 死亡消散
      if (e.dead) {
        e.deadT += dt;
        var dk = clamp(e.deadT / 0.55, 0, 1);
        e.model.group.scale.setScalar(Math.max(0.001, 1 - dk));
        e.model.group.rotation.y += dt * 6;
        if (e.shadow) e.shadow.material.opacity = Math.max(0, 0.7 * (1 - dk));
        if (e.deadT >= 0.56) {
          removeEnemy(e);
          enemies.splice(i, 1);
        }
        continue;
      }

      var dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z;
      var dist = Math.sqrt(dx * dx + dz * dz) || 0.0001;
      var yaw = Math.atan2(dx, dz);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      var wind = e.state === 'windup';
      if (e.knock.lengthSq() > 0.001) {
        e.pos.x += e.knock.x * dt; e.pos.z += e.knock.y * dt;
        e.knock.multiplyScalar(Math.max(0, 1 - 6.2 * dt));
      }

      if (e.type === 'shade') {
        if (!e.aggro) {
          e.facing = dampAngle(e.facing, yaw, 2.2, dt);
          if (dist < 7.3) { e.aggro = true; tutorialCombat(); }
        } else if (!P.dead) {
          e.facing = dampAngle(e.facing, yaw, 8, dt);
          if (e.state === 'windup') {
            e.t += dt;
            if (e.t >= 0.64) { e.state = 'chase'; e.t = 0; e.cd = 1.25 + Math.random() * 0.45; }
          } else {
            e.cd = Math.max(0, e.cd - dt);
            if (dist > 2.2) {
              var sp = e.add ? 2.95 : 2.45;
              e.pos.x += dx / dist * sp * dt; e.pos.z += dz / dist * sp * dt;
            }
            if (e.cd <= 0 && dist < 3.15) {
              e.state = 'windup'; e.t = 0; e.cd = 1.25;
              spawnTelegraph(e.pos.x, e.pos.z, 2.25, 0.64, 12, 0xff5a93, 'shade');
              window.BellAudio.sfx('enemyCast');
            }
          }
        }
        SB.collide(e.pos, 0.5);
        e.model.group.position.set(e.pos.x, 0, e.pos.z);
        e.model.group.rotation.y = e.facing;
        e.bob += dt * (2.0 + (e.aggro ? 0.8 : 0));
        e.model.body.position.y = 0.64 + Math.sin(e.bob) * 0.06 + (wind ? 0.1 : 0);
        e.model.body.rotation.x = damp(e.model.body.rotation.x, wind ? 0.3 : (e.aggro ? 0.1 : 0.03), 8, dt);
        var bodyS = wind ? 1.09 : 1 + (e.hitFlash > 0 ? e.hitFlash * 1.4 : 0);
        e.model.body.scale.setScalar(damp(e.model.body.scale.x, bodyS, 12, dt));
        e.model.aura.material.opacity = (e.aggro ? 0.34 : 0.25) + (wind ? 0.2 + Math.sin(e.bob * 7) * 0.08 : Math.sin(e.bob * 1.5) * 0.03);
        e.model.spark.material.opacity = wind ? 0.95 : 0.4 + Math.sin(e.bob * 2) * 0.14;
        if (e.shadow) {
          e.shadow.position.x = e.pos.x; e.shadow.position.z = e.pos.z;
          e.shadow.material.opacity = 0.7 * clamp(1 - Math.abs(Math.sin(e.bob * 0.5)) * 0.06, 0.8, 1);
        }
      } else {
        // 灯影
        if (!e.aggro) {
          e.facing = dampAngle(e.facing, yaw, 2.5, dt);
          if (dist < 11.5) { e.aggro = true; tutorialCombat(); }
        } else if (!P.dead) {
          e.facing = dampAngle(e.facing, yaw, 5, dt);
          e.cd = Math.max(0, e.cd - dt);
          if (e.state === 'cast') {
            e.t += dt;
            if (!e.fired && e.t >= 0.58) {
              e.fired = true;
              var px = e.pos.x, py = 1.5, pz = e.pos.z;
              var tx = P.pos.x, ty = P.y + 1.0, tz = P.pos.z;
              var vx = tx - px, vy = ty - py, vz = tz - pz;
              var vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
              spawnEnemyShot(px, py, pz, vx / vl, vy / vl, vz / vl, 7.2, 11, 0xff8fea, 0.42);
              window.BellAudio.sfx('enemyCast');
            }
            if (e.t >= 0.95) { e.state = 'chase'; e.t = 0; e.cd = 2.1 + Math.random() * 0.55; }
          } else {
            var ax = 0, az = 0;
            if (dist < 4.2) { ax = -dx / dist * 1.9; az = -dz / dist * 1.9; }
            else if (dist > 9.4) { ax = dx / dist * 1.2; az = dz / dist * 1.2; }
            else { ax = -dz / dist * e.strafe * 0.9; az = dx / dist * e.strafe * 0.9; }
            if (Math.random() < 0.006) e.strafe *= -1;
            e.pos.x += ax * dt; e.pos.z += az * dt;
            if (e.cd <= 0 && dist < 13) { e.state = 'cast'; e.t = 0; e.fired = false; }
          }
        }
        SB.collide(e.pos, 0.42);
        e.model.group.position.set(e.pos.x, 0, e.pos.z);
        e.model.group.rotation.y = e.facing;
        e.bob += dt * 2.2;
        e.model.body.position.y = 1.58 + Math.sin(e.bob) * 0.13 + (e.state === 'cast' ? 0.08 : 0);
        e.model.body.rotation.z = Math.sin(e.bob * 0.6) * 0.06;
        e.model.body.rotation.x = damp(e.model.body.rotation.x, e.state === 'cast' ? -0.12 : 0, 6, dt);
        e.model.aura.material.opacity = 0.25 + 0.08 * Math.sin(e.bob) + (e.state === 'cast' ? 0.24 : 0);
        e.model.soul.material.opacity = 0.55 + 0.25 * Math.sin(e.bob * 1.8);
        e.model.body.scale.setScalar(damp(e.model.body.scale.x, 1 + (e.state === 'cast' ? 0.06 + Math.sin(e.bob * 5) * 0.02 : 0), 10, dt));
      }
    }
  }

  function updatePickups(dt) {
    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.t += dt;
      var y = p.baseY + Math.sin(G.time * 2.5 + p.phase) * 0.12;
      p.model.group.position.set(p.x, y, p.z);
      p.model.core.rotation.y += dt * 1.9;
      p.model.core.rotation.x = Math.sin(G.time * 1.2 + p.phase) * 0.25;
      if (p.model.glow) p.model.glow.material.opacity = 0.48 + 0.12 * Math.sin(G.time * 3 + p.phase);
      if (!P.dead && dist2(p.x, p.z, P.pos.x, P.pos.z) < 1.35) {
        if (p.type === 'heal') {
          healPlayer(16);
          spawnFloatText(p.x, 1.4, p.z, '+16 生命', '#b8ffd9', false);
          window.BellAudio.sfx('orb');
          toast('<b>星露</b> · 恢复生命', 'pink');
        } else {
          addEnergy(18);
          spawnFloatText(p.x, 1.4, p.z, '+18 星辉', '#bdefff', false);
          window.BellAudio.sfx('orb');
        }
        G.score += 30;
        spawnBurst(p.x, 1.0, p.z, p.type === 'heal' ? 0xff8fbd : 0x9fe6ff, 8, 3.2, 0.35, 1.0);
        removePickup(p);
        pickups.splice(i, 1);
      }
    }
  }

  /* =========================================================
     星铃
     ========================================================= */
  function initBells() {
    if (bells.length) return;
    for (var i = 0; i < SB.LOC.bells.length; i++) {
      var loc = SB.LOC.bells[i];
      var model = SB.buildBell();
      model.group.position.set(loc.x, 1.16, loc.z);
      scene.add(model.group);
      bells.push({
        x: loc.x, z: loc.z, model: model, root: model.group, collected: false,
        phase: SB.rand(0, TAU), index: i
      });
    }
  }
  function resetBells() {
    for (var i = 0; i < bells.length; i++) {
      var b = bells[i];
      b.collected = false; b.root.visible = true; b.root.scale.setScalar(1);
      b.model.star.rotation.set(0, 0, 0);
      b.model.ringGroup.rotation.set(0, 0, 0);
      b.root.position.set(b.x, 1.16, b.z);
    }
  }
  function updateBellsVisual(dt) {
    for (var i = 0; i < bells.length; i++) {
      var b = bells[i];
      if (b.collected) continue;
      b.root.position.y = 1.16 + Math.sin(G.time * 2.15 + b.phase) * 0.16;
      b.model.star.rotation.y += dt * 1.15;
      b.model.star.rotation.z = Math.sin(G.time * 0.8 + b.phase) * 0.1;
      b.model.ringGroup.rotation.y += dt * 0.75;
      b.model.ringGroup.rotation.z = Math.sin(G.time * 0.6 + b.phase) * 0.16;
      var pulse = 0.44 + 0.1 * Math.sin(G.time * 3 + b.phase);
      b.model.glow.material.opacity = pulse;
      b.model.beam.material.opacity = 0.3 + 0.07 * Math.sin(G.time * 2 + b.phase);
    }
  }
  function collectBell(b) {
    if (b.collected) return;
    b.collected = true; b.root.visible = false;
    G.bells++;
    G.score += 500;
    healPlayer(18);
    addEnergy(20);
    spawnBurst(b.x, 1.3, b.z, 0xffe3a0, 26, 5.5, 0.65, 2.2);
    spawnRing(b.x, b.z, 0.35, 2.6, 0xffe0a0, 0.42, 0.065, 0.7);
    spawnFloatText(b.x, 1.75, b.z, '+18 生命', '#b8ffd9', false);
    window.BellAudio.sfx('bell');
    toast('<b>星铃 ' + G.bells + ' / 8</b> · 生命与星辉恢复', 'pink');
    if (G.bells === 1) tutorialCombat();
    if (G.bells >= 8 && G.objectivePhase === 'collect') {
      G.objectivePhase = 'awakening';
      G.bossCountdown = 1.35;
      hideTip();
      showTip('八枚星铃齐鸣……有什么正在苏醒。', 2600, true);
      window.BellAudio.sfx('allBells');
      G.shake = Math.max(G.shake, 0.25);
    }
  }
  function updateBells(dt) {
    updateBellsVisual(dt);
    if (P.dead) return;
    for (var i = 0; i < bells.length; i++) {
      var b = bells[i];
      if (b.collected) continue;
      if (dist2(b.x, b.z, P.pos.x, P.pos.z) < 1.36 && P.y < 2.6) {
        collectBell(b);
        if (G.bossCountdown > 0) break;
      }
    }
  }

  /* =========================================================
     主循环逻辑
     ========================================================= */
  function finishBossCountdown(dt) {
    if (G.bossCountdown <= 0) return false;
    G.bossCountdown -= dt;
    if (G.bossCountdown <= 0) {
      G.bossCountdown = 0;
      startBossIntro();
      return true;
    }
    return false;
  }

  function updatePlayerMovement(dt) {
    var locked = G.lockTimer > 0 || P.attack.active || P.castT > 0 || P.dead;
    var mv = getMoveInput();
    var moved = false;
    if (P.dashT > 0) {
      P.pos.x += P.dashDir.x * DASH_SPEED * dt;
      P.pos.z += P.dashDir.z * DASH_SPEED * dt;
      P.facing = Math.atan2(P.dashDir.x, P.dashDir.z);
    } else if (!locked && mv.len > 0.05) {
      var dir = inputToWorld(mv.x, mv.y, scratchV);
      var len = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
      if (len > 0.0001) {
        dir.x /= len; dir.z /= len;
        var sp = P.onGround ? MOVE_SPEED : MOVE_SPEED * 0.86;
        P.pos.x += dir.x * sp * dt;
        P.pos.z += dir.z * sp * dt;
        var targetYaw = Math.atan2(dir.x, dir.z);
        P.facing = dampAngle(P.facing, targetYaw, 19, dt);
        moved = true;
      }
    }
    SB.collide(P.pos, 0.42);
    if (!P.onGround) {
      P.vy += GRAVITY * dt;
      P.y += P.vy * dt;
      if (P.y <= 0) {
        P.y = 0; P.vy = 0; P.onGround = true;
        window.BellAudio.sfx('land');
        spawnBurst(P.pos.x, 0.12, P.pos.z, 0xfff0dc, 6, 1.8, 0.3, 0.8);
      }
    }
    P.moving = moved;
  }

  function updatePlaying(dt) {
    // 星铃齐鸣倒计时 → Boss 登场
    if (finishBossCountdown(dt)) return;

    // 计时器
    P.invuln = Math.max(0, P.invuln - dt);
    P.dashCd = Math.max(0, P.dashCd - dt);
    P.skillCd = Math.max(0, P.skillCd - dt);
    P.castT = Math.max(0, P.castT - dt);
    if (P.dashT > 0) { P.dashT -= dt; if (P.dashT < 0) P.dashT = 0; }
    if (G.lockTimer > 0) G.lockTimer = Math.max(0, G.lockTimer - dt);
    if (G.comboTimer > 0) {
      G.comboTimer -= dt;
      if (G.comboTimer <= 0) { G.comboTimer = 0; G.combo = 0; }
    }
    if (P.attack.active) updateAttack(dt);
    else if (P.chainTimer > 0) {
      P.chainTimer -= dt;
      if (P.chainTimer <= 0) { P.chainTimer = 0; P.comboNext = 0; }
    }

    updatePlayerMovement(dt);
    updateBells(dt);
    updatePickups(dt);
    updateEnemies(dt);
    updateBossAI(dt);
    updateBossVisuals(dt);
    updateBossCircle(dt);
    updatePlayerShots(dt);
    updateEnemyShots(dt);
    updateTelegraphs(dt);
    G.runTime += dt;

    // 残影 / 姿势
    updateHeroVisual(dt);
  }

  function updateTitle(dt) {
    P.moving = false;
    P.facing = dampAngle(P.facing, TITLE_FACING, 2.8, dt);
    updateHeroVisual(dt);
    updateBossCircle(dt);
  }

  /* =========================================================
     HUD / 小地图 / 结算
     ========================================================= */
  var MINI_SCALE = 5.25, MINI_C = 160;

  function setSkillUI(btn, cd, notReady, charged) {
    if (!btn) return;
    btn.style.setProperty('--cd', cd.toFixed(3));
    btn.classList.toggle('not-ready', !!notReady);
    if (charged !== undefined) btn.classList.toggle('charged', !!charged);
  }

  function updateHUD() {
    if (!P || !G) return;

    var hpPct = clamp(P.hp / P.maxHp, 0, 1) * 100;
    var hpInt = Math.ceil(P.hp);
    if (Math.abs(hpPct - (uiCache.hpPct === undefined ? -1 : uiCache.hpPct)) > 0.05 || hpInt !== uiCache.hpInt) {
      uiCache.hpPct = hpPct; uiCache.hpInt = hpInt;
      dom.hpFill.style.width = hpPct.toFixed(1) + '%';
      dom.hpText.textContent = String(Math.max(0, hpInt));
      var low = P.hp / P.maxHp < 0.3;
      if (low !== uiCache.low) {
        uiCache.low = low;
        if (dom.playerCard) dom.playerCard.classList.toggle('low', low);
      }
    }
    var energyPct = clamp(P.energy / 100, 0, 1) * 100;
    var energyInt = Math.round(P.energy);
    if (Math.abs(energyPct - (uiCache.energyPct === undefined ? -1 : uiCache.energyPct)) > 0.05 || energyInt !== uiCache.energyInt) {
      uiCache.energyPct = energyPct; uiCache.energyInt = energyInt;
      dom.energyFill.style.width = energyPct.toFixed(1) + '%';
      dom.energyText.textContent = String(energyInt);
    }

    var sec = Math.floor(G.runTime);
    if (sec !== uiCache.timerSec) {
      uiCache.timerSec = sec;
      dom.timer.textContent = formatTime(sec);
    }

    var op = G.objectivePhase;
    var text = op === 'collect' ? '寻找散落的星铃'
      : op === 'awakening' ? '星铃齐鸣，夜色正在聚合…'
        : op === 'boss' ? '击败夜蚀女王 · 夜琉璃'
          : '夜色消散，星铃重鸣';
    var countText = op === 'collect' ? (G.bells + ' / 8') : (op === 'awakening' ? '……' : (op === 'boss' ? 'BOSS' : ''));
    if (text !== uiCache.objectiveText) {
      uiCache.objectiveText = text;
      dom.objectiveText.textContent = text;
    }
    if (countText !== uiCache.objectiveCount) {
      uiCache.objectiveCount = countText;
      dom.objectiveCount.textContent = countText;
    }
    if (G.bells !== uiCache.bells && dom.bellDots) {
      uiCache.bells = G.bells;
      var dots = dom.bellDots.children;
      for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i < G.bells);
    }

    var showBoss = op === 'boss' && B && B.active && !B.dead;
    if (showBoss !== uiCache.bossShow) {
      uiCache.bossShow = showBoss;
      dom.bossBar.classList.toggle('show', showBoss);
    }
    if (showBoss) {
      var bossPct = Math.round(clamp(B.hp / B.maxHp, 0, 1) * 1000) / 10;
      if (bossPct !== uiCache.bossHp) {
        uiCache.bossHp = bossPct;
        dom.bossFill.style.width = bossPct.toFixed(1) + '%';
      }
      var phaseText = B.phase === 2 ? 'PHASE II' : 'PHASE I';
      if (phaseText !== uiCache.bossPhase) {
        uiCache.bossPhase = phaseText;
        dom.bossPhase.textContent = phaseText;
        dom.bossBar.classList.toggle('phase-two', B.phase === 2);
      }
    }

    var comboOn = G.combo >= 2 && G.comboTimer > 0;
    if (comboOn !== uiCache.comboOn) {
      uiCache.comboOn = comboOn;
      dom.combo.classList.toggle('on', comboOn);
    }
    if (comboOn && G.combo !== uiCache.comboNum) {
      uiCache.comboNum = G.combo;
      dom.comboNum.textContent = String(G.combo);
    }

    // 技能冷却
    var skCd = P.skillCd > 0 ? clamp(P.skillCd / P.skillCdMax, 0, 1) : 0;
    setSkillUI(dom.skSkill, skCd, skCd > 0 || P.energy < SKILL_COST, false);
    var dashCd = P.dashCd > 0 ? clamp(P.dashCd / P.dashCdMax, 0, 1) : 0;
    setSkillUI(dom.skDash, dashCd, dashCd > 0, false);
    var ultCd = 1 - clamp(P.energy / 100, 0, 1);
    setSkillUI(dom.skUlt, ultCd, P.energy < 100, P.energy >= 100);
    if (dom.tUlt) dom.tUlt.classList.toggle('charged', P.energy >= 100);
  }

  function invalidateUI() {
    uiCache.hpInt = -1; uiCache.hpPct = -1; uiCache.energyInt = -1; uiCache.energyPct = -1;
    uiCache.timerSec = -1; uiCache.bossShow = null; uiCache.bossHp = -1; uiCache.bossPhase = '';
    uiCache.comboOn = null; uiCache.comboNum = -1; uiCache.objectiveText = null;
    uiCache.objectiveCount = null; uiCache.bells = -1; uiCache.low = null;
  }

  function initMinimap() {
    if (!dom.minimap) return;
    minimapCtx = dom.minimap.getContext('2d');
    minimapBase = document.createElement('canvas');
    minimapBase.width = 320; minimapBase.height = 320;
    var g = minimapBase.getContext('2d');
    var S = MINI_SCALE, C = MINI_C;
    function mx(x) { return C + x * S; }
    function mz(z) { return C + z * S; }
    g.clearRect(0, 0, 320, 320);
    var bg = g.createRadialGradient(160, 150, 20, 160, 160, 190);
    bg.addColorStop(0, '#251b48'); bg.addColorStop(1, '#0e0922');
    g.fillStyle = bg; g.fillRect(0, 0, 320, 320);
    // 网格环
    g.save(); g.translate(C, C);
    for (var rr = 60; rr <= 140; rr += 40) {
      g.strokeStyle = 'rgba(255,225,245,.06)'; g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke();
    }
    g.strokeStyle = 'rgba(255,225,245,.045)';
    g.beginPath(); g.moveTo(-145, 0); g.lineTo(145, 0); g.moveTo(0, -145); g.lineTo(0, 145); g.stroke();
    g.restore();

    // 岛
    g.save();
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12;
    g.fillStyle = '#3d7f80';
    g.beginPath(); g.arc(C, C, 25.6 * S, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,228,244,.3)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(C, C, 25.6 * S, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,222,170,.38)'; g.lineWidth = 1.2; g.setLineDash([4, 5]);
    g.beginPath(); g.arc(C, C, 24.15 * S, 0, TAU); g.stroke();
    g.setLineDash([]);

    // 草地色块
    g.save();
    g.beginPath(); g.arc(C, C, 25.5 * S, 0, TAU); g.clip();
    var rng = SB.rng(4433);
    for (var p = 0; p < 12; p++) {
      var a = rng() * TAU, rad = 10.5 + rng() * 13;
      g.fillStyle = p % 2 === 0 ? 'rgba(109,191,151,.28)' : 'rgba(56,119,115,.28)';
      g.beginPath(); g.ellipse(mx(Math.cos(a) * rad), mz(Math.sin(a) * rad), 22 + rng() * 30, 15 + rng() * 20, rng() * TAU, 0, TAU); g.fill();
    }
    // 石板路
    g.strokeStyle = 'rgba(248,234,234,.42)'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
    function path(points) {
      g.beginPath();
      for (var i = 0; i < points.length; i++) {
        if (i === 0) g.moveTo(mx(points[i][0]), mz(points[i][1])); else g.lineTo(mx(points[i][0]), mz(points[i][1]));
      }
      g.stroke();
    }
    path([[1.4, 21.2], [1.7, 15], [1.2, 9.5]]);
    path([[0, -9.4], [0, -17.5]]);
    path([[-9.1, 3.2], [-10.4, 4.2]]);
    path([[9.0, 5.2], [12.8, 7.0]]);
    // 广场
    g.fillStyle = 'rgba(225,205,239,.85)'; g.beginPath(); g.arc(C, C, 9.4 * S, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,241,213,.8)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(142,108,184,.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(C, C, 6.0 * S, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,242,215,.55)'; g.lineWidth = 1.1;
    g.beginPath();
    for (var s = 0; s < 8; s++) {
      var sa = s * TAU / 8;
      if (s === 0) g.moveTo(C + Math.cos(sa) * 5.0 * S, C + Math.sin(sa) * 5.0 * S);
      else g.lineTo(C + Math.cos(sa) * 5.0 * S, C + Math.sin(sa) * 5.0 * S);
    }
    g.closePath(); g.stroke();
    // 池塘
    var pond = SB.LOC.pond;
    g.fillStyle = 'rgba(82,182,214,.8)';
    g.beginPath(); g.ellipse(mx(pond.x), mz(pond.z), pond.rx * S, pond.rz * S, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(210,236,255,.55)'; g.lineWidth = 1.5; g.stroke();
    // 学园
    g.fillStyle = 'rgba(242,227,240,.92)';
    g.fillRect(mx(-11.4), mz(-23.0), 22.8 * S, 4.7 * S);
    g.strokeStyle = 'rgba(81,59,109,.9)'; g.lineWidth = 2; g.strokeRect(mx(-11.4), mz(-23.0), 22.8 * S, 4.7 * S);
    g.fillStyle = 'rgba(68,50,100,.95)'; g.fillRect(mx(-2.2), mz(-23.8), 4.4 * S, 1.6 * S);
    g.fillStyle = '#ffcf7a'; g.beginPath(); g.arc(mx(0), mz(-20.6), 3.2, 0, TAU); g.fill();
    // 摊位
    g.fillStyle = 'rgba(176,113,99,.95)'; g.fillRect(mx(-8.4), mz(7.8), 3.2 * S, 1.6 * S);
    // 树
    g.fillStyle = 'rgba(255,166,204,.85)';
    for (var t = 0; t < SB.LOC.trees.length; t++) {
      var tr = SB.LOC.trees[t];
      g.beginPath(); g.arc(mx(tr.x), mz(tr.z), 3.4 * (tr.s || 1), 0, TAU); g.fill();
    }
    // 石灯笼
    g.fillStyle = 'rgba(255,222,156,.9)';
    for (var l = 0; l < SB.LOC.lanterns.length; l++) {
      g.beginPath(); g.arc(mx(SB.LOC.lanterns[l].x), mz(SB.LOC.lanterns[l].z), 1.6, 0, TAU); g.fill();
    }
    g.restore();

    // 鸟居标记
    g.save();
    g.strokeStyle = 'rgba(255,116,139,.95)'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(mx(-3.9), mz(-11.5)); g.lineTo(mx(3.9), mz(-11.5));
    g.moveTo(mx(-3.45), mz(-10.6)); g.lineTo(mx(-3.45), mz(-12.4));
    g.moveTo(mx(3.45), mz(-10.6)); g.lineTo(mx(3.45), mz(-12.4));
    g.stroke();
    g.restore();

    // 外围刻度
    g.strokeStyle = 'rgba(255,232,248,.16)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(C, C, 144, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,226,164,.35)'; g.lineWidth = 1.2;
    for (var n = 0; n < 24; n++) {
      var na = n * TAU / 24;
      g.beginPath();
      g.moveTo(C + Math.cos(na) * 146, C + Math.sin(na) * 146);
      g.lineTo(C + Math.cos(na) * (n % 6 === 0 ? 154 : 150), C + Math.sin(na) * (n % 6 === 0 ? 154 : 150));
      g.stroke();
    }
  }

  function drawMinimap() {
    if (!minimapCtx || !minimapBase || !P) return;
    var g = minimapCtx, S = MINI_SCALE, C = MINI_C, t = G.time;
    g.clearRect(0, 0, 320, 320);
    g.drawImage(minimapBase, 0, 0);

    // 星铃
    for (var i = 0; i < bells.length; i++) {
      var b = bells[i];
      if (b.collected) continue;
      var pulse = 0.75 + 0.25 * Math.sin(t * 3 + b.phase);
      g.save();
      g.translate(C + b.x * S, C + b.z * S);
      g.shadowColor = 'rgba(255,215,140,.95)'; g.shadowBlur = 9 * pulse;
      g.fillStyle = 'rgba(255,227,157,' + (0.75 + pulse * 0.25) + ')';
      g.rotate(Math.PI / 4);
      g.fillRect(-3.6, -3.6, 7.2, 7.2);
      g.restore();
    }
    // 光球
    for (var q = 0; q < pickups.length; q++) {
      var pk = pickups[q];
      g.fillStyle = pk.type === 'heal' ? 'rgba(255,143,190,.95)' : 'rgba(143,233,255,.95)';
      g.beginPath(); g.arc(C + pk.x * S, C + pk.z * S, 2.1, 0, TAU); g.fill();
    }
    // 蚀影
    for (var e = 0; e < enemies.length; e++) {
      var en = enemies[e];
      if (en.dead) continue;
      g.save();
      g.globalAlpha = en.aggro ? 0.95 : 0.62;
      g.fillStyle = en.type === 'wisp' ? '#ff8ce8' : '#ff5f9d';
      g.strokeStyle = 'rgba(35,12,55,.85)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(C + en.pos.x * S, C + en.pos.z * S, en.type === 'wisp' ? 2.6 : 3.1, 0, TAU); g.fill(); g.stroke();
      g.restore();
    }
    // Boss
    if (B && B.active && !B.dead) {
      var bx = C + B.pos.x * S, bz = C + B.pos.z * S;
      var bp = 0.75 + Math.sin(t * 4) * 0.2;
      g.save();
      g.shadowColor = 'rgba(255,105,220,.9)'; g.shadowBlur = 12;
      g.translate(bx, bz);
      g.rotate(Math.PI / 4);
      g.fillStyle = 'rgba(255,104,220,' + (0.65 + bp * 0.3) + ')';
      g.strokeStyle = 'rgba(255,240,252,.9)'; g.lineWidth = 1.5;
      g.fillRect(-5.2, -5.2, 10.4, 10.4); g.strokeRect(-5.2, -5.2, 10.4, 10.4);
      g.restore();
    }
    // 玩家
    var px = C + P.pos.x * S, pz = C + P.pos.z * S;
    g.save();
    g.translate(px, pz);
    // 视野扇
    var camAngle = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));
    g.save();
    g.rotate(camAngle);
    var cone = g.createRadialGradient(0, 0, 2, 0, 0, 34);
    cone.addColorStop(0, 'rgba(255,233,185,.32)'); cone.addColorStop(1, 'rgba(255,233,185,0)');
    g.fillStyle = cone;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34, -0.5, 0.5); g.closePath(); g.fill();
    g.restore();
    var ang = Math.atan2(Math.sin(P.facing), -Math.cos(P.facing));
    g.rotate(ang);
    g.fillStyle = '#fff7e8'; g.strokeStyle = '#3c245d'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, -8.4); g.lineTo(6.2, 6.4); g.lineTo(0, 3.5); g.lineTo(-6.2, 6.4); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    // 外圈
    g.strokeStyle = 'rgba(255,228,245,.16)'; g.lineWidth = 2;
    g.strokeRect(3, 3, 314, 314);
  }

  function showResultModal(victory) {
    var win = !!victory;
    dom.resultCard.classList.toggle('defeat', !win);
    dom.resultKicker.textContent = win ? 'MISSION COMPLETE' : 'MISSION FAILED';
    dom.resultTitle.textContent = win ? '夜明けの星铃' : '星铃陨落之夜';
    dom.resultDesc.textContent = win
      ? '夜色退去，星铃学园迎来了新的黎明。'
      : '星铃的光芒黯淡了……调整呼吸，再次出发吧。';
    var rank = 'B';
    if (win) {
      rank = (G.finalTime <= 240 && P.hp >= 40) ? 'S' : (G.finalTime <= 360 ? 'A' : 'B');
    }
    dom.resultRank.textContent = win ? rank : 'B';
    dom.statTime.textContent = formatTime(G.finalTime || G.runTime);
    dom.statBells.textContent = G.bells + ' / 8';
    dom.statKills.textContent = String(G.kills);
    dom.statCombo.textContent = String(G.maxCombo);
    dom.statScore.textContent = String(Math.round(G.score)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    hideTip();
    openModal('result');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  /* =========================================================
     重置 / 开始 / 暂停 / 标题
     ========================================================= */
  function resetHeroPose() {
    if (!heroRig || !P) return;
    var R = SB.HERO_REST, rig = heroRig;
    rig.root.position.set(P.pos.x, 0, P.pos.z);
    rig.root.rotation.set(0, P.facing, 0);
    rig.root.scale.setScalar(1);
    rig.body.position.set(0, 0, 0); rig.body.rotation.set(0, 0, 0);
    rig.head.rotation.set(R.headX, 0, R.headZ);
    rig.armR.rotation.set(R.armRx, 0, R.armRz); rig.armL.rotation.set(R.armLx, 0, R.armLz);
    rig.elbowR.rotation.x = R.elbowRx; rig.elbowL.rotation.x = R.elbowLx;
    rig.sword.rotation.set(R.swordRx, 0, R.swordRz);
    rig.legL.rotation.x = 0; rig.legR.rotation.x = 0;
    rig.tailL.rotation.set(0, 0, 0); rig.tailR.rotation.set(0, 0, 0);
    rig.ahoge.rotation.set(0, 0, 0);
    rig.faceMat.map = rig.faceOpen; rig.faceMat.needsUpdate = true;
    if (heroSlash) heroSlash.visible = false;
    if (heroShadow) { heroShadow.visible = true; heroShadow.material.opacity = 0.82; }
  }

  function resetRun(forTitle) {
    closeAllModals();
    hideTip(); hideBanner(); hideCutin(); setLetterbox(false); setHudHidden(false);
    if (dom.hurtFx) dom.hurtFx.classList.remove('on');
    if (dom.whiteFx) dom.whiteFx.classList.remove('on');
    if (dom.toasts) dom.toasts.innerHTML = '';
    if (dom.combo) dom.combo.classList.remove('on');
    clearEnemyShots(); clearPlayerShots(); clearTelegraphs(); clearPickups();
    clearRings(); clearFloatTexts(); clearParticles();
    for (var i = enemies.length - 1; i >= 0; i--) removeEnemy(enemies[i]);
    enemies.length = 0;

    P = createPlayerState();
    P.facing = forTitle ? TITLE_FACING : Math.PI;
    resetHeroPose();
    B = createBossState();
    B.rig = bossRig; B.root = bossRig.root; B.circle = bossCircle; B.shadow = bossShadow;
    resetBossRigPose();
    bossRig.root.visible = false;
    if (bossCircle) { bossCircle.visible = false; bossCircle.material.opacity = 0; bossCircle.scale.setScalar(1); }
    if (bossShadow) { bossShadow.visible = false; bossShadow.material.opacity = 0; }
    if (playerCircle) { playerCircle.visible = false; playerCircle.material.opacity = 0; }
    resetBells();

    G.runTime = 0; G.finalTime = 0; G.score = 0; G.bells = 0; G.kills = 0;
    G.combo = 0; G.comboTimer = 0; G.maxCombo = 0;
    G.objectivePhase = 'collect'; G.bossCountdown = 0;
    G.cinematic = null; G.cutin = null; G.lockTimer = 0; G.shake = 0;
    G.tutorial = { combat: false, ult: false, bossJump: false, lowHp: false, collectTip: false };
    G.modal = null;
    if (cam) { cam.yaw = 0; cam.pitch = 0.30; cam.dist = 8.6; cam.fov = forTitle ? 37 : 42; cam.snap = true; }
    releaseInput();
    invalidateUI();
    if (dom.bossBar) dom.bossBar.classList.remove('show', 'phase-two');

    if (!forTitle) {
      for (var e = 0; e < SB.LOC.enemies.length; e++) {
        var def = SB.LOC.enemies[e];
        spawnEnemy(def.type, def.x, def.z, {});
      }
    }
    updateHUD();
  }

  function ensureAudio() {
    if (!window.BellAudio) return;
    window.BellAudio.init();
    window.BellAudio.setMuted(settings.muted);
    if (!G.audioUnlocked) {
      G.audioUnlocked = true;
      if (G.phase === 'title' && !settings.muted) window.BellAudio.setMode('title');
    } else if (window.BellAudio.resume) {
      window.BellAudio.resume();
    }
  }

  function startGame() {
    if (G.phase === 'playing') return;
    var fromTitle = G.phase === 'title';
    window.BellAudio.init();
    window.BellAudio.setMuted(settings.muted);
    window.BellAudio.setVolume(0.78);
    G.audioUnlocked = true;
    closeAllModals();
    resetRun(false);
    if (cam) cam.snap = !fromTitle;
    setPhase('playing');
    G.lockTimer = fromTitle ? 0.85 : 0.35;
    window.BellAudio.setMode('explore');
    updateHUD();
    hideBoot();
    if (fromTitle) {
      showTip(isTouch ? '左侧摇杆移动 · 拖动画面旋转视角 · 右下按钮攻击、技能、跳跃'
        : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动 · <kbd>Space</kbd> 跳跃 · <kbd>右键拖动</kbd> 旋转视角 · <kbd>J</kbd> 连斩', 7000);
    } else {
      showTip('再次踏上星铃之夜。', 3000);
    }
    window.BellAudio.sfx('ui');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function pauseGame() {
    if (G.phase !== 'playing' || G.cinematic || G.cutin || P.dead) return false;
    if (anyModalOpen()) return false;
    setPhase('paused');
    releaseInput();
    openModal('pause');
    hideTip();
    window.BellAudio.sfx('ui');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    return true;
  }

  function resumeGame() {
    if (G.phase !== 'paused') return;
    closeModal('pause');
    modalState.helpReturn = null;
    setPhase('playing');
    releaseInput();
    G.lockTimer = Math.max(G.lockTimer, 0.12);
    window.BellAudio.sfx('ui');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function openHelpFrom(from) {
    if (modalState.open === 'help') return;
    modalState.helpReturn = from;
    if (from === 'pause') closeModal('pause');
    openModal('help');
    window.BellAudio.sfx('ui');
  }
  function closeHelpModal() {
    if (modalState.open !== 'help') return;
    closeModal('help');
    var ret = modalState.helpReturn;
    modalState.helpReturn = null;
    if (ret === 'pause') {
      openModal('pause');
    }
    window.BellAudio.sfx('ui');
  }
  function handleHelpKey() {
    if (G.phase === 'title') {
      if (modalState.open === 'help') closeHelpModal();
      else if (!modalState.open) openHelpFrom('title');
    } else if (G.phase === 'playing') {
      if (G.cinematic || G.cutin || P.dead) return;
      if (anyModalOpen()) return;
      if (pauseGame()) openHelpFrom('pause');
    } else if (G.phase === 'paused') {
      if (modalState.open === 'help') closeHelpModal();
      else if (modalState.open === 'pause' || !anyModalOpen()) openHelpFrom('pause');
    }
  }
  function handleEscape() {
    if (G.phase === 'title') {
      if (modalState.open === 'help') closeHelpModal();
    } else if (G.phase === 'playing') {
      if (G.cinematic || G.cutin || P.dead) return;
      if (modalState.open === 'help') closeHelpModal();
      else if (modalState.open === 'pause') resumeGame();
      else if (!anyModalOpen()) pauseGame();
    } else if (G.phase === 'paused') {
      if (modalState.open === 'help') closeHelpModal();
      else if (modalState.open === 'pause') resumeGame();
    }
  }

  function returnToTitle() {
    if (G.phase === 'title') return;
    window.BellAudio.sfx('ui');
    closeAllModals();
    resetRun(true);
    setPhase('title');
    if (G.audioUnlocked) {
      window.BellAudio.init();
      window.BellAudio.setMode('title');
    }
    updateHUD();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function toggleQuality() {
    settings.quality = settings.quality === 'high' ? 'performance' : 'high';
    applyQuality();
    updateQualityUI();
    saveSettings();
    window.BellAudio.sfx('ui');
  }

  function applyQuality() {
    if (!renderer) return;
    var high = settings.quality !== 'performance';
    renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 2) : 1);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (env && env.sun) env.sun.castShadow = high;
    if (renderer.shadowMap.enabled !== high) {
      renderer.shadowMap.enabled = high;
      if (scene) {
        scene.traverse(function (o) {
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach(function (m) { m.needsUpdate = true; });
            else o.material.needsUpdate = true;
          }
        });
      }
    }
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  }

  function onResize() {
    if (!renderer || !camera) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  /* ---------- 绑定 UI ---------- */
  function bindClick(el, fn) {
    if (!el) return;
    el.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      fn(e);
      if (el.blur) el.blur();
    });
  }
  function bindPointer(el, fn) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      fn(e);
      if (el.blur) el.blur();
    });
    el.addEventListener('click', function (e) { e.preventDefault(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function initUI() {
    dom.playerCard = document.querySelector('.player-card');
    if (dom.bellDots) {
      dom.bellDots.innerHTML = '';
      for (var d = 0; d < 8; d++) dom.bellDots.appendChild(document.createElement('i'));
    }
    if (dom.portrait && SB.portraitCanvas) {
      var pctx = dom.portrait.getContext('2d');
      pctx.clearRect(0, 0, 160, 160);
      pctx.drawImage(SB.portraitCanvas, 0, 0, 160, 160);
    }
    if (dom.cutinPortrait && SB.portraitURL) {
      dom.cutinPortrait.style.backgroundImage = 'url("' + SB.portraitURL + '")';
    }
    updateSoundUI();
    updateQualityUI();
    updateBestRecordUI();
    if (isTouch) {
      var note = document.querySelector('.title-note');
      if (note) note.innerHTML = '<span>单人离线 · 支持触屏与键鼠</span>';
    }
    if (dom.fullBtn && !(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
      dom.fullBtn.style.display = 'none';
    }
    if (dom.skAttack) dom.skAttack.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); requestAttack(); dom.skAttack.blur(); });
    if (dom.skSkill) dom.skSkill.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); requestSkill(); dom.skSkill.blur(); });
    if (dom.skDash) dom.skDash.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); requestDash(); dom.skDash.blur(); });
    if (dom.skUlt) dom.skUlt.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); requestUltimate(); dom.skUlt.blur(); });

    bindClick(dom.startBtn, startGame);
    bindClick(dom.howtoBtn, function () { openHelpFrom('title'); });
    bindClick(dom.titleHelpBtn, function () { openHelpFrom('title'); });
    bindClick(dom.titleSoundBtn, toggleMute);
    bindClick(dom.soundBtn, toggleMute);
    bindClick(dom.fullBtn, toggleFullscreen);
    bindClick(dom.pauseBtn, pauseGame);
    bindClick(dom.helpBtn, handleHelpKey);
    bindClick(dom.resumeBtn, resumeGame);
    bindClick(dom.restartBtn, function () { startGame(); });
    bindClick(dom.pauseHelpBtn, function () { openHelpFrom('pause'); });
    bindClick(dom.toTitleBtn, returnToTitle);
    bindClick(dom.pauseSoundBtn, toggleMute);
    bindClick(dom.qualityBtn, toggleQuality);
    bindClick(dom.helpCloseBtn, closeHelpModal);
    bindClick(dom.resultRetryBtn, function () { startGame(); });
    bindClick(dom.resultTitleBtn, returnToTitle);

    var backdrops = document.querySelectorAll('.modal-backdrop[data-close]');
    for (var b = 0; b < backdrops.length; b++) {
      (function (bd) {
        bd.addEventListener('click', function () {
          var which = bd.getAttribute('data-close');
          if (which === 'pause') resumeGame();
          else if (which === 'help') closeHelpModal();
        });
      })(backdrops[b]);
    }

    bindPointer(dom.tAttack, requestAttack);
    bindPointer(dom.tSkill, requestSkill);
    bindPointer(dom.tDash, requestDash);
    bindPointer(dom.tJump, requestJump);
    bindPointer(dom.tUlt, requestUltimate);
  }

  /* =========================================================
     输入
     ========================================================= */
  function releaseInput() {
    if (!input) return;
    input.keys = Object.create(null);
    input.joy.x = 0; input.joy.y = 0; input.joy.active = false; input.joy.id = null;
    if (dom.joyKnob) dom.joyKnob.style.transform = 'translate(-50%, -50%)';
    input.mouse.right = false; input.mouse.dragging = false; input.mouse.id = null;
    input.touchCam.active = false; input.touchCam.id = null;
    document.body.classList.remove('dragging');
  }

  function initInput() {
    var canvas = renderer.domElement;

    window.addEventListener('pointerdown', ensureAudio, { passive: true });
    window.addEventListener('keydown', ensureAudio);

    function onKeyDown(e) {
      if (e.repeat && (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'KeyH' || e.code === 'KeyM' || e.code === 'KeyF')) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); handleEscape(); return; }
      if (e.code === 'KeyH') { e.preventDefault(); handleHelpKey(); return; }
      if (e.code === 'KeyM') { e.preventDefault(); toggleMute(); return; }
      if (e.code === 'KeyF') { e.preventDefault(); toggleFullscreen(); return; }

      if (G.phase === 'title') {
        if (modalState.open === 'help') return;
        if (e.code === 'Enter' || e.code === 'Space') {
          var ae = document.activeElement;
          if (ae && ae.tagName === 'BUTTON' && ae.id !== 'startBtn') return;
          e.preventDefault();
          startGame();
        }
        return;
      }
      if (G.phase === 'victory' || G.phase === 'defeat') {
        if (e.code === 'Enter' && modalState.open === 'result') { e.preventDefault(); startGame(); }
        return;
      }
      if (G.phase === 'paused') {
        if ((e.code === 'Enter' || e.code === 'Space') && modalState.open === 'pause') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (G.phase !== 'playing') return;
      if (G.cinematic || G.cutin) return;
      if (anyModalOpen()) return;
      if (e.repeat) return;
      switch (e.code) {
        case 'KeyJ': e.preventDefault(); requestAttack(); break;
        case 'KeyK': e.preventDefault(); requestSkill(); break;
        case 'KeyR': e.preventDefault(); requestUltimate(); break;
        case 'ShiftLeft': case 'ShiftRight': e.preventDefault(); requestDash(); break;
        case 'Space': e.preventDefault(); requestJump(); break;
        case 'KeyW': case 'KeyA': case 'KeyS': case 'KeyD':
        case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown':
          e.preventDefault(); input.keys[e.code] = true; break;
        default: break;
      }
    }
    function onKeyUp(e) {
      if (input.keys) input.keys[e.code] = false;
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ---------- 鼠标 / 触屏视角 ----------
    function onCanvasPointerDown(e) {
      if (e.pointerType === 'touch') {
        if (!(G.phase === 'playing' && !G.cinematic && !G.cutin && !anyModalOpen())) return;
        input.touchCam.active = true; input.touchCam.id = e.pointerId;
        input.touchCam.x = e.clientX; input.touchCam.y = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (e.button === 2) {
        input.mouse.right = true; input.mouse.id = e.pointerId; input.mouse.dragging = false;
        input.mouse.moved = 0; input.mouse.downT = performance.now();
        input.mouse.lastX = e.clientX; input.mouse.lastY = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
        e.preventDefault();
        return;
      }
      if (e.button === 0) {
        requestAttack();
      }
    }
    function onWindowPointerMove(e) {
      if (input.touchCam.active && e.pointerId === input.touchCam.id) {
        var tdx = e.clientX - input.touchCam.x, tdy = e.clientY - input.touchCam.y;
        input.touchCam.x = e.clientX; input.touchCam.y = e.clientY;
        if (G.phase === 'playing' && !G.cinematic && !G.cutin && !anyModalOpen()) {
          cam.yaw -= tdx * 0.0048;
          cam.pitch = clamp(cam.pitch + tdy * 0.0036, 0.10, 1.02);
        }
      }
      if (input.mouse.right && e.pointerId === input.mouse.id) {
        var mdx = e.clientX - input.mouse.lastX, mdy = e.clientY - input.mouse.lastY;
        input.mouse.lastX = e.clientX; input.mouse.lastY = e.clientY;
        input.mouse.moved += Math.abs(mdx) + Math.abs(mdy);
        if (input.mouse.moved > 6) input.mouse.dragging = true;
        if (input.mouse.dragging) {
          document.body.classList.add('dragging');
          if (G.phase === 'playing' && !G.cinematic && !G.cutin && !anyModalOpen()) {
            cam.yaw -= mdx * 0.0045;
            cam.pitch = clamp(cam.pitch + mdy * 0.0032, 0.10, 1.02);
          }
        }
      }
    }
    function finishPointer(e, cancelled) {
      if (input.touchCam.active && e.pointerId === input.touchCam.id) {
        input.touchCam.active = false; input.touchCam.id = null;
      }
      if (input.mouse.right && e.pointerId === input.mouse.id) {
        var wasDrag = input.mouse.dragging;
        var dur = performance.now() - input.mouse.downT;
        input.mouse.right = false; input.mouse.dragging = false; input.mouse.id = null;
        document.body.classList.remove('dragging');
        if (!cancelled && !wasDrag && dur < 330 && G.phase === 'playing' && !G.cinematic && !G.cutin && !anyModalOpen()) {
          requestSkill();
        }
      }
    }
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', function (e) { finishPointer(e, false); });
    window.addEventListener('pointercancel', function (e) { finishPointer(e, true); });
    canvas.addEventListener('wheel', function (e) {
      if (G.phase === 'playing' && !G.cinematic && !G.cutin && !anyModalOpen()) {
        e.preventDefault();
        cam.dist = clamp(cam.dist + e.deltaY * 0.0018, 5.0, 12.5);
      }
    }, { passive: false });

    // ---------- 触屏摇杆 ----------
    function updateJoy(e) {
      if (!dom.joyBase) return;
      var r = dom.joyBase.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var max = r.width * 0.34;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > max) { dx *= max / len; dy *= max / len; }
      input.joy.x = dx / max; input.joy.y = -dy / max;
      if (dom.joyKnob) dom.joyKnob.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))';
    }
    function resetJoy() {
      input.joy.active = false; input.joy.id = null; input.joy.x = 0; input.joy.y = 0;
      if (dom.joyKnob) dom.joyKnob.style.transform = 'translate(-50%, -50%)';
    }
    if (dom.joyBase) {
      dom.joyBase.addEventListener('pointerdown', function (e) {
        if (G.phase !== 'playing' || anyModalOpen() || G.cinematic || G.cutin) return;
        input.joy.active = true; input.joy.id = e.pointerId;
        updateJoy(e);
        try { dom.joyBase.setPointerCapture(e.pointerId); } catch (err) { }
        if (e.cancelable) e.preventDefault();
      });
      dom.joyBase.addEventListener('pointermove', function (e) {
        if (!input.joy.active || e.pointerId !== input.joy.id) return;
        updateJoy(e);
        if (e.cancelable) e.preventDefault();
      });
      dom.joyBase.addEventListener('pointerup', function (e) { if (e.pointerId === input.joy.id) resetJoy(); });
      dom.joyBase.addEventListener('pointercancel', function (e) { if (e.pointerId === input.joy.id) resetJoy(); });
    }

    // ---------- 其它 ----------
    window.addEventListener('blur', function () { releaseInput(); });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', function () { setTimeout(onResize, 200); });
    document.addEventListener('fullscreenchange', function () { onResize(); updateFullscreenUI(); });
    document.addEventListener('webkitfullscreenchange', function () { onResize(); updateFullscreenUI(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        releaseInput();
        if (G.phase === 'playing' && !G.cinematic && !G.cutin) pauseGame();
      } else if (window.BellAudio.resume) {
        window.BellAudio.resume();
      }
    });
  }

  /* =========================================================
     特效初始化 / 主循环 / 启动
     ========================================================= */
  function initFX() {
    var pos = new Float32Array(FX_MAX * 3), col = new Float32Array(FX_MAX * 3);
    for (var i = 0; i < FX_MAX; i++) { pos[i * 3] = 0; pos[i * 3 + 1] = -999; pos[i * 3 + 2] = 0; }
    particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    particleAttr = particleGeo.attributes.position;
    particleColAttr = particleGeo.attributes.color;
    var pmat = new THREE.PointsMaterial({
      size: 0.2, map: SB.tex.glow, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    var pts = new THREE.Points(particleGeo, pmat);
    pts.frustumCulled = false; pts.renderOrder = 9;
    scene.add(pts);

    ringGeoFX = new THREE.RingGeometry(0.78, 1, 64); ringGeoFX.rotateX(-Math.PI / 2);
    teleRingGeo = new THREE.RingGeometry(0.9, 1, 64); teleRingGeo.rotateX(-Math.PI / 2);
    teleDiscGeo = new THREE.CircleGeometry(1, 48); teleDiscGeo.rotateX(-Math.PI / 2);
    shotGeoCore = new THREE.SphereGeometry(0.18, 12, 10);
    shotMatCore = SB.basic(0xff8fee);

    heroSlash = SB.sprite(SB.tex.slashPlayer, 0xffffff, 3.0, 2.2, 0, true);
    heroSlash.material.depthTest = false;
    heroSlash.material.depthWrite = false;
    heroSlash.position.set(0, 1.06, 0.38);
    heroSlash.renderOrder = 16;
    heroSlash.visible = false;
    heroRig.root.add(heroSlash);

    heroShadow = SB.makeBlobShadow(1.18, 0.82);
    scene.add(heroShadow);
    bossShadow = SB.makeBlobShadow(4.9, 0.5);
    bossShadow.visible = false;
    scene.add(bossShadow);
    bossCircle = SB.makeGroundCircle(SB.tex.magicBoss, 5.2, 0xffffff, 0, true);
    bossCircle.visible = false;
    scene.add(bossCircle);
    playerCircle = SB.makeGroundCircle(SB.tex.magicPlayer, 5.0, 0xffffff, 0, true);
    playerCircle.visible = false;
    scene.add(playerCircle);
  }

  function updatePlayerCircle(dt) {
    if (!playerCircle || !P) return;
    if (G.cutin) {
      playerCircle.visible = true;
      playerCircle.position.set(P.pos.x, 0.061, P.pos.z);
      playerCircle.rotation.y += dt * 0.8;
      playerCircle.material.opacity = Math.min(0.82, 0.18 + G.cutin.t * 0.8);
      playerCircle.scale.setScalar(1.0 + Math.sin(G.time * 4.2) * 0.03);
    } else if (playerCircle.visible) {
      playerCircle.material.opacity = damp(playerCircle.material.opacity, 0, 8, dt);
      if (playerCircle.material.opacity < 0.02) playerCircle.visible = false;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!lastFrame) lastFrame = now;
    var dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    dt = Math.min(dt, 0.05);
    G.time += dt;

    if (G.phase === 'title') {
      updateTitle(dt);
      updateBellsVisual(dt);
      updateFX(dt);
    } else if (G.phase === 'playing') {
      if (G.cinematic) {
        updateCinematic(dt);
        updateFX(dt);
        updateHeroVisual(dt);
        updateBossVisuals(dt);
        updateBossCircle(dt);
        updateBellsVisual(dt);
      } else if (G.cutin) {
        updateCutin(dt);
        updateFX(dt);
        updateHeroVisual(dt);
        updateBossVisuals(dt);
        updateBossCircle(dt);
        updateBellsVisual(dt);
      } else {
        updatePlaying(dt);
        updateFX(dt);
      }
    } else if (G.phase === 'paused') {
      // 暂停：世界静止，仅保留镜头和 HUD
    } else if (G.phase === 'victory') {
      updateHeroVisual(dt);
      updateBellsVisual(dt);
      updateBossCircle(dt);
      updateFX(dt);
    } else if (G.phase === 'defeat') {
      updateBellsVisual(dt);
      updateBossCircle(dt);
      updateFX(dt);
    }

    updatePlayerCircle(dt);
    SB.updateEnvironment(env, dt, G.time);
    updateCamera(dt);
    updateHUD();
    if (G.phase !== 'title' && G.phase !== 'boot') drawMinimap();
    renderer.render(scene, camera);
    if (!G.booted) {
      G.booted = true;
      hideBoot();
    }
  }

  function stateSnapshot() {
    return {
      phase: G.phase, runTime: Number(G.runTime.toFixed(2)), finalTime: G.finalTime,
      bells: G.bells, kills: G.kills, score: G.score, objectivePhase: G.objectivePhase,
      hp: Math.round(P ? P.hp : 0), energy: Math.round(P ? P.energy : 0),
      bossHp: B ? Math.round(B.hp) : 0, bossActive: B ? B.active : false,
      bossFighting: B ? B.fighting : false, bossState: B ? B.state : '', bossPhase: B ? B.phase : 0,
      bossAction: B ? B.action : null, enemies: enemies.length, enemyShots: enemyShots.length,
      playerShots: playerShots.length, telegraphs: telegraphs.length, pickups: pickups.length,
      cutin: !!G.cutin, cinematic: G.cinematic ? G.cinematic.type : null,
      cameraYaw: cam ? Number(cam.yaw.toFixed(3)) : 0, cameraPos: cam ? [Number(cam.pos.x.toFixed(1)), Number(cam.pos.y.toFixed(1)), Number(cam.pos.z.toFixed(1))] : null,
      playerPos: P ? [Number(P.pos.x.toFixed(2)), Number(P.y.toFixed(2)), Number(P.pos.z.toFixed(2))] : null,
      playerFacing: P ? Number(P.facing.toFixed(2)) : 0,
      modal: modalState.open, errors: (window.__ERR__ || []).slice(-6)
    };
  }

  function validatePlacements() {
    var out = {};
    var pts = [
      { name: 'start', x: SB.LOC.start.x, z: SB.LOC.start.z, r: 0.42 },
      { name: 'bossHome', x: SB.LOC.bossHome.x, z: SB.LOC.bossHome.z, r: 0.42 }
    ];
    SB.LOC.bells.forEach(function (b, i) { pts.push({ name: 'bell' + i, x: b.x, z: b.z, r: 0.42 }); });
    SB.LOC.enemies.forEach(function (e, i) { pts.push({ name: 'enemy' + i, x: e.x, z: e.z, r: 0.55 }); });
    pts.forEach(function (p) {
      var q = { x: p.x, z: p.z };
      var hit = SB.collide(q, p.r, {});
      if (hit) out[p.name] = [Number(q.x.toFixed(2)), Number(q.z.toFixed(2))];
    });
    return out;
  }

  function init() {
    document.body.classList.toggle('touch-ui', isTouch);
    dom.playerCard = document.querySelector('.player-card');

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (err) {
      showBootError('无法创建 WebGL 渲染器。请确认浏览器已开启硬件加速，或换用 Chrome / Edge 再试。');
      return;
    }
    renderer.setPixelRatio(settings.quality === 'performance' ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = settings.quality !== 'performance';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 800);
    camera.position.set(0, 3.2, 18);

    env = SB.buildEnvironment(scene, renderer);
    heroRig = SB.buildHero();
    scene.add(heroRig.root);
    bossRig = SB.buildBoss();
    scene.add(bossRig.root);
    bossRig.root.visible = false;

    P = createPlayerState();
    B = createBossState();
    B.rig = bossRig; B.root = bossRig.root; B.circle = bossCircle; B.shadow = bossShadow;
    input = {
      keys: Object.create(null),
      joy: { x: 0, y: 0, active: false, id: null },
      mouse: { right: false, dragging: false, id: null, moved: 0, downT: 0, lastX: 0, lastY: 0 },
      touchCam: { active: false, id: null, x: 0, y: 0 }
    };
    cam = {
      yaw: 0, pitch: 0.30, dist: 8.6, fov: 37, snap: true,
      pos: new THREE.Vector3(), look: new THREE.Vector3()
    };

    initFX();
    initBells();
    initMinimap();
    initUI();
    initInput();

    window.BellAudio.setMuted(settings.muted);
    window.BellAudio.setVolume(0.78);

    resetRun(true);
    setPhase('title');
    applyQuality();
    updateHUD(true);

    window.__GAME__ = {
      get game() { return G; },
      get player() { return P; },
      get boss() { return B; },
      get cam() { return cam; },
      get renderer() { return renderer; },
      get scene() { return scene; },
      get camera() { return camera; },
      get env() { return env; },
      get heroRig() { return heroRig; },
      get bossRig() { return bossRig; },
      get bells() { return bells; },
      get enemies() { return enemies; },
      get pickups() { return pickups; },
      get enemyShots() { return enemyShots; },
      get telegraphs() { return telegraphs; },
      debug: {
        start: function () { startGame(); return stateSnapshot(); },
        pause: pauseGame,
        resume: resumeGame,
        title: returnToTitle,
        collectAllBells: function () {
          for (var i = 0; i < bells.length; i++) if (!bells[i].collected) collectBell(bells[i]);
          return stateSnapshot();
        },
        skipBossIntro: function () { if (G.cinematic && G.cinematic.type === 'bossIntro') G.cinematic.t = G.cinematic.dur - 0.02; },
        skipBossDeath: function () { if (G.cinematic && G.cinematic.type === 'bossDeath') G.cinematic.t = G.cinematic.dur - 0.02; },
        skipCutin: function () { if (G.cutin) G.cutin.t = G.cutin.dur - 0.02; },
        damageBoss: function (n) { return damageBoss(n || 100, false); },
        phase2: function () { if (B && B.active && B.phase === 1 && !B.dead) startBossPhase2(); },
        killBoss: function () {
          if (!B || !B.active || B.dead) return false;
          if (G.cutin) { B.pendingDeath = true; B.fighting = false; B.invuln = true; B.hp = 0; return true; }
          if (!G.cinematic) { B.hp = 0; startBossDeath(); return true; }
          return false;
        },
        hurt: function (n) { return hurtPlayer(n || 10, null); },
        teleport: function (x, z) { P.pos.set(x, 0, z); var q = { x: x, z: z }; SB.collide(q, 0.42); P.pos.x = q.x; P.pos.z = q.z; },
        setHp: function (n) { P.hp = clamp(n, 0, P.maxHp); },
        setEnergy: function (n) { P.energy = clamp(n, 0, 100); },
        giveUlt: function () { P.energy = 100; },
        ult: function () { requestUltimate(); },
        attack: function () { requestAttack(); },
        skill: function () { requestSkill(); },
        dash: function () { requestDash(); },
        setBossHp: function (n) { if (B && B.active) B.hp = clamp(n, 0, B.maxHp); },
        spawnEnemy: function (type, x, z) { return !!spawnEnemy(type, x, z, { add: true, aggro: true }); },
        state: stateSnapshot,
        validateSpawns: validatePlacements,
        forceBossAction: function (name) { if (B && B.fighting && !B.dead) startBossAction(name); },
        setGod: function (v) { G.debugGod = !!v; },
        setQuality: function (q) {
          settings.quality = q === 'performance' ? 'performance' : 'high';
          applyQuality(); updateQualityUI(); saveSettings();
          return settings.quality;
        },
        addKill: function () { G.kills++; }
      }
    };

    window.__BOOT_HIDDEN__ = false;
    lastFrame = 0;
    requestAnimationFrame(frame);
  }

  try {
    init();
  } catch (err) {
    window.__ERR__.push('init: ' + (err && err.message ? err.message : String(err)));
    showBootError('启动时发生错误：' + (err && err.message ? err.message : String(err)) + '。请刷新页面或换用 Chrome / Edge 再试。');
    if (window.console && console.error) console.error(err);
  }

})();
