/* =========================================================
   星铃物语 · 角色与动态物件模型
   主角 / 夜蚀女王 / 蚀影 / 灯影 / 星铃 / 光球
   ========================================================= */
(function () {
  'use strict';

  var SB = window.SB;
  var TAU = Math.PI * 2;

  function part(parent, geo, mat, opt) {
    var m = SB.mk(geo, mat, opt || {});
    parent.add(m);
    return m;
  }
  function panel(points, mat) {
    var shape = new THREE.Shape();
    for (var i = 0; i < points.length; i++) {
      if (i === 0) shape.moveTo(points[i][0], points[i][1]);
      else shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  /* =========================================================
     主角：星野 铃
     蓝色水手服 + 樱粉双马尾 + 星辉之刃
     ========================================================= */
  SB.HERO_REST = {
    armRx: -0.05, armRz: 0.26, armLx: -0.04, armLz: -0.23,
    elbowRx: -0.30, elbowLx: -0.20,
    swordRx: 0.48, swordRy: 0.0, swordRz: -0.24,
    headX: 0.0, headZ: 0.02
  };

  SB.buildHero = function () {
    var M = {
      skin: SB.toon(0xffe2d1),
      skinShade: SB.toon(0xf2c1b2),
      hair: SB.toon(0xf5d2e5),
      hairShade: SB.toon(0xe7b3d3),
      hairLight: SB.toon(0xffedf7),
      hairTip: SB.toon(0xff92bf),
      white: SB.toon(0xfff7f1),
      navy: SB.toon(0x2f2f72),
      navyDark: SB.toon(0x20214f),
      coral: SB.toon(0xff6e9b),
      coralDark: SB.toon(0xe45484),
      gold: SB.toon(0xffd884, { emissive: 0x6b451a, emissiveIntensity: 0.12 }),
      sock: SB.toon(0xfffaf6),
      boot: SB.toon(0x2a2957),
      blade: SB.toon(0xe2f9ff, { emissive: 0x5ac6ff, emissiveIntensity: 0.48 }),
      bladeCore: SB.basic(0xbfefff, { transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending })
    };

    var root = new THREE.Group();
    root.name = 'hero';
    var body = new THREE.Group();
    root.add(body);

    /* ---------- 双腿 ---------- */
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(side * 0.115, 0.86, 0);
      part(leg, new THREE.CylinderGeometry(0.084, 0.068, 0.38, 10), M.skin, { pos: [0, -0.20, 0], outline: 1.055 });
      part(leg, new THREE.CylinderGeometry(0.069, 0.057, 0.35, 10), M.sock, { pos: [0, -0.545, 0], outline: 1.055 });
      part(leg, new THREE.CylinderGeometry(0.0725, 0.0725, 0.036, 10), M.navyDark, { pos: [0, -0.385, 0], cast: false });
      part(leg, new THREE.CylinderGeometry(0.073, 0.088, 0.14, 10), M.boot, { pos: [0, -0.75, 0], outline: 1.06 });
      part(leg, new THREE.SphereGeometry(0.086, 12, 10), M.boot, { pos: [0, -0.80, 0.045], scale: [1, 0.78, 1.4], outline: 1.055 });
      part(leg, new THREE.BoxGeometry(0.105, 0.032, 0.032), M.gold, { pos: [0, -0.742, 0.113], rot: [0.1, 0, 0], cast: false });
      body.add(leg);
      return leg;
    }
    var legL = buildLeg(-1), legR = buildLeg(1);

    /* ---------- 裙子 ---------- */
    var skirt = new THREE.Group();
    body.add(skirt);
    var sk = SB.toon(0x2e2e73, { flatShading: true, side: THREE.DoubleSide });
    part(skirt, new THREE.CylinderGeometry(0.208, 0.47, 0.36, 20, 4, true), sk, { pos: [0, 0.76, 0], cast: true });
    part(skirt, new THREE.CylinderGeometry(0.469, 0.502, 0.06, 20, 1, true), SB.toon(0xfff5ef, { side: THREE.DoubleSide }), { pos: [0, 0.605, 0], cast: false });
    part(skirt, new THREE.CylinderGeometry(0.458, 0.474, 0.024, 20, 1, true), SB.toon(0xff719f, { side: THREE.DoubleSide }), { pos: [0, 0.647, 0], cast: false });
    // 内衬
    part(skirt, new THREE.CylinderGeometry(0.2, 0.43, 0.3, 16, 1, true), SB.toon(0x1b1b49, { side: THREE.BackSide }), { pos: [0, 0.76, 0], cast: false });
    part(skirt, new THREE.CylinderGeometry(0.214, 0.218, 0.07, 18), M.navyDark, { pos: [0, 0.947, 0], outline: 1.04 });
    // 腰间星扣
    var beltStar = part(skirt, SB.starShape(0.07, 0.03, 5, 0.025, 0.008), M.gold, { pos: [0, 0.947, 0.162], cast: false, outline: 1.09 });
    // 侧边小蝴蝶结
    var sideBow = new THREE.Group();
    sideBow.position.set(0.255, 0.85, 0.1);
    sideBow.rotation.set(0, 0.6, -0.15);
    part(sideBow, new THREE.SphereGeometry(0.06, 10, 8), M.coral, { scale: [1.0, 0.66, 0.3], pos: [-0.045, 0, 0], outline: 1.06 });
    part(sideBow, new THREE.SphereGeometry(0.06, 10, 8), M.coral, { scale: [1.0, 0.66, 0.3], pos: [0.045, 0, 0], outline: 1.06 });
    part(sideBow, new THREE.SphereGeometry(0.03, 8, 6), M.coralDark, { pos: [0, 0, 0.02], outline: 1.07 });
    skirt.add(sideBow);

    /* ---------- 躯干与水手领 ---------- */
    var torso = new THREE.Group();
    body.add(torso);
    var profile = [
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.19, 0.0),
      new THREE.Vector2(0.205, 0.06), new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.195, 0.22), new THREE.Vector2(0.155, 0.32),
      new THREE.Vector2(0.115, 0.40), new THREE.Vector2(0.0, 0.40)
    ];
    var torsoMesh = part(torso, new THREE.LatheGeometry(profile, 20), M.white, { pos: [0, 0.93, 0], scale: [1, 1, 0.74], outline: 1.035 });
    // 水手领前片
    var collarMat = SB.toon(0x2f2f72, { side: THREE.DoubleSide });
    var lapL = new THREE.Mesh(panel([[-0.005, 0.01], [-0.225, -0.025], [-0.17, -0.2], [-0.06, -0.265], [0.0, -0.13]], collarMat), collarMat);
    lapL.position.set(0, 1.31, 0.155); lapL.rotation.x = -0.09; torso.add(lapL);
    var lapR = new THREE.Mesh(panel([[0.005, 0.01], [0.225, -0.025], [0.17, -0.2], [0.06, -0.265], [0.0, -0.13]], collarMat), collarMat);
    lapR.position.set(0, 1.31, 0.155); lapR.rotation.x = -0.09; torso.add(lapR);
    // 白边（细条）
    var trimMat = SB.toon(0xfff7f1, { side: THREE.DoubleSide });
    var trimL = new THREE.Mesh(panel([[-0.03, -0.047], [-0.195, -0.072], [-0.158, -0.195], [-0.115, -0.208], [-0.145, -0.102]], trimMat), trimMat);
    trimL.position.set(0, 1.31, 0.158); trimL.rotation.x = -0.09; torso.add(trimL);
    var trimR = new THREE.Mesh(panel([[0.03, -0.047], [0.195, -0.072], [0.158, -0.195], [0.115, -0.208], [0.145, -0.102]], trimMat), trimMat);
    trimR.position.set(0, 1.31, 0.158); trimR.rotation.x = -0.09; torso.add(trimR);
    // 后领片
    part(torso, new THREE.BoxGeometry(0.35, 0.26, 0.035), collarMat, { pos: [0, 1.245, -0.132], rot: [-0.16, 0, 0], outline: 1.04 });
    // 领圈
    part(torso, new THREE.TorusGeometry(0.118, 0.033, 8, 22), M.navyDark, { pos: [0, 1.325, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    // 胸前蝴蝶结
    var bow = new THREE.Group();
    bow.position.set(0, 1.215, 0.168);
    torso.add(bow);
    part(bow, new THREE.SphereGeometry(0.075, 10, 8), M.coral, { pos: [-0.068, 0.008, 0], scale: [1.0, 0.62, 0.42], rot: [0, 0, 0.35], outline: 1.06 });
    part(bow, new THREE.SphereGeometry(0.075, 10, 8), M.coral, { pos: [0.068, 0.008, 0], scale: [1.0, 0.62, 0.42], rot: [0, 0, -0.35], outline: 1.06 });
    part(bow, new THREE.SphereGeometry(0.036, 8, 7), M.coralDark, { pos: [0, 0, 0.028], outline: 1.07 });
    part(bow, new THREE.BoxGeometry(0.038, 0.17, 0.016), M.coral, { pos: [-0.045, -0.11, 0.0], rot: [0.08, 0, 0.22], outline: 1.08 });
    part(bow, new THREE.BoxGeometry(0.038, 0.17, 0.016), M.coral, { pos: [0.045, -0.11, 0.0], rot: [0.08, 0, -0.22], outline: 1.08 });
    var brooch = part(bow, SB.starShape(0.052, 0.022, 5, 0.022), M.gold, { pos: [0, 0.004, 0.045], cast: false, outline: 1.1 });
    // 金色小扣
    for (var bi = 0; bi < 2; bi++) {
      part(torso, new THREE.SphereGeometry(0.016, 6, 5), M.gold, { pos: [0, 1.03 - bi * 0.075, 0.156], cast: false });
    }

    // 脖子
    part(body, new THREE.CylinderGeometry(0.052, 0.062, 0.12, 10), M.skinShade, { pos: [0, 1.36, 0], cast: false });

    /* ---------- 手臂 ---------- */
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(side * 0.222, 1.27, 0);
      // 泡泡袖
      part(arm, new THREE.SphereGeometry(0.088, 12, 10), M.white, { pos: [0, 0.0, 0], scale: [1, 0.95, 0.92], outline: 1.055 });
      part(arm, new THREE.CylinderGeometry(0.075, 0.063, 0.14, 10), M.white, { pos: [0, -0.115, 0], outline: 1.055 });
      part(arm, new THREE.CylinderGeometry(0.066, 0.066, 0.036, 10), M.navy, { pos: [0, -0.188, 0], cast: false });
      // 肘部
      var elbow = new THREE.Group();
      elbow.position.set(0, -0.21, 0);
      arm.add(elbow);
      part(elbow, new THREE.CylinderGeometry(0.05, 0.042, 0.25, 10), M.skin, { pos: [0, -0.125, 0], outline: 1.065 });
      part(elbow, new THREE.CylinderGeometry(0.048, 0.048, 0.04, 10), M.navyDark, { pos: [0, -0.235, 0], cast: false });
      // 白色手套
      var hand = new THREE.Group();
      hand.position.set(0, -0.285, 0);
      elbow.add(hand);
      part(hand, new THREE.SphereGeometry(0.06, 10, 9), SB.toon(0xfff8f4), { scale: [0.95, 1.05, 1.0], outline: 1.06 });
      part(hand, new THREE.TorusGeometry(0.047, 0.012, 5, 14), M.coral, { pos: [0, 0.045, 0], rot: [Math.PI / 2, 0, 0], cast: false });
      body.add(arm);
      return { arm: arm, elbow: elbow, hand: hand };
    }
    var aL = buildArm(-1), aR = buildArm(1);
    var armL = aL.arm, armR = aR.arm, elbowL = aL.elbow, elbowR = aR.elbow, handL = aL.hand, handR = aR.hand;
    part(armL, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8), M.coral, { pos: [-0.09, 0.01, 0], rot: [0, 0, 0.4], cast: false });
    // 左腕细丝带
    part(elbowL, new THREE.BoxGeometry(0.02, 0.14, 0.012), M.coral, { pos: [-0.04, -0.23, 0.03], rot: [0.2, 0, 0.25], cast: false });

    /* ---------- 星辉之刃 ---------- */
    var sword = new THREE.Group();
    sword.position.set(0, -0.29, 0);
    elbowR.add(sword);
    // 握柄
    part(sword, new THREE.CylinderGeometry(0.028, 0.032, 0.19, 8), M.navyDark, { pos: [0, -0.01, 0], outline: 1.07 });
    part(sword, new THREE.CylinderGeometry(0.036, 0.036, 0.035, 8), M.gold, { pos: [0, 0.09, 0], cast: false });
    part(sword, new THREE.SphereGeometry(0.045, 8, 7), M.gold, { pos: [0, -0.12, 0], outline: 1.08 });
    part(sword, new THREE.TorusGeometry(0.033, 0.012, 5, 14), M.coral, { pos: [0, -0.055, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    // 星形护手
    var guard = part(sword, SB.starShape(0.095, 0.042, 4, 0.04, 0.008), M.gold, { pos: [0, 0.155, 0], rot: [0, 0, Math.PI / 4], cast: false, outline: 1.08 });
    // 剑刃
    var bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.0, 0.185);
    bladeShape.lineTo(0.06, 0.25);
    bladeShape.lineTo(0.05, 0.76);
    bladeShape.lineTo(0.0, 1.07);
    bladeShape.lineTo(-0.05, 0.76);
    bladeShape.lineTo(-0.06, 0.25);
    bladeShape.closePath();
    var bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.024, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, steps: 1
    });
    bladeGeo.translate(0, 0, -0.012);
    var blade = part(sword, bladeGeo, M.blade, { outline: 1.06 });
    // 刃芯
    var core = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.78, 0.05), M.bladeCore);
    core.position.set(0, 0.6, 0); sword.add(core);
    var bladeGlow = SB.sprite(SB.tex.glow, 0x8fe4ff, 0.85, 1.6, 0.36, true);
    bladeGlow.position.set(0, 0.62, 0);
    sword.add(bladeGlow);
    // 小星坠饰
    part(sword, SB.starShape(0.035, 0.015, 5, 0.02), M.gold, { pos: [0, -0.19, 0], cast: false });

    /* ---------- 头部与脸 ---------- */
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.50, 0);
    body.add(headGroup);
    var headMesh = part(headGroup, new THREE.SphereGeometry(0.285, 28, 22), M.skin, { scale: [1, 1.02, 0.97], outline: 1.035 });
    // 脸贴图
    var faceMat = new THREE.MeshBasicMaterial({ map: SB.tex.faceOpen, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), faceMat);
    face.position.set(0, -0.025, 0.2865);
    face.renderOrder = 2;
    headGroup.add(face);
    // 后发
    part(headGroup, new THREE.SphereGeometry(0.30, 24, 18, Math.PI, Math.PI), M.hairShade, { pos: [0, -0.005, -0.025], scale: [1.05, 1.04, 1.02], outline: 1.03 });
    // 发顶
    part(headGroup, new THREE.SphereGeometry(0.305, 28, 18, 0, TAU, 0, Math.PI * 0.38), M.hair, { pos: [0, 0.005, 0], scale: [1.025, 1.0, 1.025], outline: 1.028 });
    // 发顶高光
    var hl1 = part(headGroup, new THREE.SphereGeometry(0.075, 10, 8), M.hairLight, { pos: [-0.115, 0.245, 0.155], rot: [0.25, -0.3, 0.65], scale: [1.35, 0.32, 0.5], cast: false });
    var hl2 = part(headGroup, new THREE.SphereGeometry(0.068, 10, 8), M.hairLight, { pos: [0.02, 0.272, 0.125], rot: [0.2, 0.1, 0.2], scale: [1.35, 0.28, 0.45], cast: false });
    var hl3 = part(headGroup, new THREE.SphereGeometry(0.06, 10, 8), M.hairLight, { pos: [0.15, 0.23, 0.15], rot: [0.25, 0.45, -0.4], scale: [1.25, 0.28, 0.45], cast: false });
    // 刘海
    var bangDefs = [
      { x: -0.20, y: 0.145, z: 0.232, rot: 0.23, s: 0.92 },
      { x: -0.105, y: 0.155, z: 0.252, rot: 0.1, s: 1.0 },
      { x: 0.0, y: 0.148, z: 0.262, rot: -0.02, s: 1.06 },
      { x: 0.107, y: 0.155, z: 0.252, rot: -0.11, s: 1.0 },
      { x: 0.202, y: 0.145, z: 0.232, rot: -0.24, s: 0.9 }
    ];
    for (var b = 0; b < bangDefs.length; b++) {
      var bd = bangDefs[b];
      var lock = part(headGroup, new THREE.SphereGeometry(0.07, 10, 8), M.hair, {
        pos: [bd.x, bd.y, bd.z], rot: [0.18, 0, bd.rot], scale: [0.78 * bd.s, 1.25, 0.44], outline: 1.04
      });
      // 发梢挑染
      part(headGroup, new THREE.SphereGeometry(0.036, 8, 6), M.hairTip, {
        pos: [bd.x + bd.rot * 0.11, bd.y - 0.075 * bd.s, bd.z + 0.012], rot: [0.18, 0, bd.rot], scale: [0.7 * bd.s, 0.8, 0.45], cast: false
      });
    }
    // 鬓发
    for (var sd = -1; sd <= 1; sd += 2) {
      var lockGroup = new THREE.Group();
      lockGroup.position.set(sd * 0.265, 0.06, 0.075);
      lockGroup.rotation.z = sd * 0.07;
      headGroup.add(lockGroup);
      part(lockGroup, new THREE.SphereGeometry(0.055, 10, 8), M.hair, { pos: [0, -0.10, 0], scale: [0.78, 2.0, 0.7], outline: 1.045 });
      part(lockGroup, new THREE.ConeGeometry(0.05, 0.24, 8), M.hair, { pos: [0, -0.34, 0], rot: [Math.PI, 0, 0], scale: [0.78, 1, 0.68], outline: 1.045 });
      part(lockGroup, new THREE.ConeGeometry(0.028, 0.16, 8), M.hairTip, { pos: [0, -0.48, 0], rot: [Math.PI, 0, 0], scale: [0.78, 1, 0.68], cast: false });
    }
    // 双马尾
    var tailDefs = [
      [0.22, 0.04, -0.01, 0.108, 0.14, 0.098],
      [0.35, -0.105, 0.005, 0.122, 0.19, 0.11],
      [0.44, -0.31, 0.02, 0.112, 0.2, 0.102],
      [0.47, -0.54, 0.035, 0.098, 0.2, 0.092],
      [0.45, -0.77, 0.04, 0.082, 0.18, 0.078],
      [0.4, -0.97, 0.035, 0.058, 0.15, 0.058]
    ];
    function buildTail(side) {
      var tg = new THREE.Group();
      tg.position.set(0, 0.12, -0.085);
      headGroup.add(tg);
      // 发带蝴蝶结
      part(tg, new THREE.SphereGeometry(0.055, 10, 8), M.coral, { pos: [side * 0.225, 0.045, 0.035], scale: [1.0, 0.65, 0.4], rot: [0, 0, side * 0.35], outline: 1.06 });
      part(tg, new THREE.SphereGeometry(0.055, 10, 8), M.coral, { pos: [side * 0.315, 0.04, 0.02], scale: [1.0, 0.65, 0.4], rot: [0, 0, -side * 0.4], outline: 1.06 });
      part(tg, new THREE.SphereGeometry(0.032, 8, 6), M.coralDark, { pos: [side * 0.27, 0.04, 0.045], outline: 1.07 });
      for (var i = 0; i < tailDefs.length; i++) {
        var d = tailDefs[i];
        var mat = i >= 4 ? M.hairTip : (i === 3 ? M.hairShade : M.hair);
        part(tg, new THREE.SphereGeometry(1, 12, 10), mat, {
          pos: [side * d[0], d[1], d[2]], scale: [d[3], d[4], d[5]], outline: 1.04
        });
      }
      // 细发丝
      part(tg, new THREE.ConeGeometry(0.026, 0.32, 6), M.hairTip, { pos: [side * 0.375, -0.7, -0.04], rot: [0.1, 0, side * -0.12], scale: [0.8, 1, 0.75], cast: false });
      return tg;
    }
    var tailL = buildTail(-1), tailR = buildTail(1);
    // 呆毛
    var ahoge = new THREE.Group();
    ahoge.position.set(0, 0.30, 0.015);
    headGroup.add(ahoge);
    var ahogeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.025, 0.11, 0.01),
      new THREE.Vector3(0.095, 0.17, 0.015), new THREE.Vector3(0.165, 0.13, 0.0),
      new THREE.Vector3(0.20, 0.065, -0.015)
    ]);
    part(ahoge, new THREE.TubeGeometry(ahogeCurve, 10, 0.014, 5, false), M.hair, { cast: false });
    // 星形发卡
    var pin = new THREE.Group();
    pin.position.set(-0.225, 0.19, 0.195);
    pin.rotation.set(0.05, -0.32, 0.12);
    headGroup.add(pin);
    part(pin, SB.starShape(0.072, 0.031, 5, 0.028, 0.007), M.gold, { outline: 1.09, cast: false });
    part(pin, new THREE.SphereGeometry(0.02, 6, 5), SB.basic(0xfff4d2), { pos: [0, 0, 0.035], cast: false });

    /* ---------- 设置默认姿势 ---------- */
    armR.rotation.set(SB.HERO_REST.armRx, 0, SB.HERO_REST.armRz);
    armL.rotation.set(SB.HERO_REST.armLx, 0, SB.HERO_REST.armLz);
    elbowR.rotation.x = SB.HERO_REST.elbowRx;
    elbowL.rotation.x = SB.HERO_REST.elbowLx;
    sword.rotation.set(SB.HERO_REST.swordRx, 0, SB.HERO_REST.swordRz);
    headGroup.rotation.x = SB.HERO_REST.headX;
    headGroup.rotation.z = SB.HERO_REST.headZ;

    // 所有实体投影
    root.traverse(function (o) {
      if (o.isMesh) {
        if (o.material && o.material.transparent) o.castShadow = false;
        if (o.material === SB.outlineMat) o.castShadow = false;
      }
    });

    var rig = {
      root: root, body: body, head: headGroup, torso: torsoMesh, torsoGroup: torso,
      armL: armL, armR: armR, elbowL: elbowL, elbowR: elbowR, handL: handL, handR: handR,
      legL: legL, legR: legR, skirt: skirt, tailL: tailL, tailR: tailR, ahoge: ahoge,
      sword: sword, bladeGlow: bladeGlow, face: face, faceMat: faceMat,
      faceOpen: SB.tex.faceOpen, faceBlink: SB.tex.faceBlink
    };
    return rig;
  };

  /* =========================================================
     蚀影 / 灯影
     ========================================================= */
  function makeShadeFaceTexture() {
    if (SB.tex.shadeFace) return SB.tex.shadeFace;
    var c = document.createElement('canvas'); c.width = 256; c.height = 160;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 256, 160);
    g.save();
    g.shadowColor = '#ff4ec9'; g.shadowBlur = 26;
    g.fillStyle = '#ff86dc';
    // 斜眼
    g.beginPath();
    g.moveTo(72, 66); g.quadraticCurveTo(110, 30, 154, 64); g.quadraticCurveTo(114, 58, 72, 66);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(184, 66); g.quadraticCurveTo(146, 30, 102, 64); g.quadraticCurveTo(142, 58, 184, 66);
    g.closePath(); g.fill();
    // 瞳孔
    g.fillStyle = '#3a0b4a';
    g.beginPath(); g.ellipse(122, 52, 7, 12, 0.1, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(134, 52, 7, 12, -0.1, 0, TAU); g.fill();
    // 嘴
    g.strokeStyle = '#ff9de4'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(80, 104);
    g.lineTo(96, 118); g.lineTo(106, 102); g.lineTo(120, 122); g.lineTo(132, 102);
    g.lineTo(146, 122); g.lineTo(160, 102); g.lineTo(174, 116);
    g.stroke();
    g.restore();
    // 高光
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.ellipse(110, 46, 6, 3, -0.3, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(146, 46, 6, 3, 0.3, 0, TAU); g.fill();
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = SB.aniso || 4;
    SB.tex.shadeFace = t;
    return t;
  }

  SB.buildShade = function () {
    var root = new THREE.Group();
    var body = new THREE.Group();
    body.position.y = 0.64;
    root.add(body);

    var ink = SB.toon(0x3c1e67);
    var dark = SB.toon(0x281146);
    var hornMat = SB.toon(0x6b2c85, { emissive: 0x3c0d55, emissiveIntensity: 0.25 });
    var eyeMat = SB.basic(0xff7ade);

    // 圆滚滚的主体
    part(body, new THREE.SphereGeometry(0.52, 22, 16), ink, { scale: [1, 0.95, 1], outline: 1.045 });
    // 肚子上的暗纹
    part(body, new THREE.SphereGeometry(0.3, 16, 12), dark, { pos: [0, -0.12, 0.39], scale: [1, 0.8, 0.3], cast: false });
    // 角
    [-1, 1].forEach(function (s) {
      part(body, new THREE.ConeGeometry(0.105, 0.34, 8), hornMat, {
        pos: [s * 0.25, 0.43, -0.04], rot: [0, 0, s * -0.3], outline: 1.06
      });
    });
    // 小短手
    [-1, 1].forEach(function (s) {
      part(body, new THREE.SphereGeometry(0.145, 12, 10), ink, {
        pos: [s * 0.43, -0.03, 0.15], rot: [0.2, 0, s * -0.4], scale: [1.0, 0.8, 1.25], outline: 1.055
      });
      // 小爪子
      for (var k = 0; k < 2; k++) {
        part(body, new THREE.ConeGeometry(0.035, 0.13, 5), SB.toon(0xc66be2), {
          pos: [s * (0.5 + k * 0.04), -0.14, 0.29], rot: [1.1, 0, s * -0.25], cast: false
        });
      }
    });
    // 小脚
    [-1, 1].forEach(function (s) {
      part(body, new THREE.SphereGeometry(0.18, 12, 9), dark, {
        pos: [s * 0.21, -0.44, 0.14], scale: [1, 0.55, 1.2], outline: 1.055
      });
    });
    // 尾巴一样的影子火焰
    part(body, new THREE.ConeGeometry(0.22, 0.55, 8), dark, {
      pos: [0, -0.22, -0.36], rot: [Math.PI * 0.82, 0, 0], scale: [1, 1, 0.7], cast: false
    });
    // 发光脸部
    var faceMat = new THREE.MeshBasicMaterial({ map: makeShadeFaceTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), faceMat);
    face.position.set(0, 0.075, 0.515);
    face.renderOrder = 3;
    body.add(face);
    // 鬼火
    var aura = SB.sprite(SB.tex.glow, 0xb54bff, 2.2, 2.2, 0.28, true);
    aura.position.set(0, 0.0, -0.25);
    body.add(aura);
    // 小光点
    var spark = SB.sprite(SB.tex.glow, 0xff7ade, 0.55, 0.55, 0.5, true);
    spark.position.set(0.0, 0.56, -0.05);
    body.add(spark);

    root.traverse(function (o) { if (o.isMesh && o.material && !o.material.transparent) o.castShadow = true; });
    return { group: root, body: body, face: face, faceMat: faceMat, aura: aura, spark: spark, eyeMat: eyeMat };
  };

  SB.buildWisp = function () {
    var root = new THREE.Group();
    var body = new THREE.Group();
    body.position.y = 1.58;
    root.add(body);

    var paper = SB.toon(0x3a2261, { flatShading: true });
    var capMat = SB.toon(0x1f1138);
    var ribbonMat = SB.toon(0x9b6fd3);
    // 灯笼主体
    part(body, new THREE.BoxGeometry(0.56, 0.94, 0.38), paper, { outline: 1.045 });
    // 顶部与底部木帽
    part(body, new THREE.BoxGeometry(0.65, 0.085, 0.46), capMat, { pos: [0, 0.5, 0], outline: 1.04 });
    part(body, new THREE.BoxGeometry(0.65, 0.085, 0.46), capMat, { pos: [0, -0.5, 0], outline: 1.04 });
    // 灯笼提环
    part(body, new THREE.TorusGeometry(0.17, 0.028, 6, 18, Math.PI), capMat, { pos: [0, 0.55, 0], rot: [0, 0, 0], cast: false });
    // 正面与背面鬼脸
    var faceMat = new THREE.MeshBasicMaterial({ map: SB.tex.lanternFace });
    var front = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.92), faceMat);
    front.position.set(0, 0, 0.193); body.add(front);
    var backMat = new THREE.MeshBasicMaterial({ map: SB.tex.lanternFace, side: THREE.BackSide });
    var back = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.92), backMat);
    back.position.set(0, 0, -0.193); body.add(back);
    // 提灯流苏
    for (var i = 0; i < 3; i++) {
      var strip = part(body, new THREE.BoxGeometry(0.075, 0.38 + i * 0.06, 0.022), i === 1 ? ribbonMat : SB.toon(0x7b4bb1), {
        pos: [(i - 1) * 0.16, -0.73 - i * 0.02, 0], rot: [0.12, 0, (i - 1) * 0.12], cast: false
      });
    }
    // 悬浮的小手
    [-1, 1].forEach(function (s) {
      part(body, new THREE.SphereGeometry(0.11, 10, 8), SB.toon(0x51308a), {
        pos: [s * 0.48, -0.08, 0.12], scale: [1, 0.85, 1], outline: 1.055
      });
      var handGlow = SB.sprite(SB.tex.glow, 0xff64d0, 0.45, 0.45, 0.55, true);
      handGlow.position.set(s * 0.48, -0.08, 0.16);
      body.add(handGlow);
    });
    // 鬼火
    var aura = SB.sprite(SB.tex.glow, 0xff5fd0, 2.3, 2.3, 0.3, true);
    aura.position.set(0, 0.02, -0.3);
    body.add(aura);
    var soul = SB.sprite(SB.tex.spark, 0xffa5ec, 0.5, 0.5, 0.75, true);
    soul.position.set(0, 0.52, 0.1);
    body.add(soul);

    root.traverse(function (o) { if (o.isMesh && o.material && !o.material.transparent) o.castShadow = true; });
    return { group: root, body: body, aura: aura, soul: soul, front: front, back: back };
  };

  /* =========================================================
     星铃 / 光球 / 影子
     ========================================================= */
  SB.buildBell = function () {
    var g = new THREE.Group();
    var gold = SB.toon(0xffd46e, { emissive: 0xff9d36, emissiveIntensity: 0.45, flatShading: true });
    var gold2 = SB.toon(0xffe9b1, { emissive: 0xffbe63, emissiveIntensity: 0.35 });
    var coral = SB.toon(0xff78a8, { emissive: 0x7a2545, emissiveIntensity: 0.16 });

    // 星星本体
    var star = part(g, SB.starShape(0.30, 0.135, 5, 0.095, 0.018), gold, { cast: false, outline: 1.055 });
    // 星心
    var core = part(g, SB.starShape(0.105, 0.045, 4, 0.05, 0.01), gold2, { pos: [0, 0, 0.08], cast: false });
    // 小铃铛
    part(g, new THREE.SphereGeometry(0.125, 14, 10), gold, { pos: [0, -0.35, 0], scale: [1, 0.96, 1], outline: 1.06, cast: false });
    part(g, new THREE.TorusGeometry(0.115, 0.02, 6, 16), gold2, { pos: [0, -0.34, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    part(g, new THREE.CylinderGeometry(0.036, 0.05, 0.14, 8), gold2, { pos: [0, -0.26, 0], cast: false });
    part(g, new THREE.SphereGeometry(0.05, 8, 6), gold2, { pos: [0, -0.465, 0.05], cast: false });
    // 飘带
    part(g, new THREE.BoxGeometry(0.06, 0.34, 0.018), coral, { pos: [-0.065, -0.62, 0.0], rot: [0.06, 0, 0.26], cast: false });
    part(g, new THREE.BoxGeometry(0.06, 0.3, 0.018), coral, { pos: [0.065, -0.6, 0.0], rot: [0.06, 0, -0.24], cast: false });

    // 环绕光环
    var ringGroup = new THREE.Group();
    var ringMat = SB.basic(0xffe8ac, { transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    for (var i = 0; i < 2; i++) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.45 + i * 0.12, 0.017, 6, 36), ringMat);
      ring.rotation.x = Math.PI / 2 + (i === 0 ? 0.16 : 0.85);
      ring.rotation.y = i * 0.7;
      ringGroup.add(ring);
    }
    g.add(ringGroup);

    // 光晕与光柱
    var glow = SB.sprite(SB.tex.glow, 0xffe4a1, 2.1, 2.1, 0.48, true);
    g.add(glow);
    var beam = SB.sprite(SB.tex.beam, 0xffe2a0, 0.82, 4.8, 0.26, true);
    beam.position.y = 2.15;
    beam.visible = false;
    g.add(beam);
    // 环绕的小星
    for (var k = 0; k < 3; k++) {
      var sp = SB.sprite(SB.tex.spark, k === 0 ? 0xffffff : (k === 1 ? 0xffd2e8 : 0xffefb9), 0.28, 0.28, 0.75, true);
      var a = k * TAU / 3;
      sp.position.set(Math.cos(a) * 0.62, Math.sin(a * 1.4) * 0.36, Math.sin(a) * 0.4);
      g.add(sp);
    }

    return { group: g, star: star, core: core, ringGroup: ringGroup, glow: glow, beam: beam };
  };

  SB.buildPickup = function (type) {
    var g = new THREE.Group();
    var glow, core;
    if (type === 'heal') {
      core = new THREE.Group();
      part(core, SB.starShape(0.19, 0.085, 4, 0.075, 0.02), SB.toon(0xff8fb8, { emissive: 0xff4f93, emissiveIntensity: 0.45, flatShading: true }), { outline: 1.06, cast: false });
      part(core, new THREE.SphereGeometry(0.055, 8, 6), SB.basic(0xffe5ef), { pos: [0, 0, 0.07], cast: false });
      g.add(core);
      glow = SB.sprite(SB.tex.glow, 0xff8dc0, 1.35, 1.35, 0.5, true);
    } else {
      core = new THREE.Group();
      part(core, new THREE.SphereGeometry(0.16, 14, 12), SB.basic(0xa6f0ff), { cast: false });
      part(core, new THREE.TorusGeometry(0.23, 0.022, 6, 26), SB.basic(0xd6f7ff, { transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), { rot: [Math.PI / 2, 0, 0], cast: false });
      part(core, new THREE.TorusGeometry(0.23, 0.016, 6, 26), SB.basic(0xffe8ae, { transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), { rot: [Math.PI / 2, 0.9, 0], cast: false });
      g.add(core);
      glow = SB.sprite(SB.tex.glow, 0x8ee6ff, 1.3, 1.3, 0.55, true);
    }
    g.add(glow);
    return { group: g, core: core, glow: glow };
  };

  SB.makeBlobShadow = function (size, opacity) {
    var geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({
      map: SB.tex.shadow, transparent: true, depthWrite: false, opacity: opacity === undefined ? 0.95 : opacity,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    var m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(size || 1);
    m.renderOrder = 1;
    return m;
  };

  SB.makeGroundCircle = function (texture, size, color, opacity, additive) {
    var geo = new THREE.CircleGeometry(size, 72);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({
      map: texture, color: color === undefined ? 0xffffff : color, transparent: true,
      opacity: opacity === undefined ? 0.8 : opacity, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    var m = new THREE.Mesh(geo, mat);
    m.renderOrder = 3;
    return m;
  };

  /* =========================================================
     夜蚀女王 · 夜琉璃
     ========================================================= */
  SB.BOSS_REST = {
    armRx: -0.2, armRz: 0.75, armLx: -0.18, armLz: -0.75,
    elbowRx: -0.42, elbowLx: -0.36,
    scytheRx: 0.42, scytheRz: -0.75
  };

  SB.buildBoss = function () {
    var M = {
      pale: SB.toon(0xe8dcff),
      paleShade: SB.toon(0xd4c2f2),
      hair: SB.toon(0xd9c9ff),
      hairShade: SB.toon(0xb99ae8),
      hairTip: SB.toon(0x8a59d6),
      gown: SB.toon(0x21103f, { side: THREE.DoubleSide }),
      gown2: SB.toon(0x3a2062, { side: THREE.DoubleSide }),
      bodice: SB.toon(0x2a164d, { side: THREE.DoubleSide }),
      glove: SB.toon(0x190c2f),
      trim: SB.toon(0xff63b9, { emissive: 0x8a1d6e, emissiveIntensity: 0.3 }),
      gold: SB.toon(0xffd18a, { emissive: 0x6e421a, emissiveIntensity: 0.2 }),
      feather: SB.toon(0x150929, { flatShading: true }),
      dark: SB.toon(0x12071f, { flatShading: true }),
      blade: SB.toon(0x41206a, { emissive: 0x8a2dcc, emissiveIntensity: 0.38, flatShading: true })
    };

    var root = new THREE.Group();
    root.name = 'night-queen';
    var body = new THREE.Group();
    root.add(body);

    /* ---------- 长裙 ---------- */
    part(body, new THREE.CylinderGeometry(0.28, 1.1, 1.38, 28, 4, true), M.gown, { pos: [0, 0.74, 0], cast: true });
    part(body, new THREE.CylinderGeometry(0.25, 0.94, 1.12, 24, 2, true), M.gown2, { pos: [0, 0.78, 0], cast: false });
    part(body, new THREE.TorusGeometry(1.095, 0.036, 8, 64), M.trim, { pos: [0, 0.085, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    part(body, new THREE.TorusGeometry(0.92, 0.02, 6, 56), M.gold, { pos: [0, 0.28, 0], rot: [Math.PI / 2, 0, 0], cast: false });

    // 裙摆尖刺
    for (var sp = 0; sp < 14; sp++) {
      var sa = sp / 14 * TAU;
      var sg = new THREE.Group();
      sg.rotation.y = sa;
      body.add(sg);
      part(sg, new THREE.ConeGeometry(0.125, 0.58 + (sp % 3) * 0.08, 6), sp % 2 === 0 ? M.gown : M.gown2, {
        pos: [0, 0.14, 1.02], rot: [Math.PI - 0.22, 0, 0], outline: 1.05, cast: false
      });
      if (sp % 2 === 0) {
        part(sg, new THREE.SphereGeometry(0.055, 6, 5), SB.basic(0xff78d8), {
          pos: [0, 0.44, 1.02], cast: false
        });
      }
    }
    // 裙面星屑
    for (var st = 0; st < 16; st++) {
      var sta = (st / 16) * TAU + 0.1;
      var sr = 0.55 + (st % 4) * 0.14;
      var sy = 0.38 + (st % 5) * 0.19;
      var tw = SB.sprite(SB.tex.spark, st % 3 === 0 ? 0xffe3ad : (st % 3 === 1 ? 0xff82da : 0xc5a2ff), 0.19 + (st % 2) * 0.05, 0.19 + (st % 2) * 0.05, 0.75, true);
      tw.position.set(Math.sin(sta) * sr, sy, Math.cos(sta) * sr);
      body.add(tw);
    }

    /* ---------- 腰封与上身 ---------- */
    part(body, new THREE.TorusGeometry(0.288, 0.055, 8, 44), M.gold, { pos: [0, 1.4, 0], rot: [Math.PI / 2, 0, 0], outline: 1.03 });
    var profile = [
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.265, 0.12), new THREE.Vector2(0.32, 0.26),
      new THREE.Vector2(0.345, 0.38), new THREE.Vector2(0.27, 0.49),
      new THREE.Vector2(0.135, 0.56), new THREE.Vector2(0.0, 0.56)
    ];
    part(body, new THREE.LatheGeometry(profile, 22), M.bodice, { pos: [0, 1.36, 0], scale: [1, 1, 0.74], outline: 1.03 });
    // 胸口宝石与项链
    part(body, SB.starShape(0.085, 0.037, 4, 0.04, 0.01), M.gold, { pos: [0, 1.79, 0.238], cast: false, outline: 1.08 });
    part(body, new THREE.SphereGeometry(0.055, 10, 8), SB.basic(0xff6fd6), { pos: [0, 1.79, 0.282], cast: false });
    for (var cc = -2; cc <= 2; cc++) {
      if (cc === 0) continue;
      part(body, new THREE.SphereGeometry(0.025, 6, 5), M.gold, {
        pos: [cc * 0.07, 1.84 - Math.abs(cc) * 0.018, 0.21 + (2 - Math.abs(cc)) * 0.006], cast: false
      });
    }
    // 肩部黑羽领
    for (var f = 0; f < 11; f++) {
      var fa = f / 11 * TAU;
      var fg = new THREE.Group();
      fg.rotation.y = fa;
      body.add(fg);
      part(fg, new THREE.ConeGeometry(0.095 + (f % 2) * 0.02, 0.28 + (f % 3) * 0.06, 6), f % 2 === 0 ? M.feather : M.gown2, {
        pos: [0, 1.86, 0.23], rot: [0.46, 0, (f % 2 === 0 ? 0.1 : -0.12)], outline: 1.07, cast: false
      });
    }
    [-1, 1].forEach(function (s) {
      part(body, new THREE.SphereGeometry(0.14, 12, 10), M.feather, {
        pos: [s * 0.35, 1.79, 0], scale: [1.05, 0.9, 1.0], outline: 1.055
      });
    });
    // 颈
    part(body, new THREE.CylinderGeometry(0.068, 0.085, 0.2, 12), M.paleShade, { pos: [0, 1.97, 0], cast: false });

    /* ---------- 头部 ---------- */
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 2.22, 0);
    body.add(headGroup);
    part(headGroup, new THREE.SphereGeometry(0.29, 28, 22), M.pale, { scale: [1, 1.02, 0.97], outline: 1.035 });
    var faceMat = new THREE.MeshBasicMaterial({ map: SB.tex.faceBoss, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), faceMat);
    face.position.set(0, -0.025, 0.2865); face.renderOrder = 2;
    headGroup.add(face);
    // 头发
    part(headGroup, new THREE.SphereGeometry(0.307, 24, 18, Math.PI, Math.PI), M.hairShade, { pos: [0, -0.005, -0.025], scale: [1.05, 1.04, 1.02], outline: 1.03 });
    part(headGroup, new THREE.SphereGeometry(0.31, 28, 18, 0, TAU, 0, Math.PI * 0.4), M.hair, { pos: [0, 0.005, 0], scale: [1.025, 1.0, 1.025], outline: 1.028 });
    var bangs = [
      { x: -0.21, y: 0.13, z: 0.228, rot: 0.26, s: 0.95 },
      { x: -0.105, y: 0.148, z: 0.252, rot: 0.11, s: 1.06 },
      { x: 0.0, y: 0.148, z: 0.262, rot: -0.02, s: 1.12 },
      { x: 0.107, y: 0.148, z: 0.252, rot: -0.12, s: 1.04 },
      { x: 0.21, y: 0.13, z: 0.228, rot: -0.27, s: 0.92 }
    ];
    for (var b = 0; b < bangs.length; b++) {
      var bd = bangs[b];
      part(headGroup, new THREE.SphereGeometry(0.07, 10, 8), M.hair, {
        pos: [bd.x, bd.y, bd.z], rot: [0.16, 0, bd.rot], scale: [0.8 * bd.s, 1.3, 0.44], outline: 1.04
      });
      part(headGroup, new THREE.SphereGeometry(0.035, 8, 6), M.hairTip, {
        pos: [bd.x + bd.rot * 0.11, bd.y - 0.085 * bd.s, bd.z + 0.012], rot: [0.16, 0, bd.rot], scale: [0.72 * bd.s, 0.85, 0.44], cast: false
      });
    }
    [-1, 1].forEach(function (sd) {
      var lg = new THREE.Group();
      lg.position.set(sd * 0.27, 0.05, 0.075); lg.rotation.z = sd * 0.08;
      headGroup.add(lg);
      part(lg, new THREE.SphereGeometry(0.06, 10, 8), M.hair, { pos: [0, -0.12, 0], scale: [0.8, 2.0, 0.7], outline: 1.045 });
      part(lg, new THREE.ConeGeometry(0.055, 0.32, 8), M.hair, { pos: [0, -0.42, 0], rot: [Math.PI, 0, 0], scale: [0.8, 1, 0.68], outline: 1.045 });
      part(lg, new THREE.ConeGeometry(0.03, 0.18, 8), M.hairTip, { pos: [0, -0.6, 0], rot: [Math.PI, 0, 0], scale: [0.8, 1, 0.68], cast: false });
    });
    // 双马尾
    var bossTailDefs = [
      [0.18, 0.10, 0.0, 0.12, 0.15, 0.105],
      [0.34, 0.01, -0.03, 0.16, 0.2, 0.13],
      [0.53, -0.19, -0.06, 0.17, 0.22, 0.14],
      [0.67, -0.45, -0.08, 0.155, 0.22, 0.13],
      [0.72, -0.72, -0.1, 0.135, 0.21, 0.115],
      [0.66, -0.97, -0.1, 0.11, 0.2, 0.1],
      [0.55, -1.2, -0.09, 0.09, 0.18, 0.085],
      [0.44, -1.4, -0.07, 0.065, 0.16, 0.065]
    ];
    function buildBossTail(side) {
      var tg = new THREE.Group();
      tg.position.set(0, 0.14, -0.08);
      headGroup.add(tg);
      part(tg, new THREE.SphereGeometry(0.07, 10, 8), M.trim, { pos: [side * 0.17, 0.06, 0.025], scale: [1.0, 0.65, 0.4], rot: [0, 0, side * 0.4], outline: 1.06 });
      for (var i = 0; i < bossTailDefs.length; i++) {
        var d = bossTailDefs[i];
        var mat = i >= 6 ? M.hairTip : (i >= 4 ? M.hairShade : M.hair);
        part(tg, new THREE.SphereGeometry(1, 12, 10), mat, {
          pos: [side * d[0], d[1], d[2]], scale: [d[3], d[4], d[5]], outline: 1.04
        });
      }
      return tg;
    }
    var tailL = buildBossTail(-1), tailR = buildBossTail(1);

    // 王冠
    var crown = new THREE.Group();
    headGroup.add(crown);
    part(crown, new THREE.TorusGeometry(0.265, 0.04, 8, 32), M.gold, { pos: [0, 0.225, 0], rot: [Math.PI / 2, 0, 0], outline: 1.04, cast: false });
    var crownH = [0.28, 0.4, 0.52, 0.4, 0.28];
    for (var c = 0; c < 5; c++) {
      var ca = (c - 2) * 0.4;
      part(crown, new THREE.ConeGeometry(0.065, crownH[c], 6), M.dark, {
        pos: [Math.sin(ca) * 0.25, 0.28 + crownH[c] / 2, Math.cos(ca) * 0.25],
        rot: [0.12, 0, -Math.sin(ca) * -0.25], outline: 1.07, cast: false
      });
      part(crown, new THREE.SphereGeometry(0.037, 8, 6), SB.basic(c === 2 ? 0xffe1a8 : 0xff6ed8), {
        pos: [Math.sin(ca) * 0.275, 0.28 + crownH[c] + 0.01, Math.cos(ca) * 0.275], cast: false
      });
    }
    part(crown, SB.starShape(0.085, 0.038, 4, 0.03, 0.01), M.gold, { pos: [0, 0.27, 0.3], cast: false, outline: 1.08 });

    // 耳坠
    [-1, 1].forEach(function (s) {
      part(headGroup, new THREE.SphereGeometry(0.035, 6, 5), SB.basic(0xff7ddb), { pos: [s * 0.3, -0.14, 0.08], cast: false });
      part(headGroup, new THREE.ConeGeometry(0.025, 0.14, 5), M.gold, { pos: [s * 0.3, -0.23, 0.08], rot: [Math.PI, 0, 0], cast: false });
    });

    /* ---------- 手臂 ---------- */
    function buildBossArm(side) {
      var arm = new THREE.Group();
      arm.position.set(side * 0.37, 1.79, 0);
      part(arm, new THREE.SphereGeometry(0.14, 12, 10), M.feather, { scale: [1.05, 0.9, 1], outline: 1.05 });
      part(arm, new THREE.CylinderGeometry(0.07, 0.06, 0.32, 10), M.pale, { pos: [0, -0.18, 0], outline: 1.05 });
      var elbow = new THREE.Group();
      elbow.position.set(0, -0.33, 0);
      arm.add(elbow);
      part(elbow, new THREE.CylinderGeometry(0.06, 0.045, 0.36, 10), M.glove, { pos: [0, -0.18, 0], outline: 1.055 });
      part(elbow, new THREE.ConeGeometry(0.1, 0.22, 8), M.glove, { pos: [0, -0.01, 0], rot: [Math.PI, 0, 0], scale: [1, 1, 0.9], cast: false });
      var hand = new THREE.Group();
      hand.position.set(0, -0.39, 0);
      elbow.add(hand);
      part(hand, new THREE.SphereGeometry(0.076, 10, 8), M.glove, { scale: [0.9, 1.1, 0.88], outline: 1.06 });
      for (var f = -1; f <= 1; f++) {
        part(hand, new THREE.ConeGeometry(0.022, 0.17, 5), M.glove, { pos: [f * 0.043, -0.12, 0.012], rot: [Math.PI, 0, f * 0.08], cast: false });
      }
      // 飘袖
      var sleeveShape = new THREE.Shape();
      sleeveShape.moveTo(0.0, 0.02);
      sleeveShape.bezierCurveTo(0.16, -0.02, 0.25, -0.3, 0.34, -0.92);
      sleeveShape.bezierCurveTo(0.28, -1.08, 0.12, -1.2, 0.04, -1.26);
      sleeveShape.bezierCurveTo(-0.06, -0.86, -0.15, -0.48, -0.1, -0.2);
      sleeveShape.bezierCurveTo(-0.08, -0.08, -0.04, 0.0, 0.0, 0.02);
      var sleeveGeo = new THREE.ShapeGeometry(sleeveShape, 8);
      var sleeve = new THREE.Mesh(sleeveGeo, SB.toon(0x391c63, { side: THREE.DoubleSide, transparent: true, opacity: 0.93 }));
      sleeve.position.set(0, -0.05, -0.05);
      sleeve.scale.x = side;
      sleeve.castShadow = false;
      arm.add(sleeve);
      body.add(arm);
      return { arm: arm, elbow: elbow, hand: hand, sleeve: sleeve };
    }
    var bL = buildBossArm(-1), bR = buildBossArm(1);
    var armL = bL.arm, armR = bR.arm, elbowL = bL.elbow, elbowR = bR.elbow, handL = bL.hand, handR = bR.hand;

    /* ---------- 镰刀 ---------- */
    var scythe = new THREE.Group();
    scythe.position.set(0, -0.08, 0);
    handR.add(scythe);
    part(scythe, new THREE.CylinderGeometry(0.048, 0.038, 2.35, 8), M.dark, { pos: [0, 0.58, 0], outline: 1.05 });
    part(scythe, new THREE.CylinderGeometry(0.075, 0.075, 0.1, 8), M.trim, { pos: [0, 0.0, 0], cast: false });
    part(scythe, new THREE.CylinderGeometry(0.065, 0.065, 0.12, 8), M.gold, { pos: [0, 1.62, 0], cast: false });
    part(scythe, new THREE.ConeGeometry(0.055, 0.28, 6), M.dark, { pos: [0, -0.68, 0], rot: [Math.PI, 0, 0], cast: false });
    // 镰刃
    var bladeArc = part(scythe, new THREE.TorusGeometry(0.52, 0.068, 8, 36, Math.PI * 1.2), M.blade, {
      pos: [0.28, 1.78, 0], rot: [0, 0, -0.85], cast: false, outline: 1.045
    });
    var bladeArc2 = part(scythe, new THREE.TorusGeometry(0.49, 0.022, 6, 36, Math.PI * 1.15), SB.basic(0xff79dc, { transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), {
      pos: [0.28, 1.78, 0.055], rot: [0, 0, -0.85], cast: false
    });
    // 能量球
    var scytheOrb = part(scythe, new THREE.SphereGeometry(0.12, 14, 12), SB.basic(0xff86e2), { pos: [0.0, 1.82, 0], cast: false });
    var scytheGlow = SB.sprite(SB.tex.glow, 0xff66d6, 1.8, 1.8, 0.45, true);
    scytheGlow.position.set(0, 1.82, 0.05);
    scythe.add(scytheGlow);
    // 缠绕的缎带
    part(scythe, new THREE.BoxGeometry(0.12, 0.8, 0.03), SB.toon(0x8f3a9d), { pos: [-0.1, 0.35, 0], rot: [0.1, 0, 0.18], cast: false });
    part(scythe, new THREE.BoxGeometry(0.1, 0.7, 0.025), M.trim, { pos: [0.1, 0.72, 0.03], rot: [0.1, 0, -0.14], cast: false });

    /* ---------- 与黑夜融为一体的翅膀 ---------- */
    var wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.12);
    wingShape.bezierCurveTo(0.45, 0.62, 1.05, 0.95, 1.75, 0.85);
    wingShape.bezierCurveTo(1.45, 0.58, 1.36, 0.32, 1.66, 0.04);
    wingShape.bezierCurveTo(1.22, 0.22, 0.96, 0.12, 0.72, -0.22);
    wingShape.bezierCurveTo(0.52, -0.02, 0.3, 0.02, 0.06, -0.16);
    wingShape.closePath();
    var wingGeo = new THREE.ShapeGeometry(wingShape, 10);
    var wingMat = SB.toon(0x32124e, { side: THREE.DoubleSide, transparent: true, opacity: 0.94, emissive: 0x6a1a9a, emissiveIntensity: 0.12 });
    var edgeMat = new THREE.LineBasicMaterial({ color: 0xff78d4, transparent: true, opacity: 0.7 });
    function buildWing(side) {
      var wg = new THREE.Group();
      wg.position.set(side * 0.2, 1.76, -0.18);
      var mesh = new THREE.Mesh(wingGeo, wingMat);
      mesh.scale.x = side;
      mesh.castShadow = false;
      wg.add(mesh);
      var edges = new THREE.LineSegments(new THREE.EdgesGeometry(wingGeo), edgeMat);
      edges.scale.x = side;
      wg.add(edges);
      body.add(wg);
      return wg;
    }
    var wingL = buildWing(-1), wingR = buildWing(1);
    // 腰部垂落的暗色飘带
    [-1, 1].forEach(function (s) {
      var ribbon = part(body, new THREE.BoxGeometry(0.075, 1.1, 0.025), SB.toon(0x431f70, { side: THREE.DoubleSide }), {
        pos: [s * 0.38, 0.88, -0.24], rot: [0.22, 0, s * 0.28], cast: false
      });
    });

    /* ---------- 氛围光 ---------- */
    var aura = SB.sprite(SB.tex.glow, 0x7f36ff, 4.6, 4.6, 0.2, true);
    aura.position.set(0, 1.15, -0.45);
    body.add(aura);
    var hitGlow = SB.sprite(SB.tex.glow, 0xff8cff, 2.0, 2.0, 0.0, true);
    hitGlow.position.set(0, 1.65, 0.48);
    body.add(hitGlow);

    // 默认姿势
    armL.rotation.set(SB.BOSS_REST.armLx, 0, SB.BOSS_REST.armLz);
    armR.rotation.set(SB.BOSS_REST.armRx, 0, SB.BOSS_REST.armRz);
    elbowL.rotation.x = SB.BOSS_REST.elbowLx;
    elbowR.rotation.x = SB.BOSS_REST.elbowRx;
    scythe.rotation.set(SB.BOSS_REST.scytheRx, 0, SB.BOSS_REST.scytheRz);
    wingL.rotation.set(0.05, 0.12, -0.16);
    wingR.rotation.set(0.05, -0.12, 0.16);

    root.traverse(function (o) {
      if (o.isMesh) {
        if (o.material && o.material.transparent) o.castShadow = false;
        if (o.material === SB.outlineMat) o.castShadow = false;
      }
    });

    return {
      root: root, body: body, head: headGroup, face: face, faceMat: faceMat,
      armL: armL, armR: armR, elbowL: elbowL, elbowR: elbowR, handL: handL, handR: handR,
      tailL: tailL, tailR: tailR, crown: crown, scythe: scythe, scytheOrb: scytheOrb,
      scytheGlow: scytheGlow, wingL: wingL, wingR: wingR, aura: aura, hitGlow: hitGlow,
      bladeArc: bladeArc, bladeArc2: bladeArc2
    };
  };

})();
