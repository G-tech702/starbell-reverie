/* =========================================================
   星铃物语 · 世界构建（一）
   工具 / 贴图 / 材质 / 场景与建筑
   ========================================================= */
(function () {
  'use strict';

  var SB = window.SB = window.SB || {};
  var TAU = Math.PI * 2;
  SB.TAU = TAU;

  /* ---------------- 数学与工具 ---------------- */
  SB.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  SB.lerp = function (a, b, t) { return a + (b - a) * t; };
  SB.damp = function (a, b, lambda, dt) { return a + (b - a) * (1 - Math.exp(-lambda * dt)); };
  SB.dampAngle = function (a, b, lambda, dt) {
    var d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return a + d * (1 - Math.exp(-lambda * dt));
  };
  SB.rand = function (a, b) { return a + Math.random() * (b - a); };
  SB.randInt = function (a, b) { return Math.floor(SB.rand(a, b + 1)); };
  SB.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s += 0x6D2B79F5;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  SB.pick = function (arr, rng) { return arr[Math.floor((rng ? rng() : Math.random()) * arr.length) % arr.length]; };
  SB.$ = function (id) { return document.getElementById(id); };

  /* ---------------- 地点数据 ---------------- */
  var LOC = SB.LOC = {
    start: { x: 2.4, z: 12.9 },
    bossHome: { x: 0, z: -1.6 },
    pond: { x: -15.5, z: 4.8, rx: 5.0, rz: 3.45 },
    bells: [
      { x: 6.2, z: 10.8 },
      { x: -6.8, z: 11.6 },
      { x: 13.2, z: 2.8 },
      { x: -8.2, z: -4.6 },
      { x: 7.6, z: -8.4 },
      { x: -3.8, z: -15.8 },
      { x: -19.2, z: -3.6 },
      { x: 18.2, z: 7.8 }
    ],
    enemies: [
      { type: 'shade', x: 9.2, z: 6.8 },
      { type: 'shade', x: -9.8, z: 6.2 },
      { type: 'wisp', x: -16.8, z: 9.8 },
      { type: 'shade', x: 15.8, z: -2.0 },
      { type: 'shade', x: -12.5, z: -9.2 },
      { type: 'wisp', x: 10.2, z: -12.2 },
      { type: 'shade', x: 2.8, z: -14.2 },
      { type: 'shade', x: 20.0, z: 10.5 }
    ],
    trees: [
      { x: -21.2, z: -11.2, s: 1.15, lean: 0.5 },
      { x: -22.4, z: 2.4, s: 1.0, lean: -0.4 },
      { x: -13.2, z: -16.4, s: 1.0, lean: 0.3 },
      { x: 15.8, z: -15.6, s: 1.12, lean: -0.5 },
      { x: 21.4, z: -6.8, s: 1.15, lean: 0.4 },
      { x: -9.8, z: 18.6, s: 1.05, lean: -0.3 },
      { x: 13.6, z: 17.4, s: 1.0, lean: 0.4 },
      { x: 6.0, z: 21.2, s: 0.92, lean: -0.3 },
      { x: -19.8, z: 11.2, s: 1.08, lean: 0.45 },
      { x: 21.6, z: 4.4, s: 0.86, lean: -0.35 },
      { x: -1.6, z: 21.5, s: 0.95, lean: 0.25 }
    ],
    lanterns: [
      { x: -3.4, z: 9.6, s: 1.0 }, { x: 3.4, z: 9.6, s: 1.0 },
      { x: -2.9, z: -13.2, s: 0.95 }, { x: 2.9, z: -13.2, s: 0.95 },
      { x: -3.2, z: 17.2, s: 1.0 }, { x: 5.8, z: 17.5, s: 1.0 },
      { x: 8.8, z: -1.8, s: 0.95 }, { x: -10.8, z: 8.4, s: 0.95 }
    ],
    stall: { x: -6.8, z: 8.6 },
    banners: [ { x: -5.9, z: -9.9, side: -1 }, { x: 5.9, z: -9.9, side: 1 } ]
  };

  SB.colliders = null;

  /* ---------------- 基础贴图 ---------------- */
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function makeTexture(canvas, opts) {
    opts = opts || {};
    var t = new THREE.CanvasTexture(canvas);
    t.anisotropy = SB.aniso || 4;
    if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    if (opts.nearest) { t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; }
    t.needsUpdate = true;
    return t;
  }
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w * 0.5, h * 0.5);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function starPath(g, cx, cy, outer, inner, points, rot) {
    g.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var a = (rot === undefined ? -Math.PI / 2 : rot) + i * Math.PI / points;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  function makeGlowTexture() {
    var c = makeCanvas(128, 128), g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.22, 'rgba(255,255,255,.72)');
    gr.addColorStop(0.52, 'rgba(255,255,255,.24)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return makeTexture(c);
  }

  function makeSparkTexture() {
    var c = makeCanvas(64, 64), g = c.getContext('2d');
    g.translate(32, 32);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    starPath(g, 0, 0, 27, 4.2, 4, -Math.PI / 2); g.fill();
    g.globalCompositeOperation = 'lighter';
    starPath(g, 0, 0, 13, 2.6, 4, -Math.PI / 4); g.fill();
    return makeTexture(c);
  }

  function makePetalTexture() {
    var c = makeCanvas(64, 64), g = c.getContext('2d');
    g.translate(32, 30); g.rotate(-0.55);
    var gr = g.createLinearGradient(0, -24, 0, 26);
    gr.addColorStop(0, 'rgba(255,246,250,1)');
    gr.addColorStop(0.45, 'rgba(255,196,220,1)');
    gr.addColorStop(1, 'rgba(255,112,165,1)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, -25);
    g.bezierCurveTo(20, -24, 27, -2, 12, 17);
    g.bezierCurveTo(7, 23, 3, 27, 0, 30);
    g.bezierCurveTo(-3, 27, -7, 23, -12, 17);
    g.bezierCurveTo(-27, -2, -20, -24, 0, -25);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(4, 3, 0, 21); g.stroke();
    return makeTexture(c);
  }

  function makeBeamTexture() {
    var c = makeCanvas(128, 512), g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, 'rgba(255,238,190,0)');
    gr.addColorStop(0.35, 'rgba(255,231,170,.16)');
    gr.addColorStop(0.8, 'rgba(255,215,140,.5)');
    gr.addColorStop(1, 'rgba(255,225,165,.85)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
    var hg = g.createLinearGradient(0, 0, 128, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.22, 'rgba(255,255,255,.32)');
    hg.addColorStop(0.5, 'rgba(255,255,255,1)');
    hg.addColorStop(0.78, 'rgba(255,255,255,.32)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = hg; g.fillRect(0, 0, 128, 512);
    g.globalCompositeOperation = 'source-over';
    return makeTexture(c);
  }

  function makeShadowTexture() {
    var c = makeCanvas(128, 128), g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, 'rgba(18,8,40,.62)');
    gr.addColorStop(0.55, 'rgba(18,8,40,.36)');
    gr.addColorStop(1, 'rgba(18,8,40,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(64, 64, 62, 62, 0, 0, TAU); g.fill();
    return makeTexture(c);
  }

  function makeMoonTexture() {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    var aura = g.createRadialGradient(256, 256, 70, 256, 256, 250);
    aura.addColorStop(0, 'rgba(255,231,218,.55)');
    aura.addColorStop(0.4, 'rgba(255,192,214,.22)');
    aura.addColorStop(1, 'rgba(255,192,214,0)');
    g.fillStyle = aura; g.fillRect(0, 0, 512, 512);
    var moon = g.createRadialGradient(214, 194, 18, 256, 256, 172);
    moon.addColorStop(0, '#fffaf1');
    moon.addColorStop(0.45, '#ffe8d9');
    moon.addColorStop(0.82, '#ffc9d8');
    moon.addColorStop(1, '#f7a9cb');
    g.save();
    g.shadowColor = 'rgba(255,211,219,.85)'; g.shadowBlur = 36;
    g.fillStyle = moon; g.beginPath(); g.arc(256, 256, 160, 0, TAU); g.fill();
    g.restore();
    // 月海
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(214,148,181,.22)';
    g.beginPath(); g.ellipse(196, 214, 52, 35, -0.5, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(302, 286, 65, 44, 0.3, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(276, 160, 30, 23, 0.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(210, 142, 25, 12, -0.7, 0, TAU); g.fill();
    g.restore();
    // 月牙暗影（若隐若现）
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,177,206,.2)';
    g.beginPath(); g.arc(318, 208, 133, 0, TAU); g.fill();
    g.restore();
    // 飘带云
    g.strokeStyle = 'rgba(255,236,242,.4)'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(96, 332); g.bezierCurveTo(170, 300, 238, 360, 310, 328); g.bezierCurveTo(358, 306, 400, 322, 430, 300); g.stroke();
    g.strokeStyle = 'rgba(255,236,242,.22)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(132, 362); g.bezierCurveTo(210, 336, 260, 382, 352, 350); g.stroke();
    return makeTexture(c);
  }

  function makeCloudTexture(variant) {
    var c = makeCanvas(512, 256), g = c.getContext('2d');
    var rng = SB.rng(300 + variant * 77);
    g.clearRect(0, 0, 512, 256);
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i++) {
      var bx = 110 + rng() * 290;
      var by = 150 + rng() * 46 - Math.abs(bx - 256) * 0.16;
      var rx = 42 + rng() * 80, ry = 20 + rng() * 34;
      var col = i % 4 === 0 ? '255,213,234' : (i % 4 === 1 ? '255,238,229' : '213,210,255');
      var gr = g.createRadialGradient(bx, by, 2, bx, by, rx);
      gr.addColorStop(0, 'rgba(' + col + ',.26)');
      gr.addColorStop(0.55, 'rgba(' + col + ',.11)');
      gr.addColorStop(1, 'rgba(' + col + ',0)');
      g.save(); g.translate(bx, by); g.scale(rx / ry, 1); g.translate(-bx, -by);
      g.fillStyle = gr; g.beginPath(); g.arc(bx, by, rx, 0, TAU); g.fill(); g.restore();
    }
    return makeTexture(c);
  }

  /* ---------------- 脸部与立绘 ---------------- */
  function drawEye(g, cx, cy, mirror, style, blink) {
    var boss = style === 'boss';
    var line = boss ? '#361638' : '#352248';
    g.save();
    g.translate(cx, cy); g.scale(mirror, 1);
    g.lineJoin = 'round'; g.lineCap = 'round';

    // 眼影
    var shadow = g.createRadialGradient(0, 4, 20, 0, 4, 80);
    shadow.addColorStop(0, boss ? 'rgba(255,83,168,.22)' : 'rgba(255,153,190,.22)');
    shadow.addColorStop(1, 'rgba(255,153,190,0)');
    g.fillStyle = shadow; g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.fill();

    if (blink) {
      g.strokeStyle = line; g.lineWidth = 12;
      g.beginPath(); g.moveTo(-60, 2); g.bezierCurveTo(-30, 30, 30, 30, 64, 2); g.stroke();
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(58, 6); g.quadraticCurveTo(74, 4, 82, -6); g.stroke();
      g.strokeStyle = 'rgba(126,86,142,.45)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(-48, -38); g.quadraticCurveTo(0, -53, 46, -38); g.stroke();
      g.restore();
      return;
    }

    function eyeShape() {
      g.beginPath();
      if (!boss) {
        g.moveTo(64, 6);
        g.bezierCurveTo(54, -30, 28, -56, 0, -60);
        g.bezierCurveTo(-30, -63, -56, -42, -63, -4);
        g.bezierCurveTo(-64, 22, -48, 44, -17, 49);
        g.bezierCurveTo(20, 53, 50, 35, 64, 6);
      } else {
        g.moveTo(70, 1);
        g.bezierCurveTo(54, -34, 22, -55, -8, -58);
        g.bezierCurveTo(-40, -59, -62, -36, -67, 2);
        g.bezierCurveTo(-59, 23, -36, 43, -6, 44);
        g.bezierCurveTo(27, 45, 55, 26, 70, 1);
      }
      g.closePath();
    }

    eyeShape();
    g.fillStyle = boss ? '#fff0fa' : '#fffbf7';
    g.fill();
    g.save(); eyeShape(); g.clip();

    // 虹膜
    var iris = g.createLinearGradient(0, -62, 0, 56);
    if (!boss) {
      iris.addColorStop(0, '#1d1d57');
      iris.addColorStop(0.34, '#4b3cb6');
      iris.addColorStop(0.7, '#9c6cf1');
      iris.addColorStop(1, '#ff9aca');
    } else {
      iris.addColorStop(0, '#34073f');
      iris.addColorStop(0.35, '#8a0d7f');
      iris.addColorStop(0.72, '#ed2d9b');
      iris.addColorStop(1, '#ff9a79');
    }
    g.fillStyle = iris;
    g.beginPath(); g.ellipse(-2, 1, boss ? 42 : 43, boss ? 55 : 59, 0, 0, TAU); g.fill();
    g.lineWidth = 5; g.strokeStyle = boss ? 'rgba(62,8,74,.9)' : 'rgba(38,28,100,.88)';
    g.stroke();
    // 虹膜纹理
    g.strokeStyle = boss ? 'rgba(255,121,200,.3)' : 'rgba(255,255,255,.22)';
    g.lineWidth = 3;
    for (var k = 0; k < 7; k++) {
      var a = k * TAU / 7 + 0.2;
      g.beginPath();
      g.moveTo(-2 + Math.cos(a) * 22, 2 + Math.sin(a) * 26);
      g.lineTo(-2 + Math.cos(a) * 36, 2 + Math.sin(a) * 48);
      g.stroke();
    }
    // 瞳孔
    g.fillStyle = boss ? '#15051e' : '#151032';
    g.beginPath(); g.ellipse(-2, 1, boss ? 10 : 17, boss ? 34 : 31, 0, 0, TAU); g.fill();
    // 虹膜下缘透光
    g.fillStyle = boss ? 'rgba(255,131,91,.4)' : 'rgba(255,201,233,.55)';
    g.beginPath(); g.ellipse(-2, 38, 30, 17, 0, 0, TAU); g.fill();
    // 高光
    g.fillStyle = 'rgba(255,255,255,.96)';
    g.beginPath(); g.ellipse(-24, -24, 16, 20, -0.35, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(18, 22, 7.5, 10, -0.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.beginPath(); g.arc(-8, -44, 4.2, 0, TAU); g.fill();
    if (boss) {
      g.fillStyle = 'rgba(255,219,246,.9)';
      starPath(g, 18, -22, 9, 2.6, 4, 0); g.fill();
    }
    g.restore();

    // 上睫毛
    g.strokeStyle = line; g.lineWidth = 12;
    g.beginPath();
    g.moveTo(-62, -5);
    g.bezierCurveTo(-50, -39, -22, -60, 6, -61);
    g.bezierCurveTo(34, -61, 56, -42, 66, -8);
    g.stroke();
    // 眼尾
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(60, 0); g.quadraticCurveTo(75, -3, 86, -13); g.stroke();
    g.beginPath(); g.moveTo(58, 13); g.quadraticCurveTo(72, 14, 80, 8); g.stroke();
    // 下眼线
    g.strokeStyle = boss ? 'rgba(75,20,80,.55)' : 'rgba(80,45,94,.5)';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(-43, 37); g.quadraticCurveTo(0, 52, 38, 34); g.stroke();
    // 双眼皮
    g.strokeStyle = 'rgba(146,102,156,.55)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-50, -41); g.quadraticCurveTo(0, -66, 50, -43); g.stroke();
    g.restore();
  }

  function drawFace(style, blink) {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    var boss = style === 'boss';
    var line = boss ? '#6e1e62' : '#8b475f';
    // 腮红
    for (var s = -1; s <= 1; s += 2) {
      var bx = 256 + s * 144, by = 298;
      var br = g.createRadialGradient(bx, by, 2, bx, by, 58);
      br.addColorStop(0, boss ? 'rgba(255,96,176,.3)' : 'rgba(255,154,188,.42)');
      br.addColorStop(1, 'rgba(255,154,188,0)');
      g.fillStyle = br; g.beginPath(); g.ellipse(bx, by, 68, 31, 0, 0, TAU); g.fill();
      g.strokeStyle = boss ? 'rgba(255,111,183,.38)' : 'rgba(255,123,158,.5)';
      g.lineWidth = 3; g.lineCap = 'round';
      for (var b = 0; b < 3; b++) {
        g.beginPath();
        g.moveTo(bx - 17 + b * 14, by + 10);
        g.lineTo(bx - 9 + b * 14, by - 8);
        g.stroke();
      }
    }
    // 眉毛
    for (var side = -1; side <= 1; side += 2) {
      g.save();
      g.translate(256 + side * 84, boss ? 158 : 148);
      g.scale(side, 1);
      g.strokeStyle = boss ? '#6a2e60' : '#91708f';
      g.lineWidth = boss ? 10 : 8; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-45, boss ? 8 : 6);
      g.quadraticCurveTo(-2, boss ? -16 : -20, 48, boss ? -2 : -3);
      g.stroke();
      g.restore();
    }
    // 眼睛
    drawEye(g, 172, 224, -1, style, blink);
    drawEye(g, 340, 224, 1, style, blink);
    // 鼻子
    g.strokeStyle = 'rgba(180,102,124,.7)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(252, 279); g.quadraticCurveTo(255, 288, 261, 282); g.stroke();
    // 嘴巴
    if (!boss) {
      g.strokeStyle = line; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(231, 324); g.quadraticCurveTo(256, 349, 281, 324); g.stroke();
      g.strokeStyle = 'rgba(255,183,201,.8)'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(244, 343); g.quadraticCurveTo(256, 351, 268, 343); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(248, 331, 11, 3.6, 0.2, 0, TAU); g.fill();
    } else {
      g.strokeStyle = '#5e1655'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(226, 328); g.quadraticCurveTo(255, 348, 286, 315); g.stroke();
      g.fillStyle = '#fff7fb';
      g.beginPath(); g.moveTo(270, 327); g.lineTo(279, 332); g.lineTo(275, 342); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,111,184,.55)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(241, 344); g.quadraticCurveTo(255, 350, 267, 340); g.stroke();
    }
    if (boss) {
      // 额间星印
      g.fillStyle = 'rgba(255,97,187,.85)';
      starPath(g, 256, 132, 17, 5, 4, -Math.PI / 2); g.fill();
      g.fillStyle = 'rgba(255,236,248,.55)';
      g.beginPath(); g.arc(221, 312, 3, 0, TAU); g.fill();
      g.beginPath(); g.arc(293, 300, 2.5, 0, TAU); g.fill();
    } else {
      // 鼻梁高光与脸颊小星
      g.fillStyle = 'rgba(255,255,255,.42)';
      g.beginPath(); g.ellipse(251, 260, 3, 8, 0.1, 0, TAU); g.fill();
    }
    return c;
  }

  function drawHeroPortrait(faceCanvas) {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    // 背景
    var bg = g.createRadialGradient(256, 212, 30, 256, 256, 340);
    bg.addColorStop(0, '#8a62c9');
    bg.addColorStop(0.44, '#4c327f');
    bg.addColorStop(1, '#221541');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
    var halo = g.createRadialGradient(256, 214, 20, 256, 240, 230);
    halo.addColorStop(0, 'rgba(255,210,231,.7)');
    halo.addColorStop(0.55, 'rgba(255,160,206,.26)');
    halo.addColorStop(1, 'rgba(255,160,206,0)');
    g.fillStyle = halo; g.fillRect(0, 0, 512, 512);
    // 背景星屑
    var rng = SB.rng(2026);
    for (var i = 0; i < 26; i++) {
      var sx = rng() * 512, sy = rng() * 440, sr = 3 + rng() * 10;
      g.fillStyle = i % 3 === 0 ? 'rgba(255,237,185,.65)' : 'rgba(255,217,238,.45)';
      starPath(g, sx, sy, sr, sr * 0.22, 4, -Math.PI / 2); g.fill();
    }
    // 后发与双马尾
    g.lineJoin = 'round'; g.lineCap = 'round';
    function tail(side) {
      g.save();
      g.translate(256 + side * 145, 305);
      g.rotate(side * 0.18);
      var gr = g.createLinearGradient(0, -195, 0, 210);
      gr.addColorStop(0, '#f7d6e6');
      gr.addColorStop(0.55, '#f0bedb');
      gr.addColorStop(1, '#ff8ebe');
      g.fillStyle = gr;
      g.strokeStyle = '#4b2c5c'; g.lineWidth = 7;
      g.beginPath();
      g.moveTo(0, -190);
      g.bezierCurveTo(68, -196, 120, -96, 92, 44);
      g.bezierCurveTo(82, 112, 46, 182, 4, 210);
      g.bezierCurveTo(-28, 174, -54, 104, -42, 26);
      g.bezierCurveTo(-32, -62, -44, -136, 0, -190);
      g.closePath(); g.fill(); g.stroke();
      // 发丝高光
      g.strokeStyle = 'rgba(255,247,252,.4)'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(24, -140); g.bezierCurveTo(58, -70, 42, 40, 10, 140); g.stroke();
      g.strokeStyle = 'rgba(167,100,150,.25)'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(-16, -124); g.bezierCurveTo(-34, -30, -22, 80, 4, 178); g.stroke();
      g.restore();
    }
    tail(-1); tail(1);

    // 肩膀与制服底色
    var uniform = g.createLinearGradient(0, 380, 0, 512);
    uniform.addColorStop(0, '#fff8f4'); uniform.addColorStop(1, '#e9daf0');
    g.fillStyle = uniform;
    g.strokeStyle = '#4b2c5c'; g.lineWidth = 7;
    g.beginPath();
    g.moveTo(52, 512);
    g.bezierCurveTo(68, 448, 142, 416, 218, 402);
    g.lineTo(294, 402);
    g.bezierCurveTo(370, 416, 444, 448, 460, 512);
    g.closePath(); g.fill(); g.stroke();

    // 脖子
    g.fillStyle = '#f3c9b9';
    g.beginPath(); g.moveTo(226, 382); g.lineTo(224, 436); g.quadraticCurveTo(256, 455, 288, 436); g.lineTo(286, 382); g.closePath(); g.fill();
    g.fillStyle = 'rgba(176,105,125,.25)';
    g.beginPath(); g.ellipse(256, 396, 36, 16, 0, 0, TAU); g.fill();

    // 脸
    var skin = g.createRadialGradient(232, 216, 30, 256, 280, 190);
    skin.addColorStop(0, '#ffeadc');
    skin.addColorStop(0.62, '#ffe0cf');
    skin.addColorStop(1, '#f8c8bd');
    g.fillStyle = skin; g.strokeStyle = '#5a3558'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(256, 274, 124, 150, 0, 0, TAU); g.fill(); g.stroke();

    // 五感贴图
    g.drawImage(faceCanvas, 96, 132, 320, 320);

    // 头发：发顶
    var hair = g.createLinearGradient(0, 70, 0, 360);
    hair.addColorStop(0, '#fff1f7');
    hair.addColorStop(0.32, '#f8d8e8');
    hair.addColorStop(0.7, '#f0bfdb');
    hair.addColorStop(1, '#e7a8ce');
    g.fillStyle = hair; g.strokeStyle = '#4b2c5c'; g.lineWidth = 8;
    g.beginPath();
    g.moveTo(118, 262);
    g.bezierCurveTo(104, 132, 170, 46, 256, 46);
    g.bezierCurveTo(344, 46, 412, 132, 394, 262);
    g.bezierCurveTo(368, 206, 318, 182, 256, 182);
    g.bezierCurveTo(196, 182, 146, 206, 118, 262);
    g.closePath(); g.fill(); g.stroke();
    // 刘海
    var bangs = [
      { x: 146, w: 46, y: 190, tip: 242, rot: -0.2 },
      { x: 202, w: 54, y: 176, tip: 232, rot: -0.08 },
      { x: 262, w: 58, y: 170, tip: 226, rot: 0.03 },
      { x: 320, w: 52, y: 178, tip: 236, rot: 0.16 },
      { x: 370, w: 42, y: 194, tip: 242, rot: 0.27 }
    ];
    for (var b = 0; b < bangs.length; b++) {
      var q = bangs[b];
      g.save(); g.translate(q.x, 0); g.rotate(q.rot);
      var bg2 = g.createLinearGradient(0, q.y - 54, 0, q.tip);
      bg2.addColorStop(0, '#fff2f8'); bg2.addColorStop(0.6, '#f6d3e5'); bg2.addColorStop(1, '#efb8d8');
      g.fillStyle = bg2; g.strokeStyle = '#4b2c5c'; g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-q.w * 0.56, q.y - 44);
      g.bezierCurveTo(-q.w * 0.7, q.y + 10, -q.w * 0.28, q.tip - 10, 0, q.tip);
      g.bezierCurveTo(q.w * 0.32, q.tip - 8, q.w * 0.7, q.y + 10, q.w * 0.56, q.y - 44);
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    // 鬓发
    for (var sd = -1; sd <= 1; sd += 2) {
      g.save(); g.translate(256 + sd * 128, 252); g.rotate(sd * 0.08);
      var lock = g.createLinearGradient(0, -80, 0, 156);
      lock.addColorStop(0, '#f8d7e8'); lock.addColorStop(0.65, '#eab4d6'); lock.addColorStop(1, '#ff94c2');
      g.fillStyle = lock; g.strokeStyle = '#4b2c5c'; g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-15, -92);
      g.bezierCurveTo(28, -50, 24, 66, 6, 156);
      g.bezierCurveTo(-22, 100, -38, -8, -15, -92);
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    // 发顶高光
    g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(152, 146); g.quadraticCurveTo(228, 78, 316, 96); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(168, 166); g.quadraticCurveTo(238, 108, 304, 120); g.stroke();
    // 发带蝴蝶结
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      g.save(); g.translate(256 + s2 * 156, 202); g.rotate(s2 * 0.3);
      g.fillStyle = '#ff6e9c'; g.strokeStyle = '#4b2c5c'; g.lineWidth = 5;
      g.beginPath(); g.ellipse(-20, 0, 24, 15, 0.25, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(20, 0, 24, 15, -0.25, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#ffd8e7';
      g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.stroke();
      g.restore();
    }
    // 星形发卡
    g.save(); g.translate(166, 160); g.rotate(-0.25);
    g.fillStyle = '#ffe19a'; g.strokeStyle = '#4b2c5c'; g.lineWidth = 5;
    if (g.shadowBlur !== undefined) { g.shadowColor = 'rgba(255,222,157,.8)'; g.shadowBlur = 12; }
    starPath(g, 0, 0, 24, 10, 5, -Math.PI / 2); g.fill(); g.stroke();
    g.restore();
    // 水手领与蝴蝶结
    g.fillStyle = '#2d2e6c'; g.strokeStyle = '#201c42'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(190, 416); g.lineTo(258, 452); g.lineTo(226, 512); g.lineTo(132, 512); g.lineTo(146, 450); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(322, 416); g.lineTo(254, 452); g.lineTo(286, 512); g.lineTo(380, 512); g.lineTo(366, 450); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#fff0f5'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(156, 462); g.lineTo(242, 474); g.stroke();
    g.beginPath(); g.moveTo(356, 462); g.lineTo(270, 474); g.stroke();
    g.fillStyle = '#fff7f0'; g.strokeStyle = '#4b2c5c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(256, 446); g.lineTo(222, 482); g.lineTo(254, 474); g.closePath(); g.fill(); g.stroke();
    // 大蝴蝶结
    g.save(); g.translate(256, 450);
    g.fillStyle = '#ff6c99'; g.strokeStyle = '#4b2c5c'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(-34, 0, 36, 22, 0.3, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(34, 0, 36, 22, -0.3, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#ff8bb0';
    g.beginPath(); g.moveTo(-12, 12); g.lineTo(-38, 62); g.lineTo(-10, 52); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(12, 12); g.lineTo(38, 62); g.lineTo(10, 52); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffd9e9'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); g.stroke();
    // 星形胸针
    g.fillStyle = '#ffe19a'; g.strokeStyle = '#4b2c5c'; g.lineWidth = 4;
    starPath(g, 0, 0, 16, 6.8, 5, -Math.PI / 2); g.fill(); g.stroke();
    g.restore();
    return c;
  }

  /* ---------------- 场景贴图 ---------------- */
  function makePlazaTexture() {
    var c = makeCanvas(1024, 1024), g = c.getContext('2d');
    var R = 500;
    g.clearRect(0, 0, 1024, 1024);
    g.save(); g.translate(512, 512);
    // 底盘
    var base = g.createRadialGradient(-90, -130, 40, 0, 0, R);
    base.addColorStop(0, '#fbf1fa');
    base.addColorStop(0.42, '#ecdcf1');
    base.addColorStop(0.78, '#d5c1e3');
    base.addColorStop(1, '#bda4d4');
    g.fillStyle = base; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    // 扇形色块
    for (var i = 0; i < 16; i++) {
      g.save(); g.rotate(i * TAU / 16);
      g.globalAlpha = i % 2 === 0 ? 0.1 : 0.035;
      g.fillStyle = i % 2 === 0 ? '#6d4f9e' : '#ffffff';
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - 14, 0, TAU / 16); g.closePath(); g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
    // 外圈
    g.lineWidth = 22; g.strokeStyle = '#8c70b5'; g.beginPath(); g.arc(0, 0, R - 16, 0, TAU); g.stroke();
    g.lineWidth = 6; g.strokeStyle = '#fff3dd'; g.beginPath(); g.arc(0, 0, R - 36, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,212,150,.85)'; g.beginPath(); g.arc(0, 0, R - 48, 0, TAU); g.stroke();
    g.lineWidth = 14; g.strokeStyle = 'rgba(113,88,157,.8)'; g.beginPath(); g.arc(0, 0, 352, 0, TAU); g.stroke();
    g.lineWidth = 4; g.strokeStyle = '#fff4e0'; g.beginPath(); g.arc(0, 0, 338, 0, TAU); g.stroke();
    // 罗盘星
    g.save(); g.globalAlpha = 0.92;
    g.strokeStyle = '#9d7bc5'; g.lineWidth = 8;
    for (var q = 0; q < 2; q++) {
      g.save(); g.rotate(Math.PI / 4);
      // 正方形
      g.beginPath();
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI / 2 + Math.PI / 4;
        var px = Math.cos(a) * 235, py = Math.sin(a) * 235;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.stroke();
      // 尖角
      g.strokeStyle = 'rgba(255,245,224,.95)'; g.lineWidth = 4;
      g.beginPath();
      for (var k2 = 0; k2 < 4; k2++) {
        var a2 = k2 * Math.PI / 2 + Math.PI / 4;
        g.moveTo(Math.cos(a2) * 60, Math.sin(a2) * 60);
        g.lineTo(Math.cos(a2) * 228, Math.sin(a2) * 228);
      }
      g.stroke();
      g.strokeStyle = '#9d7bc5'; g.lineWidth = 8;
      g.restore();
    }
    g.restore();
    // 中心星阵
    g.save();
    g.fillStyle = 'rgba(88,61,129,.12)'; g.beginPath(); g.arc(0, 0, 148, 0, TAU); g.fill();
    g.strokeStyle = '#8f6fbd'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 152, 0, TAU); g.stroke();
    g.strokeStyle = '#fff0da'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 136, 0, TAU); g.stroke();
    g.fillStyle = '#9a75c9'; starPath(g, 0, 0, 118, 44, 8, -Math.PI / 2); g.fill();
    g.fillStyle = '#ffe5b7'; starPath(g, 0, 0, 72, 26, 8, -Math.PI / 2 + Math.PI / 8); g.fill();
    g.fillStyle = '#fff7eb'; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,218,163,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.stroke();
    g.restore();
    // 十二星标与放射纹
    for (var j = 0; j < 12; j++) {
      g.save(); g.rotate(j * TAU / 12 + Math.PI / 12);
      g.fillStyle = j % 2 === 0 ? 'rgba(125,94,173,.72)' : 'rgba(255,212,147,.85)';
      starPath(g, 0, -410, j % 2 === 0 ? 22 : 15, j % 2 === 0 ? 8 : 5, 4, 0); g.fill();
      g.strokeStyle = 'rgba(112,83,158,.32)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, -340); g.lineTo(0, -298); g.stroke();
      g.restore();
    }
    // 细环与星屑
    g.strokeStyle = 'rgba(92,62,132,.3)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 262, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3;
    for (var n = 0; n < 36; n++) {
      var ang = n * TAU / 36;
      g.beginPath();
      g.moveTo(Math.cos(ang) * 442, Math.sin(ang) * 442);
      g.lineTo(Math.cos(ang) * 462, Math.sin(ang) * 462);
      g.stroke();
    }
    // 高光
    g.fillStyle = 'rgba(255,255,255,.09)';
    g.beginPath(); g.ellipse(-180, -210, 260, 150, -0.7, 0, TAU); g.fill();
    g.restore();
    return makeTexture(c);
  }

  function makeMagicCircle(kind) {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    var hero = kind !== 'boss';
    var c1 = hero ? '#fff6e4' : '#ffc6f1';
    var c2 = hero ? '#bff3ff' : '#e070ff';
    var c3 = hero ? '#ffd489' : '#ff8fbf';
    g.clearRect(0, 0, 512, 512);
    g.save(); g.translate(256, 256);
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.shadowColor = c2; g.shadowBlur = 16;
    // 外环
    g.strokeStyle = c1; g.globalAlpha = 0.88; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 234, 0, TAU); g.stroke();
    g.strokeStyle = c2; g.lineWidth = 2; g.globalAlpha = 0.75; g.beginPath(); g.arc(0, 0, 220, 0, TAU); g.stroke();
    g.setLineDash([10, 12]); g.lineWidth = 4; g.strokeStyle = c3; g.beginPath(); g.arc(0, 0, 198, 0, TAU); g.stroke();
    g.setLineDash([]);
    // 大星
    g.strokeStyle = c1; g.lineWidth = 3.2; g.globalAlpha = 0.9;
    for (var k = 0; k < 2; k++) {
      g.save(); g.rotate(k * Math.PI / 4);
      g.beginPath();
      for (var i = 0; i < 4; i++) {
        var a = i * Math.PI / 2;
        var x = Math.cos(a) * 182, y = Math.sin(a) * 182;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.stroke();
      g.restore();
    }
    // 内环
    g.strokeStyle = c2; g.lineWidth = 3; g.globalAlpha = 0.85; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke();
    g.strokeStyle = c1; g.lineWidth = 2; g.globalAlpha = 0.65; g.beginPath(); g.arc(0, 0, 72, 0, TAU); g.stroke();
    // 星标
    g.fillStyle = c3; g.globalAlpha = 0.9;
    for (var s = 0; s < 8; s++) {
      g.save(); g.rotate(s * TAU / 8 + Math.PI / 8);
      starPath(g, 0, -184, 11, 4.2, 4, 0); g.fill();
      g.restore();
    }
    // 符文小圈
    g.globalAlpha = 0.65; g.strokeStyle = c2; g.lineWidth = 2.2;
    for (var r = 0; r < 12; r++) {
      g.save(); g.rotate(r * TAU / 12);
      g.beginPath(); g.arc(0, -154, 12, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(0, -140); g.lineTo(0, -130); g.stroke();
      g.restore();
    }
    // 中心
    g.globalAlpha = 1;
    g.fillStyle = c1; starPath(g, 0, 0, 41, 15, 8, -Math.PI / 2); g.fill();
    g.fillStyle = c2; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill();
    g.restore();
    return makeTexture(c);
  }

  function makeSlashTexture(kind) {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    var hero = kind !== 'boss';
    var cols = hero ? ['rgba(255,255,255,1)', 'rgba(174,241,255,1)', 'rgba(255,172,214,1)'] : ['rgba(255,236,252,1)', 'rgba(224,114,255,1)', 'rgba(255,92,166,1)'];
    g.clearRect(0, 0, 512, 512);
    g.save();
    g.lineCap = 'round';
    var gr = g.createLinearGradient(60, 380, 460, 140);
    gr.addColorStop(0, cols[0]);
    gr.addColorStop(0.4, cols[1]);
    gr.addColorStop(1, cols[2]);
    g.strokeStyle = gr;
    g.shadowColor = cols[1]; g.shadowBlur = 34;
    g.globalAlpha = 0.85;
    g.lineWidth = 62;
    g.beginPath(); g.arc(256, 300, 205, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
    g.shadowBlur = 14; g.globalAlpha = 0.95;
    g.lineWidth = 22; g.strokeStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.arc(256, 300, 205, Math.PI * 1.11, Math.PI * 1.89); g.stroke();
    g.globalAlpha = 0.5; g.lineWidth = 6; g.strokeStyle = cols[1];
    g.beginPath(); g.arc(256, 300, 160, Math.PI * 1.19, Math.PI * 1.8); g.stroke();
    g.beginPath(); g.arc(256, 300, 244, Math.PI * 1.15, Math.PI * 1.83); g.stroke();
    // 星屑
    g.globalAlpha = 0.85; g.fillStyle = cols[0]; g.shadowBlur = 8;
    var sparks = [[92, 286, 16], [420, 292, 18], [134, 214, 9], [386, 190, 11], [256, 78, 8], [190, 112, 6], [322, 118, 7]];
    for (var i = 0; i < sparks.length; i++) {
      g.save(); g.translate(sparks[i][0], sparks[i][1]); g.rotate(i * 0.7);
      starPath(g, 0, 0, sparks[i][2], sparks[i][2] * 0.28, 4, 0); g.fill(); g.restore();
    }
    g.restore();
    return makeTexture(c);
  }

  /* ---------- 建筑与节庆贴图 ---------- */
  function drawWindow(g, x, y, w, h, opts) {
    opts = opts || {};
    g.save();
    g.shadowColor = 'rgba(255,196,104,.65)'; g.shadowBlur = 20;
    var gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    gr.addColorStop(0, '#fff7d0'); gr.addColorStop(0.46, '#ffe39a'); gr.addColorStop(1, '#ffbe6a');
    g.fillStyle = gr;
    roundRect(g, x - w / 2, y - h / 2, w, h, opts.round || 5); g.fill();
    g.restore();
    // 窗框
    g.lineJoin = 'round';
    g.strokeStyle = '#3f2f59'; g.lineWidth = opts.frame || 7;
    roundRect(g, x - w / 2, y - h / 2, w, h, opts.round || 5); g.stroke();
    g.strokeStyle = 'rgba(255,234,194,.8)'; g.lineWidth = 2;
    roundRect(g, x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 3); g.stroke();
    // 窗棂
    g.strokeStyle = 'rgba(62,45,87,.8)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y - h / 2 + 3); g.lineTo(x, y + h / 2 - 3); g.stroke();
    g.beginPath(); g.moveTo(x - w / 2 + 3, y - h * 0.1); g.lineTo(x + w / 2 - 3, y - h * 0.1); g.stroke();
    // 云影/反光
    g.fillStyle = 'rgba(255,255,255,.34)';
    g.beginPath(); g.moveTo(x - w / 2 + 6, y - h / 2 + 8); g.lineTo(x + w * 0.18, y - h / 2 + 8); g.lineTo(x - w / 2 + 6, y + h * 0.12); g.closePath(); g.fill();
    // 花箱
    if (opts.flower) {
      g.fillStyle = '#5c3f64';
      roundRect(g, x - w / 2 - 4, y + h / 2 + 4, w + 8, 14, 4); g.fill();
      var rng = SB.rng(x * 31 + (opts.seed || 7));
      for (var i = 0; i < 7; i++) {
        var fx = x - w / 2 + 4 + i * (w - 8) / 6 + (rng() - 0.5) * 5;
        var fy = y + h / 2 + 2 + (rng() - 0.5) * 6;
        g.fillStyle = i % 3 === 1 ? '#ffd9e7' : (i % 3 === 2 ? '#ff93bc' : '#fff0b2');
        g.beginPath(); g.arc(fx, fy, 4 + rng() * 3, 0, TAU); g.fill();
        g.fillStyle = '#699c76';
        g.beginPath(); g.ellipse(fx + 5, fy + 4, 6, 2.4, 0.4, 0, TAU); g.fill();
      }
    }
  }

  function makeSchoolFrontTexture() {
    var c = makeCanvas(1024, 512), g = c.getContext('2d');
    // 墙面
    var wall = g.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, '#fff8ee');
    wall.addColorStop(0.5, '#f9e9df');
    wall.addColorStop(1, '#ecd8d4');
    g.fillStyle = wall; g.fillRect(0, 0, 1024, 512);
    // 墙面肌理
    var rng = SB.rng(4411);
    for (var t = 0; t < 80; t++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(165,120,140,.06)';
      g.fillRect(rng() * 1024, rng() * 512, 18 + rng() * 60, 2 + rng() * 5);
    }
    // 屋檐阴影
    var eave = g.createLinearGradient(0, 0, 0, 64);
    eave.addColorStop(0, 'rgba(50,31,76,.58)'); eave.addColorStop(1, 'rgba(50,31,76,0)');
    g.fillStyle = eave; g.fillRect(0, 0, 1024, 64);
    // 基座
    g.fillStyle = '#c9b7d6'; g.fillRect(0, 474, 1024, 38);
    g.strokeStyle = 'rgba(93,69,118,.35)'; g.lineWidth = 2;
    for (var x = 20; x < 1024; x += 72) { g.beginPath(); g.moveTo(x, 474); g.lineTo(x, 512); g.stroke(); }
    g.beginPath(); g.moveTo(0, 492); g.lineTo(1024, 492); g.stroke();
    // 木构梁柱
    g.fillStyle = '#533a61';
    function beam(x, y, w, h) { g.fillRect(x, y, w, h); }
    beam(0, 170, 1024, 12);
    beam(0, 312, 1024, 12);
    beam(56, 24, 14, 450);
    beam(398, 24, 14, 450);
    beam(612, 24, 14, 450);
    beam(954, 24, 14, 450);
    g.fillStyle = 'rgba(255,221,190,.25)';
    beam(0, 170, 1024, 3); beam(0, 312, 1024, 3);
    // 窗户
    var cols = [116, 238, 360, 664, 786, 908];
    for (var i = 0; i < cols.length; i++) {
      drawWindow(g, cols[i], 92, 84, 84, { flower: false, seed: i + 2 });
      drawWindow(g, cols[i], 242, 84, 90, { flower: true, seed: i + 12 });
    }
    // 一层大窗
    drawWindow(g, 172, 404, 145, 112, { round: 10, frame: 8 });
    drawWindow(g, 852, 404, 145, 112, { round: 10, frame: 8 });
    // 校名牌
    var signW = 202, signH = 52, signX = 512 - signW / 2, signY = 260;
    g.save();
    g.shadowColor = 'rgba(20,10,40,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    g.fillStyle = '#2d2458'; roundRect(g, signX, signY, signW, signH, 7); g.fill();
    g.restore();
    g.strokeStyle = '#f0cf8d'; g.lineWidth = 4; roundRect(g, signX + 4, signY + 4, signW - 8, signH - 8, 4); g.stroke();
    g.fillStyle = '#ffe7ae';
    g.font = 'bold 42px "KaiTi","STKaiti","SimSun",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('星铃学园', 512, signY + signH / 2 + 2);
    g.fillStyle = '#ffe6b0';
    starPath(g, signX - 20, signY + signH / 2, 14, 5, 4, -Math.PI / 2); g.fill();
    starPath(g, signX + signW + 20, signY + signH / 2, 14, 5, 4, -Math.PI / 2); g.fill();
    // 门廊与大门
    g.save();
    g.shadowColor = 'rgba(255,183,95,.55)'; g.shadowBlur = 24;
    g.fillStyle = '#f3e3dc';
    g.beginPath();
    g.moveTo(416, 512); g.lineTo(416, 380);
    g.bezierCurveTo(416, 330, 466, 316, 512, 316);
    g.bezierCurveTo(558, 316, 608, 330, 608, 380);
    g.lineTo(608, 512); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = '#4a335f'; g.lineWidth = 10;
    g.beginPath();
    g.moveTo(424, 512); g.lineTo(424, 382);
    g.bezierCurveTo(424, 338, 468, 326, 512, 326);
    g.bezierCurveTo(556, 326, 600, 338, 600, 382);
    g.lineTo(600, 512); g.stroke();
    // 门内暖光
    var door = g.createLinearGradient(0, 336, 0, 512);
    door.addColorStop(0, '#5a3763'); door.addColorStop(0.4, '#ffd17d'); door.addColorStop(1, '#ffb45e');
    g.fillStyle = door;
    g.beginPath();
    g.moveTo(438, 512); g.lineTo(438, 386);
    g.bezierCurveTo(438, 350, 472, 340, 512, 340);
    g.bezierCurveTo(552, 340, 586, 350, 586, 386);
    g.lineTo(586, 512); g.closePath(); g.fill();
    g.strokeStyle = '#4a335f'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(512, 342); g.lineTo(512, 512); g.stroke();
    g.strokeStyle = 'rgba(70,40,80,.6)'; g.lineWidth = 3;
    for (var dy = 392; dy < 512; dy += 36) {
      g.beginPath(); g.moveTo(438, dy); g.lineTo(512, dy); g.stroke();
      g.beginPath(); g.moveTo(512, dy); g.lineTo(586, dy); g.stroke();
    }
    g.fillStyle = '#ffe7a6';
    starPath(g, 512, 394, 20, 8, 6, -Math.PI / 2); g.fill();
    g.fillStyle = '#4a335f';
    g.beginPath(); g.arc(498, 448, 6, 0, TAU); g.fill();
    g.beginPath(); g.arc(526, 448, 6, 0, TAU); g.fill();
    // 门灯
    for (var s = -1; s <= 1; s += 2) {
      g.save(); g.shadowColor = 'rgba(255,188,96,.9)'; g.shadowBlur = 28;
      g.fillStyle = '#ffd887';
      roundRect(g, 512 + s * 140 - 13, 372, 26, 40, 7); g.fill();
      g.restore();
      g.strokeStyle = '#4a335f'; g.lineWidth = 4; roundRect(g, 512 + s * 140 - 13, 372, 26, 40, 7); g.stroke();
    }
    // 窗前花簇点缀
    var rng2 = SB.rng(52);
    for (var f = 0; f < 40; f++) {
      var fx = 60 + rng2() * 900, fy = 148 + rng2() * 24;
      if ((fx > 390 && fx < 620)) continue;
      g.fillStyle = f % 2 === 0 ? 'rgba(255,203,226,.85)' : 'rgba(255,235,179,.75)';
      g.beginPath(); g.arc(fx, fy, 2.4 + rng2() * 2.4, 0, TAU); g.fill();
    }
    // 光影层次
    var side = g.createLinearGradient(0, 0, 1024, 0);
    side.addColorStop(0, 'rgba(60,38,88,.2)'); side.addColorStop(0.16, 'rgba(60,38,88,0)');
    side.addColorStop(0.84, 'rgba(60,38,88,0)'); side.addColorStop(1, 'rgba(60,38,88,.2)');
    g.fillStyle = side; g.fillRect(0, 0, 1024, 512);
    return makeTexture(c);
  }

  function makeSchoolWingTexture() {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    var wall = g.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, '#fff7ed'); wall.addColorStop(0.55, '#f7e6dd'); wall.addColorStop(1, '#ead5d1');
    g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
    var eave = g.createLinearGradient(0, 0, 0, 58);
    eave.addColorStop(0, 'rgba(50,31,76,.55)'); eave.addColorStop(1, 'rgba(50,31,76,0)');
    g.fillStyle = eave; g.fillRect(0, 0, 512, 58);
    g.fillStyle = '#cdbcd8'; g.fillRect(0, 464, 512, 48);
    g.strokeStyle = 'rgba(93,69,118,.32)'; g.lineWidth = 2;
    for (var x = 24; x < 512; x += 60) { g.beginPath(); g.moveTo(x, 464); g.lineTo(x, 512); g.stroke(); }
    g.fillStyle = '#533a61';
    g.fillRect(0, 186, 512, 11); g.fillRect(0, 372, 512, 11);
    g.fillRect(30, 20, 13, 460); g.fillRect(469, 20, 13, 460);
    drawWindow(g, 256, 105, 120, 118, { round: 12, frame: 8, flower: false, seed: 33 });
    drawWindow(g, 256, 280, 120, 118, { round: 12, frame: 8, flower: true, seed: 47 });
    // 小星纹章
    g.fillStyle = '#e6c996';
    starPath(g, 256, 420, 26, 10, 6, -Math.PI / 2); g.fill();
    g.strokeStyle = 'rgba(84,59,104,.55)'; g.lineWidth = 5; g.beginPath(); g.arc(256, 420, 36, 0, TAU); g.stroke();
    // 光影
    var side = g.createLinearGradient(0, 0, 512, 0);
    side.addColorStop(0, 'rgba(60,38,88,.2)'); side.addColorStop(0.2, 'rgba(60,38,88,0)');
    side.addColorStop(0.8, 'rgba(60,38,88,0)'); side.addColorStop(1, 'rgba(60,38,88,.2)');
    g.fillStyle = side; g.fillRect(0, 0, 512, 512);
    return makeTexture(c);
  }

  function makeClockTexture() {
    var c = makeCanvas(512, 512), g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    g.save(); g.translate(256, 256);
    // 外圈
    var ring = g.createRadialGradient(-40, -50, 20, 0, 0, 248);
    ring.addColorStop(0, '#fffdf5'); ring.addColorStop(0.74, '#ffeccf'); ring.addColorStop(1, '#e6c897');
    g.fillStyle = ring; g.beginPath(); g.arc(0, 0, 244, 0, TAU); g.fill();
    g.lineWidth = 18; g.strokeStyle = '#352a60'; g.beginPath(); g.arc(0, 0, 238, 0, TAU); g.stroke();
    g.lineWidth = 7; g.strokeStyle = '#ffda97'; g.beginPath(); g.arc(0, 0, 222, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(86,59,117,.35)'; g.beginPath(); g.arc(0, 0, 206, 0, TAU); g.stroke();
    // 刻度
    for (var i = 0; i < 60; i++) {
      g.save();
      var a = i * TAU / 60;
      g.strokeStyle = i % 5 === 0 ? '#4d3872' : 'rgba(77,56,114,.55)';
      g.lineWidth = i % 5 === 0 ? 6 : 2.4;
      g.beginPath(); g.moveTo(0, -206); g.lineTo(0, i % 5 === 0 ? -180 : -192); g.stroke();
      if (i % 5 === 0 && i % 15 !== 0) {
        g.rotate(a); g.fillStyle = '#4d3872';
        g.beginPath(); g.arc(0, -164, 7, 0, TAU); g.fill();
      }
      g.restore();
    }
    // 数字
    g.fillStyle = '#4b3671';
    g.font = 'bold 48px Georgia, "Times New Roman", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var nums = [[0, -148, 'XII'], [90, 0, 'III'], [180, 148, 'VI'], [270, 0, 'IX']];
    g.fillText('XII', 0, -142); g.fillText('III', 150, 4); g.fillText('VI', 0, 146); g.fillText('IX', -150, 4);
    // 星形中心与指针（5:42）
    g.fillStyle = '#6d4f9e';
    starPath(g, 0, 0, 154, 10, 12, -Math.PI / 2); g.fill();
    g.fillStyle = 'rgba(255,244,220,.9)';
    starPath(g, 0, 0, 54, 22, 8, -Math.PI / 2); g.fill();
    // 分针
    function hand(angle, length, width, color) {
      g.save(); g.rotate(angle);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(-width, 12); g.lineTo(-width * 0.6, -length); g.lineTo(0, -length - 22); g.lineTo(width * 0.6, -length); g.lineTo(width, 12); g.closePath(); g.fill();
      g.restore();
    }
    hand((5 + 42 / 60) * TAU / 12, 128, 14, '#2e2552');
    hand(42 / 60 * TAU, 180, 9, '#2e2552');
    g.fillStyle = '#ffd995'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
    g.strokeStyle = '#2e2552'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke();
    g.restore();
    return makeTexture(c);
  }

  function makePlaqueTexture() {
    var c = makeCanvas(256, 384), g = c.getContext('2d');
    g.fillStyle = '#2c214f'; roundRect(g, 4, 4, 248, 376, 14); g.fill();
    g.strokeStyle = '#f1cd8a'; g.lineWidth = 8; roundRect(g, 14, 14, 228, 356, 10); g.stroke();
    g.strokeStyle = 'rgba(255,227,164,.45)'; g.lineWidth = 2; roundRect(g, 28, 28, 200, 328, 6); g.stroke();
    g.fillStyle = '#ffe5aa';
    g.font = 'bold 112px "KaiTi","STKaiti","SimSun",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('星', 128, 123);
    g.fillText('铃', 128, 256);
    starPath(g, 128, 46, 17, 6, 4, -Math.PI / 2); g.fill();
    starPath(g, 128, 336, 17, 6, 4, -Math.PI / 2); g.fill();
    return makeTexture(c);
  }

  function makeBannerTexture() {
    var c = makeCanvas(256, 512), g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#3a2465'); bg.addColorStop(0.5, '#5e2f74'); bg.addColorStop(1, '#9c3f78');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 512);
    // 布面纹理
    for (var i = 0; i < 16; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.035)' : 'rgba(20,8,40,.05)';
      g.fillRect(0, i * 32, 256, 16);
    }
    g.strokeStyle = '#f6d391'; g.lineWidth = 8; g.strokeRect(13, 13, 230, 486);
    g.strokeStyle = 'rgba(255,238,203,.38)'; g.lineWidth = 2; g.strokeRect(28, 28, 200, 456);
    g.fillStyle = '#ffe6ad'; g.font = 'bold 84px "KaiTi","STKaiti","SimSun",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('星', 128, 122); g.fillText('铃', 128, 236); g.fillText('祭', 128, 350);
    g.fillStyle = '#ffd0de';
    starPath(g, 128, 440, 26, 10, 5, -Math.PI / 2); g.fill();
    g.fillStyle = '#f6d391';
    g.beginPath(); g.arc(128, 70, 10, 0, TAU); g.fill();
    return makeTexture(c);
  }

  function makeAwningTexture() {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    for (var i = 0; i < 10; i++) {
      g.fillStyle = i % 2 === 0 ? '#ff8ca8' : '#fff1df';
      g.fillRect(i * 25.6, 0, 25.6, 256);
    }
    g.fillStyle = 'rgba(70,38,95,.28)'; g.fillRect(0, 0, 256, 18);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 22, 256, 5);
    g.fillStyle = '#ffd28f';
    for (var s = 0; s < 5; s++) { starPath(g, 26 + s * 51, 220, 8, 3.4, 4, 0); g.fill(); }
    return makeTexture(c);
  }

  function makeLanternFaceTexture() {
    var c = makeCanvas(256, 512), g = c.getContext('2d');
    g.clearRect(0, 0, 256, 512);
    // 纸面底色
    var paper = g.createLinearGradient(0, 0, 0, 512);
    paper.addColorStop(0, 'rgba(92,48,116,.92)'); paper.addColorStop(0.5, 'rgba(54,29,86,.96)'); paper.addColorStop(1, 'rgba(79,34,95,.94)');
    g.fillStyle = paper; g.fillRect(0, 0, 256, 512);
    // 纸骨
    g.strokeStyle = 'rgba(34,18,56,.58)'; g.lineWidth = 5;
    for (var i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 86); g.lineTo(256, i * 86); g.stroke(); }
    for (var j = 1; j < 4; j++) { g.beginPath(); g.moveTo(j * 64, 0); g.lineTo(j * 64, 512); g.stroke(); }
    // 鬼火眼睛
    g.save();
    g.shadowColor = '#ff64c8'; g.shadowBlur = 30;
    g.fillStyle = '#ff86d8';
    for (var s = -1; s <= 1; s += 2) {
      g.beginPath();
      g.moveTo(128 + s * 24, 206);
      g.quadraticCurveTo(128 + s * 78, 158, 128 + s * 92, 212);
      g.quadraticCurveTo(128 + s * 62, 240, 128 + s * 24, 206);
      g.fill();
    }
    // 裂口笑
    g.beginPath();
    g.moveTo(66, 292);
    for (var k = 0; k < 7; k++) {
      var xx = 66 + k * 19;
      g.lineTo(xx + 9, k % 2 === 0 ? 332 : 304);
      g.lineTo(xx + 19, k % 2 === 0 ? 304 : 332);
    }
    g.lineTo(190, 292); g.closePath(); g.fill();
    g.restore();
    // 高光
    g.fillStyle = 'rgba(255,213,161,.22)';
    g.beginPath(); g.ellipse(80, 110, 44, 66, -0.4, 0, TAU); g.fill();
    return makeTexture(c);
  }

  /* ---------------- 贴图初始化 ---------------- */
  SB.tex = {};
  SB.faceCanvases = {};
  SB.portraitCanvas = null;
  SB.portraitURL = '';

  SB.initTextures = function (renderer) {
    if (SB.tex.ready) return;
    SB.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    SB.tex.ready = true;

    SB.tex.glow = makeGlowTexture();
    SB.tex.spark = makeSparkTexture();
    SB.tex.petal = makePetalTexture();
    SB.tex.beam = makeBeamTexture();
    SB.tex.shadow = makeShadowTexture();
    SB.tex.moon = makeMoonTexture();
    SB.tex.clouds = [makeCloudTexture(1), makeCloudTexture(2), makeCloudTexture(3)];

    var faceOpen = drawFace('hero', false);
    var faceBlink = drawFace('hero', true);
    var faceBoss = drawFace('boss', false);
    SB.faceCanvases.open = faceOpen;
    SB.faceCanvases.blink = faceBlink;
    SB.faceCanvases.boss = faceBoss;
    SB.tex.faceOpen = makeTexture(faceOpen);
    SB.tex.faceBlink = makeTexture(faceBlink);
    SB.tex.faceBoss = makeTexture(faceBoss);

    SB.portraitCanvas = drawHeroPortrait(faceOpen);
    SB.portraitURL = SB.portraitCanvas.toDataURL('image/png');

    SB.tex.plaza = makePlazaTexture();
    SB.tex.magicPlayer = makeMagicCircle('hero');
    SB.tex.magicBoss = makeMagicCircle('boss');
    SB.tex.slashPlayer = makeSlashTexture('hero');
    SB.tex.slashBoss = makeSlashTexture('boss');
    SB.tex.schoolFront = makeSchoolFrontTexture();
    SB.tex.schoolWing = makeSchoolWingTexture();
    SB.tex.clock = makeClockTexture();
    SB.tex.plaque = makePlaqueTexture();
    SB.tex.banner = makeBannerTexture();
    SB.tex.awning = makeAwningTexture();
    SB.tex.lanternFace = makeLanternFaceTexture();
  };

  /* ---------------- 材质工具 ---------------- */
  var gradData = new Uint8Array([62, 108, 162, 228]);
  SB.gradientMap = new THREE.DataTexture(gradData, 4, 1, THREE.LuminanceFormat);
  SB.gradientMap.minFilter = THREE.NearestFilter;
  SB.gradientMap.magFilter = THREE.NearestFilter;
  SB.gradientMap.generateMipmaps = false;
  SB.gradientMap.needsUpdate = true;

  SB.toon = function (color, extra) {
    var p = { color: color, gradientMap: SB.gradientMap };
    if (extra) { for (var k in extra) p[k] = extra[k]; }
    // r128 的 MeshToonMaterial 没有 flatShading 属性，避免控制台警告
    delete p.flatShading;
    return new THREE.MeshToonMaterial(p);
  };
  SB.basic = function (color, extra) {
    var p = { color: color };
    if (extra) { for (var k in extra) p[k] = extra[k]; }
    return new THREE.MeshBasicMaterial(p);
  };
  SB.outlineMat = new THREE.MeshBasicMaterial({ color: 0x2a1b3e, side: THREE.BackSide });
  SB.addOutline = function (mesh, k) {
    var o = new THREE.Mesh(mesh.geometry, SB.outlineMat);
    o.scale.setScalar(k || 1.04);
    o.castShadow = false; o.receiveShadow = false;
    o.renderOrder = -1;
    mesh.add(o);
    return mesh;
  };
  SB.mk = function (geo, mat, opt) {
    opt = opt || {};
    var m = new THREE.Mesh(geo, mat);
    if (opt.pos) m.position.set(opt.pos[0], opt.pos[1], opt.pos[2]);
    if (opt.rot) m.rotation.set(opt.rot[0], opt.rot[1], opt.rot[2]);
    if (opt.scale) m.scale.set(opt.scale[0], opt.scale[1], opt.scale[2]);
    m.castShadow = opt.cast === undefined ? true : opt.cast;
    m.receiveShadow = !!opt.receive;
    if (opt.outline) SB.addOutline(m, opt.outline);
    if (opt.order !== undefined) m.renderOrder = opt.order;
    return m;
  };
  SB.add = function (parent, mesh) { parent.add(mesh); return mesh; };
  SB.sprite = function (tex, color, sx, sy, opacity, additive) {
    var mat = new THREE.SpriteMaterial({
      map: tex, color: color === undefined ? 0xffffff : color,
      transparent: true, opacity: opacity === undefined ? 1 : opacity,
      depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(sx, sy === undefined ? sx : sy, 1);
    return sp;
  };
  SB.starShape = function (outer, inner, points, depth, bevel) {
    var shape = new THREE.Shape();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var a = -Math.PI / 2 + i * Math.PI / points;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: bevel ? 2 : 0, steps: 1
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  };

  // 角色与场景共享的一些材质
  SB.mats = {};

  /* =========================================================
     环境构建
     ========================================================= */
  function buildSky(env) {
    var scene = env.scene;
    var skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: {
        cTop: { value: new THREE.Color(0x151a4d) },
        cMid: { value: new THREE.Color(0x4b3a9f) },
        cHorizon: { value: new THREE.Color(0xf59eaa) },
        cBottom: { value: new THREE.Color(0x241747) },
        cSun: { value: new THREE.Color(0xff9d7f) },
        sunDir: { value: new THREE.Vector3(-0.44, 0.06, -0.9).normalize() },
        uTime: { value: 0 }
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main(){',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cHorizon; uniform vec3 cBottom; uniform vec3 cSun; uniform vec3 sunDir; uniform float uTime;',
        'varying vec3 vDir;',
        'void main(){',
        '  vec3 d = normalize(vDir);',
        '  float h = d.y;',
        '  vec3 col = mix(cBottom, cHorizon, smoothstep(-0.52, -0.02, h));',
        '  col = mix(col, cMid, smoothstep(-0.02, 0.30, h));',
        '  col = mix(col, cTop, smoothstep(0.24, 0.84, h));',
        '  float sd = max(dot(d, normalize(sunDir)), 0.0);',
        '  col += cSun * (pow(sd, 16.0) * 0.20 + pow(sd, 110.0) * 0.30);',
        '  float streak = sin(d.x * 9.0 + d.z * 5.0 + uTime * 0.014) * 0.5 + 0.5;',
        '  float band = smoothstep(0.0, 0.18, h) * (1.0 - smoothstep(0.25, 0.55, h));',
        '  col += vec3(0.12, 0.055, 0.11) * smoothstep(0.55, 0.96, streak) * band;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    var sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 28), skyMat);
    sky.renderOrder = -100;
    sky.frustumCulled = false;
    env.group.add(sky);
    env.skyMat = skyMat;

    // 星空
    var rng = SB.rng(9917);
    function stars(n, size, minV) {
      var pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      var palette = [[1, 0.94, 0.84], [1, 0.82, 0.92], [0.8, 0.9, 1], [1, 1, 1]];
      for (var i = 0; i < n; i++) {
        var az = rng() * TAU;
        var el = Math.asin(minV + rng() * (0.96 - minV));
        var r = 350;
        pos[i * 3] = Math.cos(az) * Math.cos(el) * r;
        pos[i * 3 + 1] = Math.sin(el) * r;
        pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * r;
        var c = palette[Math.floor(rng() * palette.length)];
        var v = 0.55 + rng() * 0.45;
        col[i * 3] = c[0] * v; col[i * 3 + 1] = c[1] * v; col[i * 3 + 2] = c[2] * v;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var mat = new THREE.PointsMaterial({
        size: size, vertexColors: true, transparent: true, opacity: 0.88,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: false, fog: false
      });
      var pts = new THREE.Points(geo, mat);
      pts.renderOrder = -90; pts.frustumCulled = false;
      env.group.add(pts);
    }
    stars(220, 1.9, 0.1);
    stars(36, 3.4, 0.22);

    // 月亮
    var moon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: SB.tex.moon, color: 0xffffff, transparent: true, opacity: 0.96,
      depthWrite: false, fog: false
    }));
    moon.position.set(92, 88, -250);
    moon.scale.set(88, 88, 1);
    moon.renderOrder = -85;
    env.group.add(moon);
    env.moon = moon;

    // 云层
    for (var i = 0; i < 11; i++) {
      var ang = (i / 11) * TAU + (rng() - 0.5) * 0.5;
      var rad = 82 + rng() * 82;
      var mat = new THREE.SpriteMaterial({
        map: SB.tex.clouds[i % 3], color: i % 3 === 0 ? 0xffe1ee : (i % 3 === 1 ? 0xffe9de : 0xd7d2ff),
        transparent: true, opacity: 0.28 + rng() * 0.28, depthWrite: false,
        blending: THREE.NormalBlending, fog: true
      });
      var cl = new THREE.Sprite(mat);
      cl.position.set(Math.cos(ang) * rad, -12 + rng() * 48, Math.sin(ang) * rad);
      var sw = 44 + rng() * 46;
      cl.scale.set(sw, sw * (0.34 + rng() * 0.16), 1);
      cl.renderOrder = -70;
      env.group.add(cl);
      env.clouds.push({ sprite: cl, angle: ang, radius: rad, y: cl.position.y, speed: 0.006 + rng() * 0.008, phase: rng() * TAU, baseOpacity: mat.opacity });
    }
  }

  function buildLights(env) {
    var group = env.group;
    var hemi = new THREE.HemisphereLight(0xa8c2ff, 0x4d3a6c, 0.34);
    group.add(hemi);

    var sun = new THREE.DirectionalLight(0xffe0c2, 0.72);
    sun.position.set(-26, 34, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -32;
    sun.shadow.camera.right = 32;
    sun.shadow.camera.top = 36;
    sun.shadow.camera.bottom = -32;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0007;
    if ('normalBias' in sun.shadow) sun.shadow.normalBias = 0.025;
    group.add(sun);
    group.add(sun.target);
    sun.target.position.set(0, 0, -2);
    env.sun = sun;
    env.hemi = hemi;

    var fill = new THREE.DirectionalLight(0x8ba8ff, 0.1);
    fill.position.set(22, 16, -18);
    group.add(fill);

    var rim = new THREE.DirectionalLight(0xff8cc4, 0.08);
    rim.position.set(-6, 10, -30);
    group.add(rim);

    var ambientLight = new THREE.AmbientLight(0x6f66a0, 0.06);
    group.add(ambientLight);
    env.ambient = ambientLight;

    // 暖色点光：鸟居与学园入口
    var l1 = new THREE.PointLight(0xffb170, 0.36, 14, 1.5);
    l1.position.set(0, 3.1, -10.7);
    group.add(l1);
    var l2 = new THREE.PointLight(0xffc07c, 0.3, 13, 1.5);
    l2.position.set(0, 3.4, -17.1);
    group.add(l2);
    env.pointLights = [l1, l2];
  }

  function buildIsland(env) {
    var group = env.group;
    var topMat = SB.toon(0x70c6a3);
    var top = SB.mk(new THREE.CylinderGeometry(25.7, 26.0, 0.7, 80, 1, false), topMat, { pos: [0, -0.35, 0], cast: false, receive: true });
    group.add(top);

    // 岛缘草地暗环
    var rimGeo = new THREE.RingGeometry(24.0, 25.2, 80);
    rimGeo.rotateX(-Math.PI / 2);
    var rim = SB.mk(rimGeo, SB.toon(0x62b592), { pos: [0, 0.012, 0], cast: false, receive: true });
    group.add(rim);

    // 岛体岩层
    var strata = [
      { r0: 26.0, r1: 25.3, h: 0.8, y: -1.08, col: 0xa582a2, seg: 64 },
      { r0: 25.3, r1: 22.7, h: 2.3, y: -2.62, col: 0x7f6899, seg: 48, flat: true },
      { r0: 22.7, r1: 17.2, h: 3.0, y: -5.27, col: 0x68538b, seg: 40, flat: true },
      { r0: 17.2, r1: 10.0, h: 3.6, y: -8.57, col: 0x554278, seg: 32, flat: true },
      { r0: 10.0, r1: 1.4, h: 5.2, y: -12.97, col: 0x45345f, seg: 24, flat: true }
    ];
    for (var i = 0; i < strata.length; i++) {
      var st = strata[i];
      var mat = SB.toon(st.col, st.flat ? { flatShading: true } : null);
      group.add(SB.mk(new THREE.CylinderGeometry(st.r0, st.r1, st.h, st.seg), mat, { pos: [0, st.y, 0], cast: false, receive: i < 2 }));
    }

    // 草地色块
    var rng = SB.rng(8123);
    var patchMats = [SB.toon(0x7ad0a9), SB.toon(0x67bd97), SB.toon(0x84d6ad), SB.toon(0x5bb18c)];
    for (var p = 0; p < 18; p++) {
      var ang = rng() * TAU;
      var rr = 10.4 + rng() * 12.8;
      var px = Math.cos(ang) * rr, pz = Math.sin(ang) * rr;
      if (pz < -16 && Math.abs(px) < 11) continue;
      var rad = 1.2 + rng() * 2.6;
      var geo = new THREE.CircleGeometry(rad, 24);
      geo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(geo, patchMats[p % patchMats.length]);
      m.position.set(px, 0.012 + p * 0.0001, pz);
      m.scale.set(1 + rng() * 0.7, 1, 0.6 + rng() * 0.5);
      m.rotation.y = rng() * TAU;
      m.receiveShadow = true;
      group.add(m);
    }

    // 浮空小岩块（岛下）
    env.floaters = [];
    var rockMats = [SB.toon(0x6f5788, { flatShading: true }), SB.toon(0x594473, { flatShading: true }), SB.toon(0x846b9c, { flatShading: true })];
    for (var k = 0; k < 16; k++) {
      var a = rng() * TAU;
      var r = 26.5 + rng() * 11;
      var sc = 0.45 + rng() * 1.35;
      var rk = SB.mk(new THREE.DodecahedronGeometry(sc, 0), rockMats[k % 3], {
        pos: [Math.cos(a) * r, -2.5 - rng() * 10, Math.sin(a) * r],
        rot: [rng() * TAU, rng() * TAU, rng() * TAU],
        scale: [1, 0.7 + rng() * 0.5, 1], cast: false
      });
      group.add(rk);
      env.floaters.push({ group: rk, baseY: rk.position.y, phase: rng() * TAU, speed: 0.4 + rng() * 0.4, amp: 0.25 + rng() * 0.35 });
    }
    // 几块带草顶的小浮岛
    for (var q = 0; q < 4; q++) {
      var ia = rng() * TAU, ir = 27 + rng() * 7, is = 0.7 + rng() * 0.9;
      var ig = new THREE.Group();
      var itop = SB.mk(new THREE.CylinderGeometry(2.2 * is, 1.8 * is, 0.45 * is, 16), SB.toon(0x78cfa8), { cast: false });
      var ibot = SB.mk(new THREE.ConeGeometry(2.0 * is, 3.2 * is, 12), rockMats[q % 3], { pos: [0, -1.8 * is, 0], rot: [Math.PI, 0, 0], cast: false });
      var itr = SB.mk(new THREE.SphereGeometry(0.8 * is, 10, 8), SB.toon(0xffb3d3), { pos: [0.3 * is, 0.9 * is, 0], scale: [1.3, 0.9, 1.1], cast: false });
      ig.add(itop, ibot, itr);
      ig.position.set(Math.cos(ia) * ir, -4 - rng() * 7, Math.sin(ia) * ir);
      env.group.add(ig);
      env.floaters.push({ group: ig, baseY: ig.position.y, phase: rng() * TAU, speed: 0.35 + rng() * 0.35, amp: 0.4 + rng() * 0.4 });
      env.sway.push({ obj: itr, baseX: itr.rotation.x, baseZ: itr.rotation.z, phase: rng() * TAU, speed: 0.8, amp: 0.04 });
    }
  }

  function buildPlaza(env) {
    var geo = new THREE.CircleGeometry(9.4, 96);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshLambertMaterial({ map: SB.tex.plaza, color: 0xffffff });
    var plaza = SB.mk(geo, mat, { pos: [0, 0.034, 0], cast: false, receive: true });
    env.group.add(plaza);

    var curb = SB.mk(new THREE.TorusGeometry(9.43, 0.085, 8, 128), SB.toon(0xf5e8f5), { pos: [0, 0.062, 0], rot: [Math.PI / 2, 0, 0], cast: false, receive: true });
    env.group.add(curb);
    var curb2 = SB.mk(new THREE.TorusGeometry(9.02, 0.032, 6, 128), SB.toon(0xffd89b), { pos: [0, 0.067, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    env.group.add(curb2);

    // 广场边缘的小型星纹石钉
    for (var i = 0; i < 16; i++) {
      var a = i * TAU / 16;
      var m = SB.mk(new THREE.CylinderGeometry(0.12, 0.16, 0.16, 6), SB.toon(i % 2 === 0 ? 0xffd898 : 0xb9a3e1), {
        pos: [Math.cos(a) * 9.25, 0.09, Math.sin(a) * 9.25], rot: [0, a, 0], cast: false, receive: false
      });
      env.group.add(m);
    }
  }

  function addPath(env, points, width, seed) {
    var rng = SB.rng(seed);
    var slabGeo = new THREE.CylinderGeometry(0.5, 0.57, 0.08, 7);
    var mats = [SB.toon(0xf3e7f2), SB.toon(0xe8d5ea), SB.toon(0xf8ece1), SB.toon(0xdfcbe5)];
    var cols = Math.max(1, Math.round(width / 0.95));
    for (var s = 0; s < points.length - 1; s++) {
      var a = points[s], b = points[s + 1];
      var dx = b.x - a.x, dz = b.z - a.z;
      var len = Math.sqrt(dx * dx + dz * dz);
      if (len < 0.01) continue;
      var ux = dx / len, uz = dz / len;
      var px = -uz, pz = ux;
      var steps = Math.ceil(len / 0.82);
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var cx = a.x + dx * t, cz = a.z + dz * t;
        for (var c = 0; c < cols; c++) {
          var off = (c - (cols - 1) / 2) * 0.88 + (rng() - 0.5) * 0.16;
          var slab = new THREE.Mesh(slabGeo, mats[Math.floor(rng() * mats.length)]);
          slab.position.set(cx + px * off + (rng() - 0.5) * 0.12, 0.038 + rng() * 0.006, cz + pz * off + (rng() - 0.5) * 0.12);
          slab.rotation.y = rng() * TAU;
          slab.scale.set(0.62 + rng() * 0.25, 1, 0.58 + rng() * 0.25);
          slab.receiveShadow = true;
          env.group.add(slab);
        }
      }
    }
  }

  function buildPaths(env) {
    addPath(env, [{ x: 1.1, z: 21.4 }, { x: 1.5, z: 19.0 }, { x: 1.9, z: 16.4 }, { x: 1.7, z: 14.0 }, { x: 1.4, z: 11.8 }, { x: 1.1, z: 9.75 }], 3.0, 1001);
    addPath(env, [{ x: 0, z: -9.4 }, { x: 0, z: -11.0 }, { x: 0, z: -12.8 }, { x: 0, z: -14.6 }, { x: 0, z: -16.4 }, { x: 0, z: -17.85 }], 3.9, 1002);
    addPath(env, [{ x: -9.05, z: 3.2 }, { x: -9.8, z: 3.7 }, { x: -10.35, z: 4.25 }], 1.7, 1003);
    addPath(env, [{ x: 9.0, z: 5.2 }, { x: 10.2, z: 5.7 }, { x: 11.5, z: 6.3 }, { x: 12.8, z: 7.0 }], 1.7, 1004);
    addPath(env, [{ x: -6.6, z: -6.7 }, { x: -8.4, z: -9.2 }, { x: -10.6, z: -11.0 }], 1.6, 1005);
  }

  function buildPond(env) {
    var pond = LOC.pond;
    var group = new THREE.Group();
    group.position.set(pond.x, 0, pond.z);
    env.group.add(group);

    // 浅色岸边
    var rimGeo = new THREE.CircleGeometry(1, 64); rimGeo.rotateX(-Math.PI / 2);
    var sand = SB.mk(rimGeo, SB.toon(0xdcc9e8), { pos: [0, 0.02, 0], scale: [pond.rx + 0.55, 1, pond.rz + 0.55], cast: false, receive: true });
    group.add(sand);

    // 水面
    var waterGeo = new THREE.CircleGeometry(1, 80);
    var waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(0x2a3f9a) },
        uShallow: { value: new THREE.Color(0x62d4e2) },
        uGlow: { value: new THREE.Color(0xffbedf) },
        uSky: { value: new THREE.Color(0xffd3c4) }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uGlow; uniform vec3 uSky;',
        'varying vec2 vUv;',
        'void main(){',
        '  vec2 p = vUv * 2.0 - 1.0;',
        '  float r = length(p);',
        '  float w1 = sin(p.x * 8.0 + uTime * 0.85) * sin(p.y * 6.5 - uTime * 0.65);',
        '  float w2 = sin((p.x + p.y) * 12.0 + uTime * 1.3) * 0.5 + 0.5;',
        '  vec3 col = mix(uDeep, uShallow, smoothstep(0.10, 0.88, r * 0.72 + w1 * 0.17 + 0.18));',
        '  col = mix(col, uSky, smoothstep(0.42, 0.85, p.y * -0.5 + 0.35 + w1 * 0.18) * 0.32);',
        '  col += uGlow * pow(w2, 5.0) * 0.30;',
        '  float caustic = smoothstep(0.84, 1.0, sin(p.x * 21.0 + uTime * 1.4) * sin(p.y * 17.0 - uTime * 1.05) * 0.5 + 0.5);',
        '  col += vec3(1.0, 0.93, 0.97) * caustic * 0.20;',
        '  col = mix(col, vec3(1.0, 0.88, 0.94), smoothstep(0.78, 0.97, r) * 0.32);',
        '  float alpha = 0.80 * (1.0 - smoothstep(0.93, 1.02, r));',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
    var water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.065;
    water.scale.set(pond.rx, pond.rz, 1); // 几何体未预先旋转，绕 X 旋转前先沿 XZ 缩放
    water.renderOrder = 2;
    group.add(water);
    env.waterMat = waterMat;

    // 池边山石
    var rng = SB.rng(5060);
    var stoneMats = [SB.toon(0xd9c9e9), SB.toon(0xc5b2de), SB.toon(0xeee0f3), SB.toon(0xa995ca)];
    for (var i = 0; i < 26; i++) {
      var a = i / 26 * TAU + (rng() - 0.5) * 0.1;
      if (Math.cos(a) > 0.94) continue; // 留出小路入口
      var sx = Math.cos(a) * (pond.rx + 0.36);
      var sz = Math.sin(a) * (pond.rz + 0.36);
      var sc = 0.28 + rng() * 0.38;
      var rock = SB.mk(new THREE.DodecahedronGeometry(sc, 0), stoneMats[i % stoneMats.length], {
        pos: [sx, 0.08 + sc * 0.35, sz], rot: [rng() * TAU, rng() * TAU, rng() * TAU],
        scale: [1.15, 0.7 + rng() * 0.25, 1], outline: 1.05
      });
      group.add(rock);
    }
    // 睡莲
    var padMat = SB.toon(0x57a98b, { side: THREE.DoubleSide });
    var pads = [[-1.9, 1.0, 0.55], [1.8, 0.5, 0.46], [0.4, -1.3, 0.5], [3.0, -0.1, 0.36], [-2.7, -0.2, 0.32]];
    for (var p = 0; p < pads.length; p++) {
      var pd = pads[p];
      var pad = SB.mk(new THREE.CircleGeometry(pd[2], 16, 0.2, TAU - 0.5), padMat, {
        pos: [pd[0], 0.082, pd[1]], rot: [-Math.PI / 2, rng() * TAU, 0], cast: false
      });
      // 修正旋转：直接把几何旋转到水平
      pad.rotation.set(-Math.PI / 2, 0, rng() * TAU);
      group.add(pad);
      if (p < 3) {
        var lotus = new THREE.Group();
        lotus.position.set(pd[0] + 0.05, 0.16, pd[1] - 0.04);
        for (var k = 0; k < 6; k++) {
          var petal = SB.mk(new THREE.SphereGeometry(0.095, 8, 6), SB.toon(k % 2 === 0 ? 0xffd9e8 : 0xffb2d1), {
            pos: [Math.cos(k * TAU / 6) * 0.12, 0.05, Math.sin(k * TAU / 6) * 0.12],
            rot: [0.6 * Math.sin(k * TAU / 6), k * TAU / 6, 0.6 * Math.cos(k * TAU / 6)],
            scale: [0.75, 1.35, 0.42], cast: false
          });
          lotus.add(petal);
        }
        lotus.add(SB.mk(new THREE.SphereGeometry(0.075, 8, 6), SB.toon(0xffe08a), { pos: [0, 0.08, 0], scale: [1, 0.7, 1], cast: false }));
        group.add(lotus);
      }
    }

    // 锦鲤
    env.fish = [];
    function makeKoi(color, phase, speed, rxScale, rzScale) {
      var g = new THREE.Group();
      var body = SB.mk(new THREE.SphereGeometry(0.3, 14, 10), SB.toon(color, { emissive: color, emissiveIntensity: 0.15 }), { scale: [1.5, 0.34, 0.52], cast: false, outline: 1.05 });
      var spot = SB.mk(new THREE.SphereGeometry(0.18, 10, 8), SB.toon(0xfff3e8), { pos: [0.12, 0.06, 0.08], scale: [1.35, 0.28, 0.45], cast: false });
      var spot2 = SB.mk(new THREE.SphereGeometry(0.123, 10, 8), SB.toon(0xff6d55), { pos: [-0.28, 0.06, -0.03], scale: [1.3, 0.3, 0.45], cast: false });
      var tail = SB.mk(new THREE.ConeGeometry(0.19, 0.34, 6), SB.toon(color, { emissive: color, emissiveIntensity: 0.15 }), { pos: [-0.5, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.35], cast: false });
      var eyeL = SB.mk(new THREE.SphereGeometry(0.035, 6, 5), SB.basic(0x241633), { pos: [0.37, 0.07, 0.12], cast: false });
      var eyeR = SB.mk(new THREE.SphereGeometry(0.035, 6, 5), SB.basic(0x241633), { pos: [0.37, 0.07, -0.12], cast: false });
      g.add(body, spot, spot2, tail, eyeL, eyeR);
      env.group.add(g);
      env.fish.push({ group: g, color: color, phase: phase, speed: speed, rx: pond.rx * rxScale, rz: pond.rz * rzScale, pond: pond });
    }
    makeKoi(0xff8a58, 0.4, 0.24, 0.70, 0.55);
    makeKoi(0xffc257, 2.5, -0.19, 0.55, 0.66);
    makeKoi(0xff6c6c, 4.5, 0.16, 0.80, 0.42);
  }

  /* ---------- 樱花树 ---------- */
  function makeCherryTree(env, spec, index) {
    var rng = SB.rng(7100 + index * 131);
    var group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    group.scale.setScalar(spec.s || 1);
    env.group.add(group);

    var trunkMat = SB.toon(0x6c4b63);
    var trunkDark = SB.toon(0x50374f);
    var lean = spec.lean || 0;
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.18, 0.8, 0.04),
      new THREE.Vector3(lean * 0.48, 1.6, 0.02),
      new THREE.Vector3(lean * 0.85, 2.45, 0)
    ]);
    var trunk = SB.mk(new THREE.TubeGeometry(curve, 9, 0.23, 7, false), trunkMat, { outline: 1.045, receive: true });
    group.add(trunk);

    // 根部隆起
    for (var r = 0; r < 3; r++) {
      var ra = r * TAU / 3 + rng() * 0.6;
      var root = SB.mk(new THREE.ConeGeometry(0.26, 0.52, 6), trunkDark, {
        pos: [Math.cos(ra) * 0.34, 0.12, Math.sin(ra) * 0.34],
        rot: [Math.sin(ra) * 0.65, 0, -Math.cos(ra) * 0.65], outline: 1.05
      });
      group.add(root);
    }

    // 枝干
    var startPoints = [curve.getPoint(0.56), curve.getPoint(0.7), curve.getPoint(0.64)];
    var ends = [
      [1.15, 3.5, 0.45], [-1.05, 3.75, -0.3], [0.25, 4.1, -0.7]
    ];
    for (var b = 0; b < startPoints.length; b++) {
      var c2 = new THREE.CatmullRomCurve3([
        startPoints[b],
        new THREE.Vector3((startPoints[b].x + ends[b][0]) * 0.5, startPoints[b].y + 0.5, (startPoints[b].z + ends[b][2]) * 0.5),
        new THREE.Vector3(ends[b][0], ends[b][1], ends[b][2])
      ]);
      var branch = SB.mk(new THREE.TubeGeometry(c2, 6, 0.11, 6, false), trunkMat, { outline: 1.06 });
      group.add(branch);
    }

    // 花冠
    var canopy = new THREE.Group();
    canopy.position.set(lean * 0.78, 2.65, 0);
    group.add(canopy);
    var mats = [
      SB.toon(0xffb5d5, { flatShading: true }),
      SB.toon(0xffc7e0, { flatShading: true }),
      SB.toon(0xff9ec7, { flatShading: true }),
      SB.toon(0xffd9ea, { flatShading: true })
    ];
    var blobs = [
      { x: 0, y: 1.05, z: 0, s: 1.5 },
      { x: -1.05, y: 0.7, z: 0.18, s: 1.15 },
      { x: 1.02, y: 0.75, z: -0.12, s: 1.18 },
      { x: 0.3, y: 1.68, z: -0.38, s: 1.02 },
      { x: -0.35, y: 1.72, z: 0.34, s: 0.95 },
      { x: 0.15, y: 0.86, z: 0.82, s: 0.94 },
      { x: -0.25, y: 0.78, z: -0.78, s: 0.92 },
      { x: 1.45, y: 1.18, z: 0.4, s: 0.72 },
      { x: -1.42, y: 1.25, z: -0.35, s: 0.7 }
    ];
    for (var i = 0; i < blobs.length; i++) {
      var bl = blobs[i];
      var geo = new THREE.IcosahedronGeometry(1, 1);
      var mesh = SB.mk(geo, mats[Math.floor(rng() * mats.length)], {
        pos: [bl.x + (rng() - 0.5) * 0.25, bl.y + (rng() - 0.5) * 0.2, bl.z + (rng() - 0.5) * 0.25],
        rot: [rng() * 2, rng() * TAU, rng() * 2],
        scale: [bl.s * (0.95 + rng() * 0.3), bl.s * (0.78 + rng() * 0.2), bl.s * (0.9 + rng() * 0.26)],
        outline: 1.036, receive: false
      });
      canopy.add(mesh);
    }
    // 垂落的小花团
    for (var m = 0; m < 8; m++) {
      var ma = rng() * TAU, mr = 1.2 + rng() * 0.7;
      var tuff = SB.mk(new THREE.IcosahedronGeometry(0.28 + rng() * 0.18, 0), mats[Math.floor(rng() * mats.length)], {
        pos: [Math.cos(ma) * mr, 0.35 + rng() * 0.35, Math.sin(ma) * mr], rot: [rng() * 2, rng() * 2, 0], outline: 1.04, cast: false
      });
      canopy.add(tuff);
    }

    env.sway.push({ obj: canopy, baseX: canopy.rotation.x, baseZ: canopy.rotation.z, phase: rng() * TAU, speed: 0.55 + rng() * 0.25, amp: 0.028 });
    if (SB.colliders) SB.colliders.circles.push({ x: spec.x, z: spec.z, r: 0.62 * (spec.s || 1) });
    return group;
  }

  function buildTrees(env) {
    for (var i = 0; i < LOC.trees.length; i++) {
      makeCherryTree(env, LOC.trees[i], i);
    }
  }

  /* ---------- 纸灯笼 ---------- */
  function makePaperLantern(env, scale, color) {
    var g = new THREE.Group();
    color = color || 0xffb568;
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), SB.basic(color));
    body.scale.set(1, 1.22, 1);
    g.add(body);
    // 纸灯笼腰线
    var bandMat = SB.toon(0x5e2e4c);
    [-0.14, 0.14].forEach(function (y) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.223, 0.022, 6, 16), bandMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
    });
    // 帽
    g.add(SB.mk(new THREE.CylinderGeometry(0.13, 0.16, 0.065, 12), SB.toon(0x3c2c56), { pos: [0, 0.31, 0], cast: false }));
    g.add(SB.mk(new THREE.CylinderGeometry(0.16, 0.13, 0.065, 12), SB.toon(0x3c2c56), { pos: [0, -0.31, 0], cast: false }));
    g.add(SB.mk(new THREE.CylinderGeometry(0.025, 0.09, 0.25, 8), SB.toon(0xffd58c), { pos: [0, -0.46, 0], cast: false }));
    var glow = SB.sprite(SB.tex.glow, 0xffbf78, 1.6, 1.6, 0.38, true);
    g.add(glow);
    g.scale.setScalar(scale || 1);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    if (env) env.flickers.push({ mat: glow.material, base: 0.38, speed: 1.6 + Math.random() * 2.2, phase: Math.random() * TAU });
    return g;
  }

  /* ---------- 鸟居 ---------- */
  function buildTorii(env) {
    var g = new THREE.Group();
    g.position.set(0, 0, -11.5);
    env.group.add(g);
    var coral = SB.toon(0xf25d75);
    var coralDark = SB.toon(0xd54a66);
    var plum = SB.toon(0x3d2b58);
    var gold = SB.toon(0xffd27f);
    var cream = SB.toon(0xf9ecdf);

    // 基座石与柱子
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.76, 0.86, 0.26, 12), SB.toon(0xd9c8e9), { pos: [s * 3.45, 0.13, 0], cast: false, receive: true }));
      g.add(SB.mk(new THREE.CylinderGeometry(0.34, 0.39, 4.5, 18), coral, { pos: [s * 3.45, 2.5, 0], outline: 1.035 }));
      g.add(SB.mk(new THREE.CylinderGeometry(0.41, 0.43, 0.45, 16), plum, { pos: [s * 3.45, 0.48, 0], cast: false }));
      g.add(SB.mk(new THREE.TorusGeometry(0.35, 0.045, 7, 20), gold, { pos: [s * 3.45, 1.1, 0], rot: [Math.PI / 2, 0, 0], cast: false }));
      // 柱顶承托
      g.add(SB.mk(new THREE.BoxGeometry(0.68, 0.26, 0.62), plum, { pos: [s * 3.45, 4.42, 0], outline: 1.04 }));
    });

    // 贯（下横梁）
    g.add(SB.mk(new THREE.BoxGeometry(8.15, 0.3, 0.36), coral, { pos: [0, 3.6, 0], outline: 1.03 }));
    // 岛木（上横梁）
    g.add(SB.mk(new THREE.BoxGeometry(10.4, 0.42, 0.58), coral, { pos: [0, 4.65, 0], outline: 1.025 }));
    // 笠木（最上层深色木与翘角）
    g.add(SB.mk(new THREE.BoxGeometry(10.82, 0.17, 0.68), plum, { pos: [0, 4.93, 0], outline: 1.025 }));
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.BoxGeometry(1.25, 0.33, 0.66), plum, {
        pos: [s * 5.55, 4.86, 0], rot: [0, 0, s * 0.17], outline: 1.04
      }));
      g.add(SB.mk(new THREE.SphereGeometry(0.11, 8, 6), gold, { pos: [s * 6.17, 4.98, 0], cast: false }));
    });
    // 额束
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.BoxGeometry(0.22, 0.52, 0.3), coralDark, { pos: [s * 1.7, 4.18, 0] }));
    });
    // 匾额
    g.add(SB.mk(new THREE.BoxGeometry(1.0, 1.36, 0.1), gold, { pos: [0, 3.98, 0.32], outline: 1.03 }));
    g.add(SB.mk(new THREE.BoxGeometry(0.9, 1.26, 0.12), plum, { pos: [0, 3.98, 0.36] }));
    var plaqueMat = new THREE.MeshBasicMaterial({ map: SB.tex.plaque, transparent: true });
    var plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.23), plaqueMat);
    plaque.position.set(0, 3.98, 0.43);
    g.add(plaque);
    var plaqueBack = plaque.clone();
    plaqueBack.position.z = 0.29; plaqueBack.rotation.y = Math.PI;
    g.add(plaqueBack);

    // 注连绳
    var ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.08, 3.24, 0.28),
      new THREE.Vector3(-2.0, 3.03, 0.38),
      new THREE.Vector3(-0.8, 2.91, 0.43),
      new THREE.Vector3(0.8, 2.91, 0.43),
      new THREE.Vector3(2.0, 3.03, 0.38),
      new THREE.Vector3(3.08, 3.24, 0.28)
    ]);
    var rope = SB.mk(new THREE.TubeGeometry(ropeCurve, 36, 0.07, 6, false), cream, { cast: false });
    g.add(rope);
    // 纸垂
    [-2.35, -1.0, 0.0, 1.0, 2.35].forEach(function (x, i) {
      var y0 = 2.80 - Math.abs(x) * 0.06;
      var shide = new THREE.Group();
      for (var k = 0; k < 3; k++) {
        var strip = SB.mk(new THREE.BoxGeometry(0.16, 0.2, 0.028), SB.basic(0xfff7ef), {
          pos: [(k % 2 === 0 ? 0.05 : -0.05), -k * 0.2, 0], rot: [0, 0, (k % 2 === 0 ? -0.25 : 0.25)], cast: false
        });
        shide.add(strip);
      }
      shide.position.set(x, y0, 0.47);
      g.add(shide);
    });
    // 绳下小铃
    [-1.55, 1.55].forEach(function (x) {
      g.add(SB.mk(new THREE.SphereGeometry(0.105, 10, 8), gold, { pos: [x, 2.72, 0.45], cast: false, outline: 1.06 }));
      g.add(SB.mk(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), coralDark, { pos: [x, 2.88, 0.45], cast: false }));
    });

    // 垂挂纸灯笼
    [-4.55, 4.55].forEach(function (x) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), plum, { pos: [x, 4.18, 0.12], cast: false }));
      var ln = makePaperLantern(env, 0.92, 0xffb666);
      ln.position.set(x, 3.55, 0.12);
      g.add(ln);
    });

    if (SB.colliders) {
      SB.colliders.circles.push({ x: -3.45, z: -11.5, r: 0.52 });
      SB.colliders.circles.push({ x: 3.45, z: -11.5, r: 0.52 });
    }
  }

  /* ---------- 星铃学园 ---------- */
  function buildSchool(env) {
    var g = new THREE.Group();
    env.group.add(g);
    var wall = SB.toon(0xfff0e4);
    var wallShade = SB.toon(0xecd9d8);
    var trim = SB.toon(0x4b355e);
    var roofMat = SB.toon(0x2b2453, { flatShading: true });
    var roofEdge = SB.toon(0x3d2f6c);
    var gold = SB.toon(0xffd47a);
    var stone = SB.toon(0xe5d6ec);

    // 主楼
    g.add(SB.mk(new THREE.BoxGeometry(15.4, 6.2, 4.4), wall, { pos: [0, 3.1, -20.6], receive: true }));
    var front = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 6.2), new THREE.MeshBasicMaterial({ map: SB.tex.schoolFront }));
    front.position.set(0, 3.1, -18.392);
    g.add(front);
    // 主楼角柱
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.BoxGeometry(0.18, 6.2, 0.18), trim, { pos: [s * 7.66, 3.1, -18.36], cast: false }));
    });
    // 主屋顶两坡
    var ang = Math.atan2(1.65, 2.75);
    g.add(SB.mk(new THREE.BoxGeometry(16.5, 0.24, 3.25), roofMat, { pos: [0, 7.875, -19.225], rot: [ang, 0, 0], cast: true }));
    g.add(SB.mk(new THREE.BoxGeometry(16.5, 0.24, 3.25), roofMat, { pos: [0, 7.875, -21.975], rot: [-ang, 0, 0], cast: true }));
    g.add(SB.mk(new THREE.BoxGeometry(16.8, 0.28, 0.42), roofEdge, { pos: [0, 8.74, -20.6], outline: 1.02 }));
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.SphereGeometry(0.22, 10, 8), gold, { pos: [s * 8.3, 8.98, -20.6], cast: false }));
      g.add(SB.mk(new THREE.ConeGeometry(0.18, 0.55, 6), roofEdge, { pos: [s * 8.58, 9.18, -20.6], rot: [0, 0, s * -0.35], cast: false }));
    });
    // 檐下横梁
    g.add(SB.mk(new THREE.BoxGeometry(16.2, 0.15, 0.22), trim, { pos: [0, 7.03, -17.84], cast: false }));
    [-1, 1].forEach(function (s) {
      g.add(SB.mk(new THREE.BoxGeometry(0.22, 0.58, 0.22), trim, { pos: [s * 6.8, 6.65, -17.92], cast: false }));
    });

    // 侧翼
    [-1, 1].forEach(function (s) {
      var cx = s * 9.5, cz = -20.4;
      g.add(SB.mk(new THREE.BoxGeometry(3.6, 4.9, 3.6), wallShade, { pos: [cx, 2.45, cz], receive: true }));
      var wing = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.9), new THREE.MeshBasicMaterial({ map: SB.tex.schoolWing }));
      wing.position.set(cx, 2.45, -18.594);
      g.add(wing);
      // 翼屋顶
      var a2 = Math.atan2(1.35, 2.35);
      g.add(SB.mk(new THREE.BoxGeometry(4.05, 0.2, 2.75), roofMat, { pos: [cx, 5.675, -19.225], rot: [a2, 0, 0] }));
      g.add(SB.mk(new THREE.BoxGeometry(4.05, 0.2, 2.75), roofMat, { pos: [cx, 5.675, -21.575], rot: [-a2, 0, 0] }));
      g.add(SB.mk(new THREE.BoxGeometry(4.15, 0.22, 0.3), roofEdge, { pos: [cx, 6.38, -20.4] }));
      // 山墙小星
      g.add(SB.mk(new THREE.SphereGeometry(0.13, 8, 6), gold, { pos: [cx, 6.52, -20.4], cast: false }));
    });

    // 钟楼
    var tower = new THREE.Group();
    tower.position.set(0, 0, -20.6);
    g.add(tower);
    tower.add(SB.mk(new THREE.BoxGeometry(2.9, 4.4, 2.9), wall, { pos: [0, 10.1, 0], receive: true }));
    // 塔身木构
    [8.06, 12.12].forEach(function (y) {
      tower.add(SB.mk(new THREE.BoxGeometry(3.12, 0.2, 3.12), trim, { pos: [0, y, 0], cast: false }));
    });
    [-1, 1].forEach(function (s) {
      tower.add(SB.mk(new THREE.BoxGeometry(0.16, 4.24, 0.16), trim, { pos: [s * 1.36, 10.1, 1.48], cast: false }));
      tower.add(SB.mk(new THREE.BoxGeometry(0.46, 0.7, 0.04), trim, { pos: [s * 0.66, 9.17, 1.445], cast: false }));
      tower.add(SB.mk(new THREE.BoxGeometry(0.32, 0.54, 0.05), SB.basic(0xffd587), { pos: [s * 0.66, 9.17, 1.465], cast: false }));
      tower.add(SB.mk(new THREE.BoxGeometry(0.03, 0.54, 0.06), trim, { pos: [s * 0.66, 9.17, 1.49], cast: false }));
      tower.add(SB.mk(new THREE.BoxGeometry(0.32, 0.03, 0.06), trim, { pos: [s * 0.66, 9.17, 1.49], cast: false }));
    });
    // 时钟
    var clock = new THREE.Mesh(new THREE.CircleGeometry(0.97, 48), new THREE.MeshBasicMaterial({ map: SB.tex.clock, transparent: true }));
    clock.position.set(0, 10.86, 1.475);
    tower.add(clock);
    tower.add(SB.mk(new THREE.TorusGeometry(1.03, 0.075, 8, 44), gold, { pos: [0, 10.86, 1.47], cast: false }));
    // 塔顶
    tower.add(SB.mk(new THREE.BoxGeometry(3.5, 0.2, 3.5), roofEdge, { pos: [0, 12.32, 0] }));
    var spire = SB.mk(new THREE.ConeGeometry(2.45, 2.4, 4), roofMat, { pos: [0, 13.6, 0], rot: [0, Math.PI / 4, 0], cast: true });
    tower.add(spire);
    tower.add(SB.mk(new THREE.SphereGeometry(0.2, 10, 8), gold, { pos: [0, 14.9, 0], cast: false }));
    tower.add(SB.mk(new THREE.ConeGeometry(0.09, 0.55, 8), gold, { pos: [0, 15.28, 0], cast: false }));

    // 入口台阶
    g.add(SB.mk(new THREE.BoxGeometry(5.3, 0.16, 1.12), stone, { pos: [0, 0.08, -17.86], cast: false, receive: true }));
    g.add(SB.mk(new THREE.BoxGeometry(6.1, 0.1, 0.5), stone, { pos: [0, 0.05, -17.16], cast: false, receive: true }));

    // 檐下灯笼
    [-6.4, -4.2, 4.2, 6.4].forEach(function (x) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.016, 0.016, 0.37, 6), trim, { pos: [x, 6.9, -17.76], cast: false }));
      var ln = makePaperLantern(env, 0.64, 0xffb76c);
      ln.position.set(x, 6.53, -17.76);
      g.add(ln);
    });

    if (SB.colliders) {
      SB.colliders.boxes.push({ x0: -11.45, x1: 11.45, z0: -23.05, z1: -18.35 });
      SB.colliders.boxes.push({ x0: -3.3, x1: 3.3, z0: -18.35, z1: -16.85 });
    }
    if (!SB.cameraBlockers) SB.cameraBlockers = [];
    SB.cameraBlockers.push({ x0: -11.6, x1: 11.6, y0: 0, y1: 16, z0: -23.2, z1: -17.0 });
  }

  /* ---------- 石灯笼 ---------- */
  function makeStoneLantern(env, spec, index) {
    var g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);
    g.scale.setScalar(spec.s || 1);
    env.group.add(g);
    var stone = SB.toon(0xd6c5e7);
    var stoneDark = SB.toon(0x8f7ca9);
    var dark = SB.toon(0x43325a);
    g.add(SB.mk(new THREE.CylinderGeometry(0.36, 0.46, 0.22, 8), stoneDark, { pos: [0, 0.11, 0], cast: false, receive: true, outline: 1.035 }));
    g.add(SB.mk(new THREE.CylinderGeometry(0.15, 0.2, 0.82, 8), stone, { pos: [0, 0.63, 0], outline: 1.04 }));
    g.add(SB.mk(new THREE.BoxGeometry(0.46, 0.12, 0.46), stoneDark, { pos: [0, 1.1, 0], outline: 1.03 }));
    g.add(SB.mk(new THREE.BoxGeometry(0.36, 0.38, 0.36), dark, { pos: [0, 1.35, 0], outline: 1.035 }));
    var winMat = SB.basic(0xffd48b);
    var wf = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.24), winMat); wf.position.set(0, 1.36, 0.186); g.add(wf);
    var wb = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.24), winMat); wb.position.set(0, 1.36, -0.186); wb.rotation.y = Math.PI; g.add(wb);
    var wl = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.24), winMat); wl.position.set(-0.186, 1.36, 0); wl.rotation.y = -Math.PI / 2; g.add(wl);
    var wr = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.24), winMat); wr.position.set(0.186, 1.36, 0); wr.rotation.y = Math.PI / 2; g.add(wr);
    // 窗棂
    g.add(SB.mk(new THREE.BoxGeometry(0.025, 0.27, 0.02), dark, { pos: [0, 1.36, 0.195], cast: false }));
    g.add(SB.mk(new THREE.BoxGeometry(0.02, 0.27, 0.025), dark, { pos: [0.195, 1.36, 0], cast: false }));
    g.add(SB.mk(new THREE.ConeGeometry(0.53, 0.33, 4), dark, { pos: [0, 1.7, 0], rot: [0, Math.PI / 4, 0], outline: 1.04 }));
    g.add(SB.mk(new THREE.SphereGeometry(0.075, 8, 6), SB.toon(0xffd68b), { pos: [0, 1.92, 0], cast: false }));
    var glow = SB.sprite(SB.tex.glow, 0xffc47b, 1.25, 1.25, 0.3, true);
    glow.position.set(0, 1.36, 0);
    g.add(glow);
    env.flickers.push({ mat: glow.material, base: 0.3, speed: 1.8 + index * 0.27, phase: index * 1.7 });
    if (SB.colliders) SB.colliders.circles.push({ x: spec.x, z: spec.z, r: 0.31 * (spec.s || 1) });
    return g;
  }

  function buildStoneLanterns(env) {
    for (var i = 0; i < LOC.lanterns.length; i++) makeStoneLantern(env, LOC.lanterns[i], i);
  }

  /* ---------- 祭典团子摊 ---------- */
  function buildStall(env) {
    var g = new THREE.Group();
    g.position.set(LOC.stall.x, 0, LOC.stall.z);
    env.group.add(g);
    var wood = SB.toon(0xb17b5f);
    var woodDark = SB.toon(0x6e4b56);
    var cream = SB.toon(0xfff1e2);
    var clothMat = SB.toon(0xf07198);
    // 柜台
    g.add(SB.mk(new THREE.BoxGeometry(2.8, 0.98, 0.86), wood, { pos: [0, 0.56, 0], receive: true, outline: 1.025 }));
    g.add(SB.mk(new THREE.BoxGeometry(3.02, 0.1, 0.98), cream, { pos: [0, 1.1, 0], receive: true, outline: 1.02 }));
    g.add(SB.mk(new THREE.BoxGeometry(2.62, 0.52, 0.055), clothMat, { pos: [0, 0.72, 0.455], cast: false }));
    g.add(SB.mk(new THREE.BoxGeometry(2.62, 0.06, 0.062), cream, { pos: [0, 0.62, 0.458], cast: false }));
    // 摊位布上的星纹
    var star = new THREE.Mesh(SB.starShape(0.15, 0.06, 5, 0.025), SB.toon(0xffe4a6, { emissive: 0x8b6a37, emissiveIntensity: 0.2 }));
    star.position.set(0, 0.8, 0.5); g.add(star);
    // 四根立柱
    [[-1.38, 0.4], [1.38, 0.4], [-1.38, -0.4], [1.38, -0.4]].forEach(function (p) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.055, 0.065, 2.38, 8), woodDark, { pos: [p[0], 1.25, p[1]], outline: 1.05 }));
    });
    // 条纹布篷
    var awn = new THREE.MeshToonMaterial({ map: SB.tex.awning, gradientMap: SB.gradientMap, side: THREE.DoubleSide });
    g.add(SB.mk(new THREE.BoxGeometry(3.25, 0.07, 1.95), awn, { pos: [0, 2.47, 0], rot: [0.2, 0, 0], cast: true }));
    // 垂边
    var valance = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.28), new THREE.MeshToonMaterial({ map: SB.tex.awning, gradientMap: SB.gradientMap, side: THREE.DoubleSide }));
    valance.position.set(0, 2.28, 0.9); g.add(valance);
    // 吊挂灯笼
    [-1.06, 1.06].forEach(function (x) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 5), woodDark, { pos: [x, 2.17, 0.65], cast: false }));
      var ln = makePaperLantern(env, 0.54, 0xffb96e);
      ln.position.set(x, 1.82, 0.65);
      g.add(ln);
    });
    // 托盘与三色团子
    g.add(SB.mk(new THREE.BoxGeometry(0.98, 0.055, 0.46), SB.toon(0x5a3d58), { pos: [0, 1.18, -0.05], cast: false }));
    var dangoCols = [0xffa9c4, 0xfff0d4, 0xa9d9ad];
    var stickMat = SB.toon(0xe5c892);
    for (var z = 0; z < 3; z++) {
      var skew = SB.mk(new THREE.CylinderGeometry(0.011, 0.011, 0.92, 5), stickMat, { pos: [0, 1.205, -0.21 + z * 0.16], rot: [0, 0, Math.PI / 2], cast: false });
      g.add(skew);
      for (var k = 0; k < 3; k++) {
        g.add(SB.mk(new THREE.SphereGeometry(0.076, 10, 8), SB.toon(dangoCols[k]), {
          pos: [-0.26 + k * 0.26, 1.26, -0.21 + z * 0.16], scale: [1, 1, 1], outline: 1.045, cast: false
        }));
      }
    }
    // 小茶壶与杯子
    var pot = new THREE.Group();
    pot.position.set(0.82, 1.2, -0.06);
    pot.add(SB.mk(new THREE.SphereGeometry(0.14, 12, 10), SB.toon(0x6e8fc4), { pos: [0, 0.14, 0], scale: [1, 0.85, 1], outline: 1.04, cast: false }));
    pot.add(SB.mk(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 8), SB.toon(0x6e8fc4), { pos: [0.16, 0.2, 0], rot: [0, 0, -0.75], cast: false }));
    pot.add(SB.mk(new THREE.TorusGeometry(0.085, 0.022, 5, 12, Math.PI * 1.15), SB.toon(0x6e8fc4), { pos: [-0.14, 0.14, 0], rot: [0, 0, 0.7], cast: false }));
    pot.add(SB.mk(new THREE.SphereGeometry(0.04, 8, 6), SB.toon(0xffe2a0), { pos: [0, 0.29, 0], cast: false }));
    g.add(pot);
    for (var c = -1; c <= 1; c += 2) {
      g.add(SB.mk(new THREE.CylinderGeometry(0.06, 0.045, 0.085, 10), cream, { pos: [0.52 + c * 0.16, 1.2, 0.22], cast: false, outline: 1.05 }));
    }
    if (SB.colliders) SB.colliders.boxes.push({ x0: LOC.stall.x - 1.65, x1: LOC.stall.x + 1.65, z0: LOC.stall.z - 0.85, z1: LOC.stall.z + 0.85 });
  }

  /* ---------- 星铃祭旗帜 ---------- */
  function buildBanners(env) {
    var clothMat = new THREE.MeshToonMaterial({ map: SB.tex.banner, gradientMap: SB.gradientMap, side: THREE.DoubleSide });
    var wood = SB.toon(0x5e3f5f);
    var gold = SB.toon(0xffd27c);
    LOC.banners.forEach(function (b, i) {
      var g = new THREE.Group();
      g.position.set(b.x, 0, b.z);
      env.group.add(g);
      g.add(SB.mk(new THREE.CylinderGeometry(0.075, 0.1, 5.1, 8), wood, { pos: [0, 2.55, 0], outline: 1.035 }));
      g.add(SB.mk(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 8), SB.toon(0xcbb9dc), { pos: [0, 0.08, 0], cast: false, receive: true }));
      g.add(SB.mk(new THREE.SphereGeometry(0.1, 10, 8), gold, { pos: [0, 5.16, 0], cast: false }));
      g.add(SB.mk(new THREE.BoxGeometry(1.24, 0.075, 0.075), wood, { pos: [-b.side * 0.48, 4.83, 0], cast: false }));
      var geo = new THREE.PlaneGeometry(0.98, 2.28, 4, 8);
      geo.translate(0, -1.14, 0);
      var flag = new THREE.Mesh(geo, clothMat);
      flag.position.set(-b.side * 0.56, 4.78, 0.025);
      flag.castShadow = true;
      g.add(flag);
      env.flags.push({ mesh: flag, side: b.side, baseRotY: b.side * 0.04, speed: 1.25 + i * 0.2, phase: i * 1.9 });
      if (SB.colliders) SB.colliders.circles.push({ x: b.x, z: b.z, r: 0.24 });
    });
  }

  /* ---------- 草丛、花与灌木 ---------- */
  function buildFlora(env) {
    var rng = SB.rng(3301);
    var dummy = new THREE.Object3D();

    function freeSpot(x, z, r) {
      var p = { x: x, z: z };
      if (collide(p, r, { ignoreBoundary: true })) return false;
      if (x * x + z * z > 24.4 * 24.4) return false;
      return true;
    }
    function scatter(radiusMin, radiusMax, r, tries) {
      for (var i = 0; i < (tries || 10); i++) {
        var a = rng() * TAU, rr = radiusMin + Math.sqrt(rng()) * (radiusMax - radiusMin);
        var x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        if (freeSpot(x, z, r)) return { x: x, z: z };
      }
      return null;
    }

    // 草
    var grassGeo = new THREE.ConeGeometry(0.06, 0.36, 4);
    var grassMat = SB.toon(0x55a88a);
    var grassCount = 300;
    var grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    grass.frustumCulled = false;
    var gi = 0, guard = 0;
    while (gi < grassCount && guard++ < 3000) {
      var pt = scatter(10.3, 24.2, 0.15, 4);
      if (!pt) continue;
      dummy.position.set(pt.x, 0.17, pt.z);
      dummy.rotation.set(0, rng() * TAU, (rng() - 0.5) * 0.36);
      dummy.scale.set(0.7 + rng() * 0.8, 0.7 + rng() * 0.7, 0.7 + rng() * 0.8);
      dummy.updateMatrix();
      grass.setMatrixAt(gi++, dummy.matrix);
    }
    grass.count = gi;
    grass.instanceMatrix.needsUpdate = true;
    grass.receiveShadow = false;
    env.group.add(grass);

    // 花头（多色实例）
    var flowerGeo = new THREE.SphereGeometry(0.085, 7, 5);
    var flowerCols = [0xffd3e6, 0xfff1bf, 0xffa8d0, 0xdcc5ff, 0xfff6ee];
    for (var c = 0; c < flowerCols.length; c++) {
      var count = 34;
      var fm = new THREE.MeshBasicMaterial({ color: flowerCols[c] });
      var inst = new THREE.InstancedMesh(flowerGeo, fm, count);
      inst.frustumCulled = false;
      var fi = 0, tries = 0;
      while (fi < count && tries++ < 1200) {
        var fp = scatter(10.6, 24.1, 0.12, 3);
        if (!fp) continue;
        dummy.position.set(fp.x, 0.2 + rng() * 0.09, fp.z);
        dummy.rotation.set(rng() * 0.8, rng() * TAU, rng() * 0.8);
        dummy.scale.set(0.8 + rng() * 0.6, 0.7 + rng() * 0.5, 0.8 + rng() * 0.6);
        dummy.updateMatrix();
        inst.setMatrixAt(fi++, dummy.matrix);
      }
      inst.count = fi;
      inst.instanceMatrix.needsUpdate = true;
      env.group.add(inst);
    }

    // 边界灌木
    var bushMats = [SB.toon(0x4a9a83), SB.toon(0x57ab8e), SB.toon(0x3f8c7b)];
    var bushAngles = [0.15, 0.55, 2.25, 2.7, 3.35, 3.95, 5.45, 5.85];
    for (var b = 0; b < bushAngles.length; b++) {
      var a = bushAngles[b];
      var rr = 24.15;
      var g = new THREE.Group();
      g.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      for (var k = 0; k < 3; k++) {
        var sc = 0.55 + rng() * 0.55;
        g.add(SB.mk(new THREE.IcosahedronGeometry(sc, 1), bushMats[k % 3], {
          pos: [(rng() - 0.5) * 1.1, 0.35 + sc * 0.5, (rng() - 0.5) * 0.8],
          rot: [rng() * 2, rng() * TAU, rng() * 2], scale: [1.15, 0.8, 1.05], outline: 1.045, cast: true
        }));
      }
      // 小花
      for (var f = 0; f < 4; f++) {
        g.add(SB.mk(new THREE.SphereGeometry(0.075, 6, 5), SB.basic(flowerCols[(b + f) % flowerCols.length]), {
          pos: [(rng() - 0.5) * 1.4, 0.65 + rng() * 0.4, (rng() - 0.5) * 1.1], cast: false
        }));
      }
      env.group.add(g);
    }

    // 池边菖蒲/芦苇
    for (var r = 0; r < 12; r++) {
      var ang = rng() * TAU;
      if (Math.cos(ang) > 0.9) continue;
      var px = LOC.pond.x + Math.cos(ang) * (LOC.pond.rx + 0.15);
      var pz = LOC.pond.z + Math.sin(ang) * (LOC.pond.rz + 0.15);
      var reed = new THREE.Group();
      for (var q = 0; q < 3; q++) {
        reed.add(SB.mk(new THREE.ConeGeometry(0.035, 0.65 + rng() * 0.35, 5), SB.toon(q % 2 ? 0x5eaf8e : 0x7bc0a0), {
          pos: [(rng() - 0.5) * 0.25, 0.35, (rng() - 0.5) * 0.2], rot: [(rng() - 0.5) * 0.3, 0, (rng() - 0.5) * 0.3], cast: false
        }));
      }
      reed.position.set(px, 0, pz);
      env.group.add(reed);
    }
  }

  /* ---------- 樱吹雪、萤火与天灯 ---------- */
  function buildParticles(env) {
    var rng = SB.rng(8821);
    // 花瓣
    var count = 240;
    var pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    env.petalData = [];
    for (var i = 0; i < count; i++) {
      var a = rng() * TAU, r = Math.sqrt(rng()) * 26;
      var x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.5 + rng() * 12;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      var tint = rng();
      var cc = tint > 0.72 ? [1, 0.96, 0.98] : (tint > 0.35 ? [1, 0.84, 0.92] : [1, 0.72, 0.84]);
      col[i * 3] = cc[0]; col[i * 3 + 1] = cc[1]; col[i * 3 + 2] = cc[2];
      env.petalData.push({
        x: x, y: y, z: z, phase: rng() * TAU, fall: 0.28 + rng() * 0.32,
        drift: 0.25 + rng() * 0.3, sway: rng() * TAU, swirl: 0.25 + rng() * 0.4
      });
    }
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pm = new THREE.PointsMaterial({
      map: SB.tex.petal, size: 0.27, vertexColors: true, transparent: true,
      opacity: 0.96, alphaTest: 0.02, depthWrite: false, sizeAttenuation: true
    });
    var petals = new THREE.Points(pg, pm);
    petals.frustumCulled = false;
    petals.renderOrder = 4;
    env.group.add(petals);
    env.petals = petals;

    // 萤火
    var fn = 90;
    var fpos = new Float32Array(fn * 3), fcol = new Float32Array(fn * 3);
    env.fireflyData = [];
    for (var f = 0; f < fn; f++) {
      var fa = rng() * TAU;
      var fr = 5 + Math.sqrt(rng()) * 20;
      var fx = Math.cos(fa) * fr, fz = Math.sin(fa) * fr;
      var fy = 0.5 + rng() * 3.4;
      fpos[f * 3] = fx; fpos[f * 3 + 1] = fy; fpos[f * 3 + 2] = fz;
      var fc = f % 3 === 0 ? [1, 0.78, 0.42] : (f % 3 === 1 ? [0.65, 0.95, 1] : [1, 0.68, 0.9]);
      fcol[f * 3] = fc[0]; fcol[f * 3 + 1] = fc[1]; fcol[f * 3 + 2] = fc[2];
      env.fireflyData.push({
        bx: fx, by: fy, bz: fz, phase: rng() * TAU, sx: 0.25 + rng() * 0.5,
        sy: 0.15 + rng() * 0.25, sz: 0.25 + rng() * 0.5, speed: 0.4 + rng() * 0.7
      });
    }
    var fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
    fg.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
    var fm = new THREE.PointsMaterial({
      map: SB.tex.glow, size: 0.23, vertexColors: true, transparent: true, opacity: 0.86,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    var fireflies = new THREE.Points(fg, fm);
    fireflies.frustumCulled = false;
    fireflies.renderOrder = 5;
    env.group.add(fireflies);
    env.fireflies = fireflies;

    // 升空的天灯
    env.floatLanterns = [];
    for (var l = 0; l < 9; l++) {
      var lg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.26, 8), SB.basic(l % 2 === 0 ? 0xffc574 : 0xffd98e));
      var top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 8), SB.toon(0x51355a));
      top.position.y = 0.14; lg.add(body, top);
      var glow = SB.sprite(SB.tex.glow, 0xffc06a, 0.9, 0.9, 0.35, true);
      glow.position.y = -0.02; lg.add(glow);
      var la = rng() * TAU, lr = 6 + rng() * 19;
      lg.position.set(Math.cos(la) * lr, 0.6 + rng() * 8, Math.sin(la) * lr);
      lg.scale.setScalar(0.65 + rng() * 0.55);
      env.group.add(lg);
      env.floatLanterns.push({
        group: lg, baseX: lg.position.x, baseZ: lg.position.z, phase: rng() * TAU,
        speed: 0.22 + rng() * 0.28, rise: 0.16 + rng() * 0.18, radius: 0.3 + rng() * 0.6
      });
    }
  }

  /* ---------- 远岛 ---------- */
  function buildFarIslands(env) {
    var rng = SB.rng(7712);
    var defs = [
      { angle: -1.15, dist: 98, y: 16, scale: 1.1 },
      { angle: -1.6, dist: 124, y: 9, scale: 1.4 },
      { angle: -2.15, dist: 92, y: 20, scale: 1.0 },
      { angle: -2.7, dist: 138, y: 5, scale: 1.55 },
      { angle: -0.5, dist: 112, y: 4, scale: 1.2 }
    ];
    var grassMats = [SB.toon(0x6da9a0, { flatShading: true }), SB.toon(0x7ab5a5, { flatShading: true })];
    var rockMats = [SB.toon(0x66548a, { flatShading: true }), SB.toon(0x584675, { flatShading: true })];
    var treeMats = [SB.toon(0xe8a6c8, { flatShading: true }), SB.toon(0xd899c1, { flatShading: true })];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      var g = new THREE.Group();
      var r = 6.4;
      var top = SB.mk(new THREE.CylinderGeometry(r, r * 0.92, 0.8, 24), grassMats[i % 2], { pos: [0, 0, 0], cast: false });
      var bot = SB.mk(new THREE.ConeGeometry(r * 0.9, 6.8, 20), rockMats[i % 2], { pos: [0, -3.8, 0], cast: false });
      g.add(top, bot);
      // 远树与塔
      for (var t = 0; t < 4; t++) {
        var ta = rng() * TAU, tr = rng() * 3.8;
        g.add(SB.mk(new THREE.ConeGeometry(1.2 + rng() * 0.7, 2.6 + rng() * 1.2, 7), treeMats[t % 2], {
          pos: [Math.cos(ta) * tr, 2.2 + rng() * 0.7, Math.sin(ta) * tr], rot: [0, rng() * TAU, 0], cast: false
        }));
      }
      g.add(SB.mk(new THREE.BoxGeometry(1.2, 1.8, 1.2), SB.toon(0xefd9d6), { pos: [1.8, 1.45, -1.5], cast: false, rot: [0, 0.4, 0] }));
      g.add(SB.mk(new THREE.ConeGeometry(1.2, 1.1, 4), SB.toon(0x3a2f67, { flatShading: true }), { pos: [1.8, 2.9, -1.5], rot: [0, Math.PI / 4 + 0.4, 0], cast: false }));
      g.position.set(Math.cos(d.angle) * d.dist, d.y, Math.sin(d.angle) * d.dist);
      g.scale.setScalar(d.scale);
      g.rotation.y = rng() * TAU;
      g.userData.baseY = d.y; g.userData.phase = rng() * TAU; g.userData.dir = rng() > 0.5 ? 1 : -1;
      env.group.add(g);
      env.farIslands.push(g);
    }
  }

  /* =========================================================
     世界入口 / 更新 / 碰撞
     ========================================================= */
  SB.buildEnvironment = function (scene, renderer) {
    SB.initTextures(renderer);
    SB.colliders = { circles: [], boxes: [], pond: LOC.pond, boundary: 24.15 };
    SB.cameraBlockers = [];
    var env = {
      scene: scene, group: new THREE.Group(), clouds: [], sway: [], flickers: [],
      fish: [], flags: [], farIslands: [], floatLanterns: [], floaters: [],
      petals: null, fireflies: null, skyMat: null, waterMat: null
    };
    scene.background = new THREE.Color(0x1e1547);
    scene.fog = new THREE.FogExp2(0x58468f, 0.0042);
    scene.add(env.group);
    env.group.name = 'xingling-world';

    buildSky(env);
    buildLights(env);
    buildIsland(env);
    buildPlaza(env);
    buildPaths(env);
    buildPond(env);
    buildTrees(env);
    buildTorii(env);
    buildSchool(env);
    buildStoneLanterns(env);
    buildStall(env);
    buildBanners(env);
    buildFlora(env);
    buildParticles(env);
    buildFarIslands(env);

    SB.env = env;
    return env;
  };

  SB.updateEnvironment = function (env, dt, t) {
    if (!env) return;
    if (env.skyMat) env.skyMat.uniforms.uTime.value = t;
    if (env.waterMat) env.waterMat.uniforms.uTime.value = t;
    if (env.moon) {
      env.moon.material.opacity = 0.92 + Math.sin(t * 0.35) * 0.04;
      env.moon.position.y = 88 + Math.sin(t * 0.24) * 0.8;
    }
    for (var i = 0; i < env.clouds.length; i++) {
      var c = env.clouds[i];
      c.angle += c.speed * dt;
      c.sprite.position.set(Math.cos(c.angle) * c.radius, c.y + Math.sin(t * 0.05 + c.phase) * 0.7, Math.sin(c.angle) * c.radius);
    }
    for (var s = 0; s < env.sway.length; s++) {
      var sw = env.sway[s];
      sw.obj.rotation.z = sw.baseZ + Math.sin(t * sw.speed + sw.phase) * sw.amp;
      sw.obj.rotation.x = sw.baseX + Math.sin(t * sw.speed * 0.83 + sw.phase + 1.2) * sw.amp * 0.55;
    }
    for (var f = 0; f < env.flickers.length; f++) {
      var fl = env.flickers[f];
      fl.mat.opacity = fl.base * (0.84 + 0.16 * Math.sin(t * fl.speed + fl.phase));
    }
    for (var g = 0; g < env.fish.length; g++) {
      var fish = env.fish[g];
      var th = t * fish.speed + fish.phase;
      var fx = fish.pond.x + Math.cos(th) * fish.rx;
      var fz = fish.pond.z + Math.sin(th) * fish.rz;
      fish.group.position.set(fx, 0.028 + Math.sin(t * 1.3 + fish.phase) * 0.015, fz);
      var vx = -Math.sin(th) * fish.rx * fish.speed;
      var vz = Math.cos(th) * fish.rz * fish.speed;
      fish.group.rotation.y = Math.atan2(-vz, vx);
      fish.group.rotation.z = Math.sin(t * 1.7 + fish.phase) * 0.06;
    }
    for (var k = 0; k < env.flags.length; k++) {
      var fg = env.flags[k];
      fg.mesh.rotation.y = fg.baseRotY + Math.sin(t * fg.speed + fg.phase) * 0.085;
      fg.mesh.rotation.z = Math.sin(t * fg.speed * 0.8 + fg.phase) * 0.02;
    }
    for (var m = 0; m < env.farIslands.length; m++) {
      var fi = env.farIslands[m];
      fi.position.y = fi.userData.baseY + Math.sin(t * 0.12 + fi.userData.phase) * 0.7;
      fi.rotation.y += dt * 0.005 * fi.userData.dir;
    }
    for (var q = 0; q < env.floaters.length; q++) {
      var fo = env.floaters[q];
      fo.group.position.y = fo.baseY + Math.sin(t * fo.speed + fo.phase) * fo.amp;
      fo.group.rotation.y += dt * 0.02;
    }
    // 天灯
    for (var l = 0; l < env.floatLanterns.length; l++) {
      var ln = env.floatLanterns[l];
      ln.group.position.y += ln.rise * dt;
      ln.group.position.x = ln.baseX + Math.sin(t * 0.35 + ln.phase) * ln.radius;
      ln.group.position.z = ln.baseZ + Math.cos(t * 0.28 + ln.phase) * ln.radius;
      if (ln.group.position.y > 16) {
        ln.group.position.y = 0.5;
        ln.baseX = Math.cos(t * 0.23 + l * 2.1) * (9 + l * 1.7);
        ln.baseZ = Math.sin(t * 0.27 + l * 1.7) * (9 + l * 1.5);
      }
    }
    // 花瓣
    if (env.petals && env.petalData) {
      var arr = env.petals.geometry.attributes.position.array;
      for (var p = 0; p < env.petalData.length; p++) {
        var d = env.petalData[p];
        d.sway += dt * (0.6 + d.swirl);
        d.x += (d.drift + Math.sin(d.sway) * 0.28 + Math.sin(t * 0.43 + d.phase) * 0.12) * dt;
        d.z += (0.12 + Math.cos(d.sway * 0.7) * 0.22) * dt;
        d.y -= (d.fall + Math.sin(d.sway * 0.9 + d.phase) * 0.09) * dt;
        if (d.y < 0.12) {
          d.y = 9 + Math.random() * 4;
          d.x = -17 + Math.random() * 30;
          d.z = -20 + Math.random() * 34;
        }
        if (d.x * d.x + d.z * d.z > 30 * 30) {
          d.x *= 0.45; d.z *= 0.45; d.y = Math.max(d.y, 5);
        }
        arr[p * 3] = d.x; arr[p * 3 + 1] = d.y; arr[p * 3 + 2] = d.z;
      }
      env.petals.geometry.attributes.position.needsUpdate = true;
    }
    // 萤火
    if (env.fireflies && env.fireflyData) {
      var fa = env.fireflies.geometry.attributes.position.array;
      for (var h = 0; h < env.fireflyData.length; h++) {
        var ff = env.fireflyData[h];
        fa[h * 3] = ff.bx + Math.sin(t * ff.speed + ff.phase) * ff.sx;
        fa[h * 3 + 1] = ff.by + Math.sin(t * ff.speed * 1.3 + ff.phase * 1.7) * ff.sy;
        fa[h * 3 + 2] = ff.bz + Math.cos(t * ff.speed * 0.9 + ff.phase) * ff.sz;
      }
      env.fireflies.geometry.attributes.position.needsUpdate = true;
      env.fireflies.material.opacity = 0.72 + Math.sin(t * 1.1) * 0.16;
    }
  };

  function collide(pos, r, opts) {
    opts = opts || {};
    var C = SB.colliders;
    if (!C) return false;
    var hit = false;
    r = r || 0.4;

    // 池塘：椭圆形
    if (!opts.ignorePond) {
      var pond = C.pond;
      var dx = pos.x - pond.x, dz = pos.z - pond.z;
      var rx = pond.rx + r, rz = pond.rz + r;
      var ux = dx / rx, uz = dz / rz;
      var el = ux * ux + uz * uz;
      if (el < 1) {
        if (el < 0.000001) {
          pos.x = pond.x + rx; pos.z = pond.z;
        } else {
          var sc = 1 / Math.sqrt(el);
          pos.x = pond.x + dx * sc;
          pos.z = pond.z + dz * sc;
        }
        hit = true;
      }
    }

    // 圆形障碍：树、柱子、石灯笼
    for (var i = 0; i < C.circles.length; i++) {
      var c = C.circles[i];
      var cx = pos.x - c.x, cz = pos.z - c.z;
      var need = c.r + r;
      var dsq = cx * cx + cz * cz;
      if (dsq < need * need) {
        var dd = Math.sqrt(dsq);
        if (dd < 0.0001) { pos.x = c.x + need; }
        else {
          pos.x = c.x + cx / dd * need;
          pos.z = c.z + cz / dd * need;
        }
        hit = true;
      }
    }

    // 矩形障碍：教学楼、摊位
    for (var pass = 0; pass < 2; pass++) {
      for (var b = 0; b < C.boxes.length; b++) {
        var bx = C.boxes[b];
        var x0 = bx.x0 - r, x1 = bx.x1 + r, z0 = bx.z0 - r, z1 = bx.z1 + r;
        if (pos.x > x0 && pos.x < x1 && pos.z > z0 && pos.z < z1) {
          var dl = pos.x - x0, dr = x1 - pos.x, dt = pos.z - z0, db = z1 - pos.z;
          var mn = Math.min(dl, dr, dt, db);
          if (mn === dl) pos.x = x0;
          else if (mn === dr) pos.x = x1;
          else if (mn === dt) pos.z = z0;
          else pos.z = z1;
          hit = true;
        }
      }
    }

    // 浮空岛边界
    if (!opts.ignoreBoundary) {
      var d = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
      var maxR = C.boundary - r;
      if (d > maxR) {
        if (d < 0.0001) { pos.x = maxR; pos.z = 0; }
        else { pos.x *= maxR / d; pos.z *= maxR / d; }
        hit = true;
      }
    }
    return hit;
  }
  SB.collide = collide;
  SB.isFree = function (x, z, r) {
    var p = { x: x, z: z };
    return !collide(p, r === undefined ? 0.4 : r, {});
  };

})();
