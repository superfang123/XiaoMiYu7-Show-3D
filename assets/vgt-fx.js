/* =============================================================================
 *  Xiaomi Vision GT 专属特效层
 *  1. 雷达页点阵 / 进入动画后的雷达网，全部由 VGT 网格采样生成
 *  2. 风阻页流线、进入动画后的蓝色数字框架，按 VGT 包围盒生成
 *  3. 与车型/场景/动画状态联动，VGT 模式下隐藏 SU7 复用的原特效
 * ============================================================================= */
(function () {
  'use strict';

  var S = window.__SU7_POLICE;
  function ready() { return !!(S && S.Ne && S.Ct && S.viewer && S.Ne.ut_car_body_t_gm); }
  if (!ready()) {
    var tries = 0;
    var wait = setInterval(function () {
      S = window.__SU7_POLICE;
      if (ready() || ++tries > 400) {
        clearInterval(wait);
        if (ready()) boot();
        else window.__VGT_FX_STATUS = { error: 'app not ready' };
      }
    }, 100);
    return;
  }
  boot();

  function boot() {
    var Ne = S.Ne, Ct = S.Ct, viewer = S.viewer;
    var root = null;

    var model = 'su7';
    var state = 0;
    var fx = false;
    var built = false;

    var groups = {};
    var base = {};
    var dimLabels = null;
    var dimAnchors = null;
    var dimLayer = null;
    var wheelPivots = [];
    var tirePivots = [];
    var vgtFrameRings = [];
    var sizeLabels = null;
    var curvFixed = false;
    var curvTex = null;
    var anim = { t: 0, mats: [], rings: [], windTex: null };

    var V3, M4, Q, GeoCls, AttrCls, MeshCls, GrpCls, InstCls, MatCls, ColorCls, TexCls;
    var standardMat = null;
    var dotGeo = null;
    var bbox = null;
    var dims = null;

    function log() {
      try { console.log.apply(console, ['[vgt-fx]'].concat([].slice.call(arguments))); } catch (e) {}
    }

    function findCtor() {
      var sample = null;
      root.traverse(function (o) {
        if (!sample && o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) sample = o;
        if (!standardMat && o.isMesh && o.material && o.material.isMeshStandardMaterial) standardMat = o.material;
      });
      if (!sample) return false;
      V3 = root.position.constructor;
      M4 = root.matrixWorld.constructor;
      Q = root.quaternion.constructor;
      GeoCls = sample.geometry.constructor;
      AttrCls = sample.geometry.attributes.position.constructor;
      MeshCls = sample.constructor;
      GrpCls = root.constructor;
      MatCls = standardMat ? standardMat.constructor : sample.material.constructor;
      ColorCls = standardMat ? standardMat.color.constructor : null;
      TexCls = Ne.ut_car_body_t_gm && Ne.ut_car_body_t_gm.value ? Ne.ut_car_body_t_gm.value.constructor : null;

      if (!InstCls && base.radarDots) InstCls = base.radarDots.constructor;
      if (!base.radarDots || !InstCls) {
        viewer.scene.traverse(function (o) {
          if (o.isInstancedMesh && o.material && o.material.isShaderMaterial && o.count < 200) {
            if (!InstCls) InstCls = o.constructor;
            if (!base.radarDots) base.radarDots = o;
          }
        });
      }
      return !!GeoCls && !!AttrCls && !!InstCls && !!TexCls;
    }

    function sampleCar() {
      root.updateWorldMatrix(true, true);
      var inv = new M4().copy(root.matrixWorld).invert();
      var v = new V3();
      var pts = [];
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];

      root.traverse(function (o) {
        if (!o.isMesh) return;
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position) return;
        var pos = g.attributes.position;
        var nor = g.attributes.normal;
        var count = pos.count;
        var stride = Math.max(1, Math.floor(count / 2600));
        var nv = new V3();
        for (var i = 0; i < count; i += stride) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
          if (nor) {
            nv.fromBufferAttribute(nor, i).transformDirection(o.matrixWorld).normalize();
          } else {
            nv.set(0, 1, 0);
          }
          v.x += nv.x * 0.045; v.y += nv.y * 0.045; v.z += nv.z * 0.045;
          pts.push(v.x, v.y, v.z);
          if (v.x < mn[0]) mn[0] = v.x; if (v.y < mn[1]) mn[1] = v.y; if (v.z < mn[2]) mn[2] = v.z;
          if (v.x > mx[0]) mx[0] = v.x; if (v.y > mx[1]) mx[1] = v.y; if (v.z > mx[2]) mx[2] = v.z;
        }
      });

      bbox = { min: mn, max: mx, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] };
      dims = {
        L: bbox.size[0],
        H: bbox.size[1],
        W: bbox.size[2],
        x0: mn[0], x1: mx[0],
        y0: mn[1], y1: mx[1],
        z0: mn[2], z1: mx[2],
        cx: (mn[0] + mx[0]) * 0.5,
        cz: (mn[2] + mx[2]) * 0.5
      };
      return pts;
    }

    function sampleEdges() {
      root.updateWorldMatrix(true, true);
      var inv = new M4().copy(root.matrixWorld).invert();
      var out = [];
      var va = new V3(), vb = new V3();
      root.traverse(function (o) {
        if (!o.isMesh) return;
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position) return;
        var pos = g.attributes.position, idx = g.index;
        var tri = idx ? idx.count / 3 : pos.count / 3;
        var step = Math.max(1, Math.floor(tri / 260));
        for (var t = 0; t < tri; t += step) {
          var ia = idx ? idx.getX(t * 3) : t * 3;
          var ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          var ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          var ids = [ia, ib, ic];
          for (var e = 0; e < 3; e++) {
            va.fromBufferAttribute(pos, ids[e]);
            vb.fromBufferAttribute(pos, ids[(e + 1) % 3]);
            for (var k = 0; k < 2; k++) {
              var q = va.clone().lerp(vb, (k + 0.5) / 2);
              q.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
              out.push(q.x, q.y, q.z);
            }
          }
        }
      });
      return out;
    }

    function dotMaterial(hex, opacity, sizePulse) {
      var m = standardMat.clone();
      if (m.color) m.color.setHex(0x000000);
      if (m.emissive && ColorCls) {
        m.emissive.setHex(hex);
        m.emissiveIntensity = 2.6;
      }
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = false;
      m.blending = 2;
      m.toneMapped = false;
      m.side = 2;
      if ('metalness' in m) m.metalness = 0;
      if ('roughness' in m) m.roughness = 1;
      m.userData = { baseOpacity: opacity, pulse: sizePulse || 0 };
      anim.mats.push(m);
      return m;
    }

    function makeOcta() {
      var g = new GeoCls();
      var p = new Float32Array([
        1, 0, 0, -1, 0, 0, 0, 1, 0,
        0, -1, 0, 0, 0, 1, 0, 0, -1
      ]);
      var idx = new Uint16Array([
        0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0,
        4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5
      ]);
      g.setAttribute('position', new AttrCls(p, 3));
      g.setIndex(new AttrCls(idx, 1));
      if (g.computeVertexNormals) g.computeVertexNormals();
      return g;
    }

    function makeDots(pts, hex, opacity, sizeMin, sizeMax, count, glow) {
      var total = pts.length / 3;
      var n = Math.min(count, total);
      var step = Math.max(1, Math.floor(total / n));
      var mat = dotMaterial(hex, opacity, 0);
      if (glow !== undefined) mat.emissiveIntensity = glow;
      var mesh = new InstCls(dotGeo, mat, n);
      var m = new M4(), pos = new V3(), quat = new Q(), scl = new V3();
      var k = 0;
      for (var i = 0; i < total && k < n; i += step) {
        pos.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
        quat.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        var s = sizeMin + Math.random() * (sizeMax - sizeMin);
        scl.set(s, s, s);
        m.compose(pos, quat, scl);
        mesh.setMatrixAt(k++, m);
      }
      mesh.count = k;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      return mesh;
    }

    function makeGlowMaterial(hex, opacity) {
      var m = standardMat.clone();
      if (m.color) m.color.setHex(0xffffff);
      if (m.emissive && ColorCls) {
        m.emissive.setHex(hex);
        m.emissiveIntensity = 1.9;
      }
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = false;
      m.blending = 2;
      m.toneMapped = false;
      m.side = 2;
      if ('metalness' in m) m.metalness = 0;
      if ('roughness' in m) m.roughness = 1;
      m.userData = { baseOpacity: opacity, pulse: 0 };
      anim.mats.push(m);
      return m;
    }

    function makeDashTexture() {
      if (!TexCls) return null;
      var c = document.createElement('canvas');
      c.width = 256; c.height = 8;
      var g = c.getContext('2d');
      g.clearRect(0, 0, 256, 8);
      var grad = g.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0.00, 'rgba(255,255,255,0)');
      grad.addColorStop(0.16, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.42, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.58, 'rgba(255,255,255,0.18)');
      grad.addColorStop(0.74, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.92, 'rgba(255,255,255,0.25)');
      grad.addColorStop(1.00, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 8);
      var t = new TexCls(c);
      t.wrapS = t.wrapT = 1000;
      t.needsUpdate = true;
      if ('colorSpace' in t && Ne.ut_car_body_t_gm && Ne.ut_car_body_t_gm.value) {
        t.colorSpace = Ne.ut_car_body_t_gm.value.colorSpace;
      }
      return t;
    }

    function ribbonGeometry(curve, width) {
      var P = [], UV = [], I = [];
      var n = curve.length;
      var up = new V3(0, 1, 0);
      var tan = new V3(), side = new V3(), a = new V3(), b = new V3();
      for (var i = 0; i < n; i++) {
        var p = curve[i];
        if (i < n - 1) tan.set(curve[i + 1][0] - p[0], curve[i + 1][1] - p[1], curve[i + 1][2] - p[2]);
        else tan.set(p[0] - curve[i - 1][0], p[1] - curve[i - 1][1], p[2] - curve[i - 1][2]);
        if (tan.lengthSq() < 1e-9) tan.set(1, 0, 0);
        tan.normalize();
        side.copy(tan).cross(up);
        if (side.lengthSq() < 1e-6) side.set(0, 0, 1);
        side.normalize();
        var w = width * (0.35 + 0.65 * Math.sin(Math.PI * i / (n - 1)));
        a.set(p[0], p[1], p[2]).addScaledVector(side, w);
        b.set(p[0], p[1], p[2]).addScaledVector(side, -w);
        P.push(a.x, a.y, a.z, b.x, b.y, b.z);
        var u = i / (n - 1);
        UV.push(u, 0, u, 1);
        if (i < n - 1) {
          var r = i * 2;
          I.push(r, r + 1, r + 2, r + 2, r + 1, r + 3);
        }
      }
      var g = new GeoCls();
      g.setAttribute('position', new AttrCls(new Float32Array(P), 3));
      g.setAttribute('uv', new AttrCls(new Float32Array(UV), 2));
      g.setIndex(new AttrCls(new Uint32Array(I), 1));
      if (g.computeVertexNormals) g.computeVertexNormals();
      return g;
    }

    function curvePts(ctrl, segs) {
      var out = [];
      for (var i = 0; i < ctrl.length - 1; i++) {
        var p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
        for (var s = 0; s < segs; s++) {
          var t = s / segs, t2 = t * t, t3 = t2 * t;
          var x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          var y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          var z = 0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
          out.push([x, y, z]);
        }
      }
      out.push(ctrl[ctrl.length - 1].slice());
      return out;
    }

    function buildWindLines() {
      var g = new GrpCls();
      var tex = makeDashTexture();
      anim.windTex = tex;
      var mat = makeGlowMaterial(0xffffff, 0.0);
      if (tex) { mat.map = tex; mat.emissiveMap = tex; }

      var L = dims.L, H = dims.H, W = dims.W;
      var x0 = dims.x0, x1 = dims.x1, cx = dims.cx;

      // 车顶上方的主气流：中间高、两侧低，全部在车身外表面之上
      for (var i = 0; i < 9; i++) {
        var zf = (i / 8) * 2 - 1;
        var z = zf * W * 0.26;
        var topY = H * (1.16 - 0.22 * zf * zf) + 0.06;
        var ctrl = [
          [x1 + 1.05, H * (0.66 + 0.14 * (1 - Math.abs(zf))), z * 1.18],
          [x1 + 0.30, H * (0.78 + 0.12 * (1 - Math.abs(zf))), z * 1.06],
          [cx + 0.55, topY, z],
          [cx - 0.45, topY * (0.99 - 0.05 * Math.abs(zf)), z],
          [x0 - 0.05, H * (0.72 + 0.12 * (1 - Math.abs(zf))), z * 1.04],
          [x0 - 0.95, H * (0.42 + 0.12 * (1 - Math.abs(zf))), z * 1.12]
        ];
        var mesh = new MeshCls(ribbonGeometry(curvePts(ctrl, 18), 0.016 + 0.008 * (1 - Math.abs(zf))), mat);
        mesh.frustumCulled = false;
        g.add(mesh);
      }

      // 车身两侧外沿的贴面气流
      for (var side = -1; side <= 1; side += 2) {
        for (var k = 0; k < 2; k++) {
          var zz = side * (W * 0.5 + 0.06 + k * 0.05);
          var yy = H * (0.34 + k * 0.34);
          var c2 = [
            [x1 + 0.85, 0.20, zz * 0.96],
            [x1 + 0.15, H * 0.45, zz],
            [cx + 0.45, yy, zz],
            [x0 - 0.05, H * 0.40, zz],
            [x0 - 0.80, 0.18, zz * 1.02]
          ];
          var m2 = new MeshCls(ribbonGeometry(curvePts(c2, 16), 0.012), mat);
          m2.frustumCulled = false;
          g.add(m2);
        }
      }

      // 车底低位流线
      for (var b = 0; b < 3; b++) {
        var zb = ((b / 2) * 2 - 1) * W * 0.14;
        var c3 = [
          [x1 + 0.70, 0.055, zb],
          [x1 + 0.05, 0.05, zb],
          [cx, 0.05, zb],
          [x0 - 0.05, 0.055, zb],
          [x0 - 0.70, 0.06, zb]
        ];
        var m3 = new MeshCls(ribbonGeometry(curvePts(c3, 14), 0.009), mat);
        m3.frustumCulled = false;
        g.add(m3);
      }
      g.userData.mat = mat;
      g.userData.baseOpacity = 0.62;
      g.userData.target = 0;
      g.visible = false;
      return g;
    }

    function ringGeometry(radius, width, segments) {
      var P = [], I = [];
      var step = Math.PI * 2 / segments;
      for (var i = 0; i < segments; i++) {
        if (i % 6 === 5) continue;
        var a0 = i * step, a1 = a0 + step * 0.82;
        for (var j = 0; j <= 4; j++) {
          var a = a0 + (a1 - a0) * (j / 4);
          var ca = Math.cos(a), sa = Math.sin(a);
          var r0 = radius - width, r1 = radius + width;
          P.push(ca * r0, 0, sa * r0, ca * r1, 0, sa * r1);
          if (j < 4) {
            var b = (i * 5 + j) * 2;
            I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
          }
        }
      }
      var g = new GeoCls();
      g.setAttribute('position', new AttrCls(new Float32Array(P), 3));
      g.setIndex(new AttrCls(new Uint32Array(I), 1));
      if (g.computeVertexNormals) g.computeVertexNormals();
      return g;
    }

    function labelEl(text) {
      var el = document.createElement('span');
      el.textContent = text;
      el.style.position = 'absolute';
      el.style.transform = 'translate(-50%,-50%)';
      el.style.color = '#ffffff';
      el.style.font = '600 12px/1.2 "Microsoft YaHei","PingFang SC",sans-serif';
      el.style.letterSpacing = '0.04em';
      el.style.textShadow = '0 1px 4px rgba(0,0,0,.9)';
      el.style.whiteSpace = 'nowrap';
      return el;
    }

    function buildDim() {
      var g = new GrpCls();
      var mat = makeGlowMaterial(0xffffff, 0.55);
      var L = dims.L, W = dims.W, H = dims.H, cx = dims.cx;

      function line(a, b, w) {
        var m = new MeshCls(ribbonGeometry([a, b], w || 0.006), mat);
        m.frustumCulled = false;
        g.add(m);
      }
      // 车长线：车侧下沿
      line([dims.x0 - 0.10, 0.035, W * 0.5 + 0.10], [dims.x1 + 0.10, 0.035, W * 0.5 + 0.10], 0.005);
      // 车宽线：车头前缘
      line([dims.x1 + 0.10, 0.035, dims.z0 - 0.10], [dims.x1 + 0.10, 0.035, dims.z1 + 0.10], 0.005);
      // 车高线：车尾侧面竖线
      line([dims.x0 - 0.10, 0.03, W * 0.5 + 0.10], [dims.x0 - 0.10, H + 0.04, W * 0.5 + 0.10], 0.005);

      dimAnchors = {
        height: [dims.x0 - 0.12, H * 0.55, W * 0.5 + 0.12],
        length: [cx + L * 0.06, 0.10, W * 0.5 + 0.20],
        weight: [cx - L * 0.20, 0.10, W * 0.5 + 0.20],
        width: [dims.x1 - 0.15, 0.10, W * 0.5 + 0.32]
      };

      dimLayer = document.createElement('div');
      dimLayer.id = 'vgt-dim-layer';
      window.__VGT_DIM = dimLayer;
      dimLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden;';
      dimLabels = {
        height: labelEl('1071mm'),
        length: labelEl('4734mm'),
        weight: labelEl('1969kg'),
        width: labelEl('2077mm')
      };
      for (var k in dimLabels) dimLayer.appendChild(dimLabels[k]);
      document.body.appendChild(dimLayer);

      g.visible = false;
      return g;
    }

    function updateDim() {
      if (!dimLayer) return;
      var show = false && model === 'vgt' && state === 3 && root;
      dimLayer.style.display = show ? 'block' : 'none';
      if (!show) return;
      var cam = viewer.camera;
      var w = window.innerWidth, h = window.innerHeight;
      var v = new V3();
      for (var k in dimAnchors) {
        var a = dimAnchors[k];
        v.set(a[0], a[1], a[2]).applyMatrix4(root.matrixWorld).project(cam);
        var el = dimLabels[k];
        if (v.z > 1) { el.style.display = 'none'; continue; }
        el.style.display = 'block';
        var x = (v.x * 0.5 + 0.5) * w;
        var y = (-v.y * 0.5 + 0.5) * h;
        x = Math.max(46, Math.min(w - 46, x));
        y = Math.max(24, Math.min(h - 24, y));
        el.style.left = x.toFixed(1) + 'px';
        el.style.top = y.toFixed(1) + 'px';
      }
    }

    function buildRadarNet() {
      var g = new GrpCls();
      var ringMat = makeGlowMaterial(0x6fe6ff, 0.42);
      var radiusBase = Math.max(dims.L, dims.W) * 0.55;
      for (var i = 0; i < 12; i++) {
        var r = radiusBase + i * dims.L * 0.17;
        var mesh = new MeshCls(ringGeometry(r, 0.012 + i * 0.0015, 150), ringMat.clone());
        mesh.position.y = 0.02 + i * 0.003;
        mesh.frustumCulled = false;
        mesh.userData.phase = i * 0.55;
        mesh.userData.baseR = r;
        g.add(mesh);
        anim.rings.push(mesh);
      }

      var arcMat = makeGlowMaterial(0x7ae8ff, 0.55);
      for (var a = 0; a < 9; a++) {
        var x = dims.x0 + dims.L * (0.12 + a * 0.095);
        var ctrl = [];
        for (var s = 0; s <= 6; s++) {
          var zf = s / 6 * 2 - 1;
          var z = zf * (dims.W * 0.62);
          var y = dims.H * (0.36 + 0.70 * Math.pow(Math.max(0, 1 - Math.abs(zf)), 1.5));
          ctrl.push([x, y + 0.05, z]);
        }
        var mesh2 = new MeshCls(ribbonGeometry(curvePts(ctrl, 12), 0.009), arcMat);
        mesh2.frustumCulled = false;
        g.add(mesh2);
      }
      g.visible = false;
      return g;
    }

    function buildWheelSpin() {
      if (wheelPivots.length) return;
      root.updateWorldMatrix(true, true);
      var inv = new M4().copy(root.matrixWorld).invert();
      var tmpM = new M4().multiplyMatrices(inv, root.matrixWorld);
      var v = new V3(), n = new V3();
      var tireMeshes = [];
      root.traverse(function (o) {
        if (o.isMesh && /tire/i.test(o.name || '')) tireMeshes.push(o);
      });
      for (var mi = 0; mi < tireMeshes.length; mi++) {
        var mesh = tireMeshes[mi];
        var geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index;
        if (!pos) continue;
        var count = idx ? idx.count : pos.count;
        var mWorld = new M4().multiplyMatrices(inv, mesh.matrixWorld);
        var buckets = [{ p: [], n: [], u: [], c: [0, 0, 0], cnt: 0 }, { p: [], n: [], u: [], c: [0, 0, 0], cnt: 0 }, { p: [], n: [], u: [], c: [0, 0, 0], cnt: 0 }, { p: [], n: [], u: [], c: [0, 0, 0], cnt: 0 }];
        var rows = [];
        for (var t = 0; t < count; t += 3) {
          var ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
          var cx = 0, cz = 0;
          for (var k = 0; k < 3; k++) {
            v.fromBufferAttribute(pos, k === 0 ? ia : (k === 1 ? ib : ic)).applyMatrix4(mWorld);
            cx += v.x; cz += v.z;
          }
          cx /= 3; cz /= 3;
          var qi = (cx >= 0 ? 1 : 0) + (cz >= 0 ? 2 : 0);
          var rowsFor = { ia: ia, ib: ib, ic: ic };
          var pts = [];
          for (var q = 0; q < 3; q++) {
            v.fromBufferAttribute(pos, q === 0 ? ia : (q === 1 ? ib : ic)).applyMatrix4(mWorld);
            pts.push([v.x, v.y, v.z]);
          }
          var bucket = buckets[qi];
          bucket.p.push(pts[0][0], pts[0][1], pts[0][2], pts[1][0], pts[1][1], pts[1][2], pts[2][0], pts[2][1], pts[2][2]);
          for (var q2 = 0; q2 < 3; q2++) bucket.c[0] += pts[q2][0], bucket.c[1] += pts[q2][1], bucket.c[2] += pts[q2][2];
          bucket.cnt += 3;
          if (nor) {
            for (var q3 = 0; q3 < 3; q3++) {
              n.fromBufferAttribute(nor, q3 === 0 ? ia : (q3 === 1 ? ib : ic)).transformDirection(mesh.matrixWorld).normalize();
              bucket.n.push(n.x, n.y, n.z);
            }
          }
          if (uv) {
            bucket.u.push(uv.getX(ia), uv.getY(ia), uv.getX(ib), uv.getY(ib), uv.getX(ic), uv.getY(ic));
          }
        }
        for (var b = 0; b < 4; b++) {
          var bk = buckets[b];
          if (!bk.cnt) continue;
          var center = [bk.c[0] / bk.cnt, bk.c[1] / bk.cnt, bk.c[2] / bk.cnt];
          var gp = [], gn = [];
          for (var i = 0; i < bk.p.length; i += 3) {
            gp.push(bk.p[i] - center[0], bk.p[i + 1] - center[1], bk.p[i + 2] - center[2]);
          }
          var g = new GeoCls();
          g.setAttribute('position', new AttrCls(new Float32Array(gp), 3));
          if (bk.n.length) g.setAttribute('normal', new AttrCls(new Float32Array(bk.n), 3));
          else if (g.computeVertexNormals) g.computeVertexNormals();
          if (bk.u.length) g.setAttribute('uv', new AttrCls(new Float32Array(bk.u), 2));
          var mm = new MeshCls(g, mesh.material);
          mm.frustumCulled = false;
          var pivot = new GrpCls();
          pivot.position.set(center[0], center[1], center[2]);
          pivot.add(mm);
          root.add(pivot);
          wheelPivots.push(pivot);
        }
        mesh.visible = false;
      }
    }

    function redDashTexture() {
      if (!TexCls) return null;
      var c = document.createElement('canvas'); c.width = 256; c.height = 8;
      var g = c.getContext('2d');
      var grad = g.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, 'rgba(255,40,60,0)');
      grad.addColorStop(0.2, 'rgba(255,50,70,0.9)');
      grad.addColorStop(0.45, 'rgba(255,80,90,0.2)');
      grad.addColorStop(0.7, 'rgba(255,40,60,0.85)');
      grad.addColorStop(1, 'rgba(255,30,50,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 8);
      var t = new TexCls(c); t.wrapS = t.wrapT = 1000; t.needsUpdate = true; return t;
    }

    function buildAeroSilk(edgePts) {
      var g = new GrpCls();
      var whiteTex = makeDashTexture();
      var redTex = redDashTexture();

      // 车身光丝粒子
      var body = makeDots(edgePts, 0xbfefff, 0.42, 0.0025, 0.0058, 7600, 1.15);
      body.frustumCulled = false;
      g.add(body);

      // 四个轮胎的旋转粒子圈
      for (var w = 0; w < wheelPivots.length; w++) {
        var c = wheelPivots[w].position;
        var pts = [];
        var n = 150;
        for (var i = 0; i < n; i++) {
          var a = (i / n) * Math.PI * 2 + Math.random() * 0.08;
          var r = 0.34 + (Math.random() - 0.5) * 0.035;
          pts.push(Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 0.03);
        }
        var ring = makeDots(pts, 0x9feaff, 0.55, 0.007, 0.014, n, 1.3);
        ring.position.set(c.x, c.y, c.z);
        ring.frustumCulled = false;
        g.add(ring);
        tirePivots.push(ring);
      }

      // 前灯光束
      var beamMat = makeGlowMaterial(0xd9fbff, 0.34);
      if (whiteTex) { beamMat.map = whiteTex; beamMat.emissiveMap = whiteTex; }
      for (var side = -1; side <= 1; side += 2) {
        var z = side * 0.55;
        var ctrl = [
          [dims.x1 + 0.02, 0.42, z],
          [dims.x1 + 0.55, 0.45, z * 1.02],
          [dims.x1 + 1.45, 0.50, z * 1.10],
          [dims.x1 + 2.35, 0.56, z * 1.18]
        ];
        var m = new MeshCls(ribbonGeometry(curvePts(ctrl, 12), 0.055), beamMat);
        m.frustumCulled = false;
        g.add(m);
      }

      // 尾灯光束 + 红色粒子
      var tailMat = makeGlowMaterial(0xff2638, 0.55);
      if (redTex) { tailMat.map = redTex; tailMat.emissiveMap = redTex; }
      for (var side2 = -1; side2 <= 1; side2 += 2) {
        var z2 = side2 * 0.46;
        var c2 = [
          [dims.x0 - 0.02, 0.52, z2],
          [dims.x0 - 0.45, 0.52, z2 * 1.03],
          [dims.x0 - 1.15, 0.50, z2 * 1.10],
          [dims.x0 - 1.75, 0.48, z2 * 1.16]
        ];
        var m2 = new MeshCls(ribbonGeometry(curvePts(c2, 10), 0.045), tailMat);
        m2.frustumCulled = false;
        g.add(m2);
      }
      var tailPts = [];
      for (var i2 = 0; i2 < 260; i2++) {
        var sgn = Math.random() > 0.5 ? 1 : -1;
        var f = Math.random();
        tailPts.push(dims.x0 - 0.05 - f * 1.7, 0.50 + (Math.random() - 0.5) * 0.16, sgn * (0.46 + (Math.random() - 0.5) * 0.14 * (0.3 + f)));
      }
      var tailDots = makeDots(tailPts, 0xff3048, 0.62, 0.006, 0.015, 260, 1.8);
      g.add(tailDots);

      g.visible = false;
      return g;
    }

    function buildVgtFrame(edgePts) {
      var g = new GrpCls();
      var body = makeDots(edgePts, 0x9fe8ff, 0.40, 0.0022, 0.0052, 5600, 1.0);
      body.frustumCulled = false;
      g.add(body);

      var ringMat = makeGlowMaterial(0x7fe4ff, 0.65);
      for (var w = 0; w < wheelPivots.length; w++) {
        var c = wheelPivots[w].position;
        var ring = new MeshCls(ringGeometry(0.355, 0.020, 190), ringMat.clone());
        ring.rotation.x = Math.PI / 2;
        ring.position.set(c.x, c.y, c.z);
        ring.frustumCulled = false;
        g.add(ring);
        vgtFrameRings.push(ring);
      }

      var front = [];
      for (var i = 0; i < 40; i++) {
        front.push(dims.x1 + 0.02, 0.40 + Math.random() * 0.12, (Math.random() - 0.5) * 1.1);
      }
      g.add(makeDots(front, 0xffb347, 0.50, 0.005, 0.010, 40, 1.2));

      var tail = [];
      for (var j = 0; j < 240; j++) {
        var f = Math.random();
        var side = Math.random() > 0.5 ? 1 : -1;
        tail.push(dims.x0 - 0.02 - f * 0.35, 0.47 + (Math.random() - 0.5) * 0.05, side * (0.48 + (Math.random() - 0.5) * 0.09));
      }
      g.add(makeDots(tail, 0xff3048, 0.65, 0.006, 0.013, 240, 1.7));

      g.visible = false;
      return g;
    }

    function build() {
      if (built || !root) return;
      window.__VGT_FX_STATUS = { phase: 'building' };
      if (!findCtor()) return;
      dotGeo = makeOcta();
      var pts = sampleCar();
      var edgePts = sampleEdges();
      buildWheelSpin();

      // 风阻风线 / 动画车身 / 雷达动画全部复用原车型资源，这里只保留雷达页点阵与尺寸标签
      groups.wind = new GrpCls(); groups.wind.visible = false;
      groups.frame = buildVgtFrame(edgePts);
      groups.frame.name = 'vgtFxFrame';
      groups.radarNet = new GrpCls(); groups.radarNet.visible = false;
      groups.radarDots = makeDots(pts, 0xffffff, 0.72, 0.010, 0.026, 320);
      groups.radarDots.visible = false;
      groups.dim = buildDim();
      groups.dim.name = 'vgtFxDim';

      groups.wind.name = 'vgtFxWind';
      groups.radarDots.name = 'vgtFxRadarDots';
      groups.frame.name = 'vgtFxFrame';
      groups.radarNet.name = 'vgtFxRadarNet';

      root.add(groups.wind);
      root.add(groups.radarDots);
      root.add(groups.frame);
      root.add(groups.dim);
      root.add(groups.radarNet);

      built = true;
      window.__VGT_WHEELS = wheelPivots;
      window.__VGT_FX_STATUS = { phase: 'built', dims: dims, groups: Object.keys(groups), dimLayer: !!dimLayer };
      log('built', { L: dims.L.toFixed(2), H: dims.H.toFixed(2), W: dims.W.toFixed(2), points: pts.length / 3 });
      sync();
    }

    function baseHide() {
      base.wind = Ne.sm_windspeed;
      base.line = Ne.sm_linecar;
      base.radar = Ne.sm_carradar;
      if (!base.radarDots) {
        viewer.scene.traverse(function (o) {
          if (o.isInstancedMesh && o.material && o.material.isShaderMaterial && o.count < 200) base.radarDots = o;
        });
      }
    }

    function enforceBase() {
      var detach = model === 'vgt';
      var list = [base.radarDots, base.line];
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (!o) continue;
        if (detach) {
          if (o.parent) {
            o.userData.__vgtParent = o.parent;
            o.parent.remove(o);
          }
        } else if (o.userData.__vgtParent && !o.parent) {
          o.userData.__vgtParent.add(o);
          delete o.userData.__vgtParent;
        }
      }
      // 尺寸标尺 / 车身扫描线 / 雷达动画：直接复用原车型资源，按 VGT 比例缩放
      var sx = detach ? 0.964 : 1, sy = detach ? 0.765 : 1, sz = detach ? 0.846 : 1;
      var scaled = [Ne.sm_size, Ne.sm_curvature, base.radar, base.wind, base.line];
      for (var k = 0; k < scaled.length; k++) {
        var q = scaled[k];
        if (!q) continue;
        if (!q.userData.__baseScale) q.userData.__baseScale = q.scale.clone();
        var bs = q.userData.__baseScale;
        q.scale.set(bs.x * sx, bs.y * sy, bs.z * sz);
      }
      if (Ne.sm_size && dims) {
        if (!sizeLabels) {
          sizeLabels = {};
          Ne.sm_size.traverse(function (o) {
            if (o.isMesh && /^Plane0/.test(o.name || '')) {
              o.userData.__origPos = o.position.clone();
              sizeLabels[o.name] = o;
            }
          });
        }
        var anchors = {
          Plane021: [dims.x0 - 0.16, dims.H * 0.62, dims.W * 0.5 + 0.02],
          Plane022: [dims.cx - 1.02, 0.32, dims.W * 0.5 + 0.05],
          Plane024: [dims.cx + 0.28, 0.10, dims.W * 0.5 + 0.14],
          Plane025: [dims.x1 - 0.28, 0.10, dims.W * 0.5 + 0.18]
        };
        for (var nm in sizeLabels) {
          var ob = sizeLabels[nm];
          if (!ob) continue;
          if (detach) {
            ob.visible = true;
            var ap = anchors[nm];
            if (ap) ob.position.set(ap[0], ap[1], ap[2]);
          } else {
            ob.position.copy(ob.userData.__origPos);
          }
        }
      }
      if (Ne.sm_curvature && !detach) {
        Ne.sm_curvature.traverse(function (o) {
          if (o.userData && o.userData.__angleY !== undefined) o.position.y = o.userData.__angleY;
          if (o.isMesh && o.material) {
            var arr = Array.isArray(o.material) ? o.material : [o.material];
            for (var q = 0; q < arr.length; q++) {
              if (arr[q] && arr[q].userData && arr[q].userData.__origMap) { arr[q].map = arr[q].userData.__origMap; arr[q].needsUpdate = true; }
            }
          }
        });
      }
      // 车身扫描线角度文字：换用 VGT 贴图并整体上移
      if (Ne.sm_curvature) {
        if (!curvFixed && TexCls) {
          var ci = new Image();
          ci.onload = function () {
            var tex = new TexCls(ci);
            tex.flipY = false;
            tex.needsUpdate = true;
            Ne.sm_curvature.traverse(function (o) {
              if (o.isMesh && o.material) {
                var arr = Array.isArray(o.material) ? o.material : [o.material];
                for (var q = 0; q < arr.length; q++) {
                  if (arr[q] && arr[q].map) { if (!arr[q].userData) arr[q].userData = {}; if (!arr[q].userData.__origMap) arr[q].userData.__origMap = arr[q].map; arr[q].map = tex; arr[q].needsUpdate = true; }
                }
              }
            });
            curvTex = tex;
          };
          ci.src = './1.0.1/texture/t_vision_gt_size.png?v=3';
          Ne.sm_curvature.traverse(function (o) {
            if (!o.isMesh || !o.geometry || !o.geometry.attributes.uv) return;
            var uv = o.geometry.attributes.uv, minx = 9;
            for (var i = 0; i < uv.count; i++) minx = Math.min(minx, uv.getX(i));
            if (minx > 0.37) { o.userData.__angleY = o.position.y; o.position.y += 0.38; }
          });
          curvFixed = true;
        }
      }
    }

    function sync() {
      if (!built) return;
      var isVgt = model === 'vgt';
      if (groups.wind) groups.wind.visible = false;
      if (groups.frame) groups.frame.visible = isVgt && state === 4 && fx;
      groups.radarDots.visible = isVgt && state === 5 && !fx;
      // 雷达动画直接复用原有车型的 sm_carradar，不再叠加自定义车面特效
      if (groups.radarNet) groups.radarNet.visible = false;
      if (groups.dim) groups.dim.visible = false;
      if (dimLayer) dimLayer.style.display = 'none';
    }

    function animate(dt) {
      if (!built) return;
      anim.t += dt;
      var t = anim.t;
      if (groups.wind && groups.wind.userData.mat) {
        var wm = groups.wind.userData.mat;
        var wt = groups.wind.userData.target || 0;
        wm.opacity += (wt - wm.opacity) * Math.min(1, dt * 3.2);
        if (wt < 0.001 && wm.opacity < 0.012) groups.wind.visible = false;
      }
      if (groups.frame.visible) {
        groups.frame.visible = true;
        if (groups.frame.material) groups.frame.material.opacity = 0.42 + 0.22 * Math.sin(t * 2.2);
      }
      if (groups.radarNet.visible) {
        for (var i = 0; i < anim.rings.length; i++) {
          var r = anim.rings[i];
          var ph = r.userData.phase;
          var s = 0.88 + 0.16 * Math.sin(t * 0.9 + ph);
          r.scale.set(s, 1, s);
          if (r.material) r.material.opacity = 0.08 + 0.26 * Math.max(0, Math.sin(t * 1.1 + ph));
        }
      }
      if (anim.windTex) anim.windTex.offset.x = (anim.windTex.offset.x - dt * 0.22) % 1;
    }

    function loop() {
      requestAnimationFrame(loop);
      var now = performance.now();
      var dt = Math.min(0.05, (now - (loop.last || now)) * 0.001);
      loop.last = now;
      enforceBase();
      if (Ne.u_car_discard && model === 'vgt') Ne.u_car_discard.value = (state === 4 && fx) ? 0 : 1;
      animate(dt);
      updateDim();
      if (model === 'vgt' && wheelPivots.length) {
        var vel = (S.carSpeedUpdate && S.carSpeedUpdate._currentVelocity) || 0;
        var ang = 0;
        if (Math.abs(vel) > 0.001) {
          ang = vel * dt / (Math.PI * 0.70) * 2 * Math.PI;
        } else if (fx) {
          // 风阻/雷达动画不推车速，也保持轮胎滚动
          ang = dt * 7.5;
        }
        var hideWheels = (state === 4 && fx);
        for (var wj = 0; wj < wheelPivots.length; wj++) wheelPivots[wj].visible = !hideWheels;
        if (ang) {
          for (var wi = 0; wi < wheelPivots.length; wi++) wheelPivots[wi].rotateZ(-ang);
          for (var ti = 0; ti < tirePivots.length; ti++) tirePivots[ti].rotateZ(-ang);
          for (var ri = 0; ri < vgtFrameRings.length; ri++) vgtFrameRings[ri].rotation.y -= ang;
        }
      }
    }

    function attach() {
      var ui = window.__SU7_UI;
      model = (ui && ui.getActiveModel) ? ui.getActiveModel() : 'su7';
      state = Ct.currentShowingState || 0;
      fx = !!Ct.isInClickEffect;
      baseHide();
      requestAnimationFrame(loop);
    }

    if (Ct && typeof Ct.on === 'function') {
      Ct.on(Ct.UPDATESHOWINGSTATE, function (st) { state = st; sync(); });
      Ct.on(Ct.CLICKEFFECT, function (on) { fx = !!on; sync(); });
      Ct.on('SWITCH_CAR_MODEL', function (m) { model = m || 'su7'; sync(); });
    }

    attach();

    var timer = setInterval(function () {
      var node = S.vgtNode;
      if (node && node !== root) {
        root = node;
        built = false;
        anim.rings.length = 0;
        anim.mats.length = 0;
        try { build(); } catch (e) { window.__VGT_FX_STATUS = { phase: 'error', error: String(e && e.stack || e) }; log('build failed', e); }
      }
      if (root && !built) {
        try { build(); } catch (e) { log('build retry failed', e); }
      }
      if (!base.radarDots) baseHide();
    }, 350);

    setTimeout(function () {
      if (!root) log('waiting for vgtNode');
    }, 4000);
  }
})();
