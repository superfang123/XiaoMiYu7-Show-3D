/* =============================================================================
 *  小米 SU7 警车皮肤 —— 精细重构版
 *  1. 车身涂装严格贴合参考图：飘带止于前大灯后上角与翼子板侧面，绝不溢出至机盖
 *  2. 贴合车身曲面的 3D 贴花（左右图三警徽 + 正向“公安”，机盖“警察 / POLICE”）
 *  3. 高质感多段式流线型警灯 + 双闪光学辉光 + 车顶玻璃与地面湿滑光效反射
 *  4. 全警灯部件及光效完全同步风阻界面的长按车身溶解隐形动画（u_car_discard）
 * ============================================================================= */
(function () {
  'use strict';

  var LOGS = [];
  window.__policeStatus = { logs: LOGS, ok: false };

  function dbg(msg) {
    LOGS.push(msg);
    console.log('[police] ' + msg);
  }

  function boot(S) {
    var Ne = S.Ne, Ct = S.Ct, b4 = S.b4, ref = S.ref;
    var PointLightCls = S.PointLight || null;

    var badgeImg = null;
    (function loadBadge() {
      try {
        var baseDir = location.pathname.replace(/[^\/]*$/, '');
        badgeImg = new Image();
        badgeImg.src = baseDir + '1.0.1/texture/t_police_badge.png?v=3';
      } catch (e) { badgeImg = null; }
    })();

    var CFG = {
      texSize: 2048,
      sideCanvasW: 4096,
      navy: [19, 29, 58],
      navyHex: '#131d3a',
      yellow: [244, 181, 24],
      barAt: 0.518 // 移至前排座椅正上方（B柱前侧车顶弧顶区域）
    };

    function makeCanvas(w, h) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    }

    function rgb(a) { return 'rgb(' + a[0] + ',' + a[1] + ',' + a[2] + ')'; }

    /* ---------------------------------------------------- 工具：Catmull-Rom 样条 */
    function evalSpline(pts, stepsPerSeg) {
      var out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[Math.max(0, i - 1)];
        var p1 = pts[i];
        var p2 = pts[i + 1];
        var p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (var s = 0; s < stepsPerSeg; s++) {
          var t = s / stepsPerSeg;
          var t2 = t * t, t3 = t2 * t;
          var x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          var y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          out.push([x, y]);
        }
      }
      out.push(pts[pts.length - 1]);
      return out;
    }

    function fillRibbon(g, topPts, botPts, color) {
      var topCurve = evalSpline(topPts, 16);
      var botCurve = evalSpline(botPts, 16);
      g.save();
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(topCurve[0][0], topCurve[0][1]);
      for (var i = 1; i < topCurve.length; i++) g.lineTo(topCurve[i][0], topCurve[i][1]);
      for (var j = botCurve.length - 1; j >= 0; j--) g.lineTo(botCurve[j][0], botCurve[j][1]);
      g.closePath();
      g.fill();
      g.restore();
    }

    /* ---------------------------------------------------- 侧面对称涂装画布 */
    function drawSideSymmetric(W, H, lm) {
      var c = makeCanvas(W, H), g = c.getContext('2d');
      var X = function (u) { return u * W; };
      var Y = function (h) { return (1 - h) * H; };

      g.clearRect(0, 0, W, H);

      var fwC = lm.fwC, fwR = lm.fwR;
      var rwC = lm.rwC, rwR = lm.rwR;
      var hlStart = lm.hlStart;

      /* 1. 主深蓝飘带：严格从大灯后上沿起笔，贴合轮眉侧翼子板（压低在机盖分缝下方），过侧风口后斜下汇入门槛 */
      var topPts = [
        [X(hlStart), Y(0.452)],
        [X(fwC - fwR * 0.96), Y(0.484)],
        [X(fwC - fwR * 0.42), Y(0.506)],
        [X(fwC + fwR * 0.18), Y(0.514)],
        [X(fwC + fwR * 0.85), Y(0.512)],
        [X(fwC + fwR * 1.48), Y(0.502)],
        [X(0.398), Y(0.480)],
        [X(0.460), Y(0.418)],
        [X(0.520), Y(0.325)],
        [X(0.576), Y(0.212)],
        [X(0.592), Y(0.168)]
      ];
      var botPts = [
        [X(hlStart + 0.006), Y(0.426)],
        [X(fwC - fwR * 0.96), Y(0.456)],
        [X(fwC - fwR * 0.42), Y(0.474)],
        [X(fwC + fwR * 0.18), Y(0.480)],
        [X(fwC + fwR * 0.85), Y(0.470)],
        [X(fwC + fwR * 1.48), Y(0.436)],
        [X(0.390), Y(0.352)],
        [X(0.442), Y(0.260)],
        [X(0.485), Y(0.175)],
        [X(0.505), Y(0.142)],
        [X(0.592), Y(0.142)]
      ];
      fillRibbon(g, topPts, botPts, rgb(CFG.navy));

      /* 2. 车门底部深蓝门槛裙边 */
      var skStart = fwC + fwR * 0.72;
      var skEnd = rwC - rwR * 0.72;
      g.save();
      g.fillStyle = rgb(CFG.navy);
      g.beginPath();
      g.moveTo(X(skStart), Y(0.0));
      g.lineTo(X(skStart), Y(0.125));
      g.quadraticCurveTo(X((skStart + skEnd) * 0.5), Y(0.158), X(skEnd), Y(0.178));
      g.lineTo(X(skEnd), Y(0.0));
      g.closePath();
      g.fill();
      g.restore();

      /* 3. 前保险杠下缘深蓝包角 */
      var fbEnd = fwC - fwR * 0.72;
      g.save();
      g.fillStyle = rgb(CFG.navy);
      g.beginPath();
      g.moveTo(X(0.0), Y(0.0));
      g.lineTo(X(0.0), Y(0.088));
      g.quadraticCurveTo(X(fbEnd * 0.55), Y(0.095), X(fbEnd), Y(0.108));
      g.lineTo(X(fbEnd), Y(0.0));
      g.closePath();
      g.fill();
      g.restore();

      /* 4. 后翼子板深蓝+明黄双色细条（紧贴后车门接缝处起笔，斜率与接缝一致，覆盖到尾灯） */
      var rqStart = rwC - rwR * 0.770;
      var rqEnd = Math.min(0.975, lm.tlEnd);
      var hTop0 = 0.594, hTop1 = 0.584;
      var hMid0 = 0.568, hMid1 = 0.560;
      var hBot0 = 0.550, hBot1 = 0.544;

      g.save();
      g.fillStyle = rgb(CFG.navy);
      g.beginPath();
      g.moveTo(X(rqStart + 0.0025), Y(hTop0));
      g.quadraticCurveTo(X((rqStart + rqEnd) * 0.5), Y(0.595), X(rqEnd), Y(hTop1));
      g.lineTo(X(rqEnd), Y(hMid1));
      g.quadraticCurveTo(X((rqStart + rqEnd) * 0.5), Y(0.570), X(rqStart + 0.0012), Y(hMid0));
      g.closePath();
      g.fill();

      g.fillStyle = rgb(CFG.yellow);
      g.beginPath();
      g.moveTo(X(rqStart + 0.0012), Y(hMid0));
      g.quadraticCurveTo(X((rqStart + rqEnd) * 0.5), Y(0.570), X(rqEnd), Y(hMid1));
      g.lineTo(X(rqEnd), Y(hBot1));
      g.quadraticCurveTo(X((rqStart + rqEnd) * 0.5), Y(0.553), X(rqStart), Y(hBot0));
      g.closePath();
      g.fill();
      g.restore();

      return c;
    }

    function sampleBilinear(arr, aw, ah, x, y) {
      if (x < 0) x = 0; else if (x > aw - 1.001) x = aw - 1.001;
      if (y < 0) y = 0; else if (y > ah - 1.001) y = ah - 1.001;
      var x0 = x | 0, y0 = y | 0;
      var x1 = x0 + 1, y1 = y0 + 1;
      var fx = x - x0, fy = y - y0;
      var w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy);
      var w01 = (1 - fx) * fy, w11 = fx * fy;
      var o00 = (y0 * aw + x0) * 4, o10 = (y0 * aw + x1) * 4;
      var o01 = (y1 * aw + x0) * 4, o11 = (y1 * aw + x1) * 4;
      return [
        arr[o00] * w00 + arr[o10] * w10 + arr[o01] * w01 + arr[o11] * w11,
        arr[o00 + 1] * w00 + arr[o10 + 1] * w10 + arr[o01 + 1] * w01 + arr[o11 + 1] * w11,
        arr[o00 + 2] * w00 + arr[o10 + 2] * w10 + arr[o01 + 2] * w01 + arr[o11 + 2] * w11,
        arr[o00 + 3] * w00 + arr[o10 + 3] * w10 + arr[o01 + 3] * w01 + arr[o11 + 3] * w11
      ];
    }

    /* ----------------------------------------- 同步车身溶解动画 (u_car_discard) */
    function applyCarDiscard(mat) {
      var origOBC = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
      mat.customProgramCacheKey = function () { return 'police_discard_v3'; };
      mat.onBeforeCompile = function (shader, renderer) {
        if (origOBC) origOBC.call(this, shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vPoliceWorldPos;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvPoliceWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vPoliceWorldPos;\nuniform float vDiscardOpacity;')
          .replace(
            '#include <clipping_planes_fragment>',
            'float mmPolice = 1.0 - (vPoliceWorldPos.x + 2.7) / 5.4;\n' +
            'if (mmPolice < (1.0 - vDiscardOpacity)) discard;\n' +
            '#include <clipping_planes_fragment>'
          )
          .replace(
            '#include <dithering_fragment>',
            '#include <dithering_fragment>\n' +
            'float pEdge = (1.0 - step(mmPolice, (1.0 - vDiscardOpacity))) * step(mmPolice, (1.0 - vDiscardOpacity) + 0.0028);\n' +
            'gl_FragColor = vec4(mix(gl_FragColor.rgb, vec3(0.5, 0.9, 1.0), pEdge), gl_FragColor.a);'
          );
        shader.uniforms.vDiscardOpacity = Ne.u_car_discard;
      };
      mat.needsUpdate = true;
      return mat;
    }

    /* ----------------------------------------- 贴合车身曲面的 3D 贴花生成器 */
    function buildSurfaceDecal(parts, opts) {
      var O = opts.O, U = opts.U, V = opts.V, N = opts.N;
      var halfW = opts.halfW, halfH = opts.halfH, maxD = opts.maxD || 0.28;
      var minDot = opts.minDot || 0.28, offset = opts.offset || 0.0016;

      function toLocal(px, py, pz) {
        var dx = px - O[0], dy = py - O[1], dz = pz - O[2];
        return [
          dx * U[0] + dy * U[1] + dz * U[2],
          dx * V[0] + dy * V[1] + dz * V[2],
          dx * N[0] + dy * N[1] + dz * N[2]
        ];
      }

      function lerpVtx(A, B, t) {
        var nx = A.n[0] + (B.n[0] - A.n[0]) * t;
        var ny = A.n[1] + (B.n[1] - A.n[1]) * t;
        var nz = A.n[2] + (B.n[2] - A.n[2]) * t;
        var nl = Math.hypot(nx, ny, nz) || 1;
        return {
          p: [A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t, A.p[2] + (B.p[2] - A.p[2]) * t],
          n: [nx / nl, ny / nl, nz / nl],
          loc: [A.loc[0] + (B.loc[0] - A.loc[0]) * t, A.loc[1] + (B.loc[1] - A.loc[1]) * t, A.loc[2] + (B.loc[2] - A.loc[2]) * t]
        };
      }

      function clipPlane(poly, axis, val, keepGreater) {
        if (poly.length < 3) return [];
        var out = [];
        for (var i = 0; i < poly.length; i++) {
          var A = poly[i], B = poly[(i + 1) % poly.length];
          var aVal = A.loc[axis], bVal = B.loc[axis];
          var aIn = keepGreater ? (aVal >= val) : (aVal <= val);
          var bIn = keepGreater ? (bVal >= val) : (bVal <= val);
          if (aIn && bIn) {
            out.push(B);
          } else if (aIn && !bIn) {
            out.push(lerpVtx(A, B, (val - aVal) / ((bVal - aVal) || 1e-9)));
          } else if (!aIn && bIn) {
            out.push(lerpVtx(A, B, (val - aVal) / ((bVal - aVal) || 1e-9)));
            out.push(B);
          }
        }
        return out;
      }

      var posOut = [], norOut = [], uvOut = [], idxOut = [];
      var vCount = 0;

      for (var pi = 0; pi < parts.length; pi++) {
        var pt = parts[pi];
        if (pt.isMirror) continue;
        var idx = pt.idx, cnt = idx ? idx.count : pt.count;
        var P = pt.P, PN = pt.N;

        for (var t3 = 0; t3 < cnt; t3 += 3) {
          var ia = idx ? idx.getX(t3) : t3;
          var ib = idx ? idx.getX(t3 + 1) : t3 + 1;
          var ic = idx ? idx.getX(t3 + 2) : t3 + 2;

          var ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2];
          var bx = P[ib * 3], by = P[ib * 3 + 1], bz = P[ib * 3 + 2];
          var cx = P[ic * 3], cy = P[ic * 3 + 1], cz = P[ic * 3 + 2];

          var e1x = bx - ax, e1y = by - ay, e1z = bz - az;
          var e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
          var fnx = e1y * e2z - e1z * e2y;
          var fny = e1z * e2x - e1x * e2z;
          var fnz = e1x * e2y - e1y * e2x;
          var fnl = Math.hypot(fnx, fny, fnz);
          if (fnl < 1e-10) continue;
          if ((fnx * N[0] + fny * N[1] + fnz * N[2]) / fnl < minDot) continue;

          var la = toLocal(ax, ay, az);
          var lb = toLocal(bx, by, bz);
          var lc = toLocal(cx, cy, cz);

          if (Math.max(la[0], lb[0], lc[0]) < -halfW || Math.min(la[0], lb[0], lc[0]) > halfW) continue;
          if (Math.max(la[1], lb[1], lc[1]) < -halfH || Math.min(la[1], lb[1], lc[1]) > halfH) continue;
          if (Math.max(la[2], lb[2], lc[2]) < -maxD || Math.min(la[2], lb[2], lc[2]) > maxD) continue;

          var poly = [
            { p: [ax, ay, az], n: [PN[ia * 3], PN[ia * 3 + 1], PN[ia * 3 + 2]], loc: la },
            { p: [bx, by, bz], n: [PN[ib * 3], PN[ib * 3 + 1], PN[ib * 3 + 2]], loc: lb },
            { p: [cx, cy, cz], n: [PN[ic * 3], PN[ic * 3 + 1], PN[ic * 3 + 2]], loc: lc }
          ];
          poly = clipPlane(poly, 0, -halfW, true);
          poly = clipPlane(poly, 0, halfW, false);
          poly = clipPlane(poly, 1, -halfH, true);
          poly = clipPlane(poly, 1, halfH, false);
          if (poly.length < 3) continue;

          var baseV = vCount;
          for (var k = 0; k < poly.length; k++) {
            var vt = poly[k];
            var nl = Math.hypot(vt.n[0], vt.n[1], vt.n[2]) || 1;
            var nx = vt.n[0] / nl, ny = vt.n[1] / nl, nz = vt.n[2] / nl;
            posOut.push(vt.p[0] + nx * offset, vt.p[1] + ny * offset, vt.p[2] + nz * offset);
            norOut.push(nx, ny, nz);
            uvOut.push((vt.loc[0] / halfW + 1) * 0.5, (vt.loc[1] / halfH + 1) * 0.5);
            vCount++;
          }
          for (var k2 = 1; k2 < poly.length - 1; k2++) {
            idxOut.push(baseV, baseV + k2, baseV + k2 + 1);
          }
        }
      }

      if (!idxOut.length) return null;

      var geo = new opts.GeoCls();
      geo.setAttribute('position', opts.mkAttr(opts.protoPos, new Float32Array(posOut), 3));
      geo.setAttribute('normal', opts.mkAttr(opts.protoNor, new Float32Array(norOut), 3));
      geo.setAttribute('uv', opts.mkAttr(opts.protoUv, new Float32Array(uvOut), 2));
      geo.setIndex(opts.mkAttr(opts.protoIdx || opts.protoPos, new Uint32Array(idxOut), 1));

      var mat = opts.baseMat.clone();
      mat.defines = Object.assign({}, opts.baseMat.defines || {}, { USE_BOX_PROJECTION: '' });
      if (typeof opts.baseMat.onBeforeCompile === 'function') {
        var origOBC = opts.baseMat.onBeforeCompile;
        mat.onBeforeCompile = function (shader, renderer) {
          origOBC.call(this, shader, renderer);
          if (shader.vertexShader.indexOf('vWorldPosition') === -1) {
            shader.vertexShader = shader.vertexShader
              .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPosition;')
              .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          }
          if (shader.fragmentShader.indexOf('varying vec3 vWorldPosition') === -1) {
            shader.fragmentShader = shader.fragmentShader
              .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPosition;');
          }
        };
      }
      mat.map = opts.tex;
      mat.aoMap = null;
      if (mat.color) mat.color.setHex(0xffffff);
      mat.transparent = true;
      mat.alphaTest = 0.06;
      mat.depthWrite = false;
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -2;
      mat.polygonOffsetUnits = -2;
      mat.needsUpdate = true;

      var mesh = new opts.MeshCls(geo, mat);
      mesh.name = opts.name || 'policeDecal';
      mesh.renderOrder = 2;
      mesh.frustumCulled = false;
      if (Ne.PlaneReflectLayer !== undefined) mesh.layers.enable(Ne.PlaneReflectLayer);
      return mesh;
    }

    function makeCanvasTex(canvas, srcTex, linearData) {
      var Ctor = (srcTex && srcTex.constructor) ? srcTex.constructor : null;
      var tex = Ctor ? new Ctor(canvas) : null;
      if (!tex) throw new Error('无法创建贴图实例');
      if (typeof tex.onUploadCallback !== 'function') tex.onUploadCallback = function () {};
      tex.image = canvas;
      if (tex.source) tex.source.data = canvas;
      tex.flipY = true;
      if (!linearData && srcTex) {
        if ('colorSpace' in srcTex) tex.colorSpace = srcTex.colorSpace;
        if ('encoding' in srcTex) tex.encoding = srcTex.encoding;
      }
      if (srcTex) {
        tex.magFilter = srcTex.magFilter;
        tex.minFilter = srcTex.minFilter;
        tex.anisotropy = srcTex.anisotropy || 8;
      }
      tex.wrapS = 1001; tex.wrapT = 1001;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    }

    /* ---------------------------------------------------- 贴花画布绘制 */
    function createHoodTex(srcTex) {
      var W = 1024, H = 1024;
      var c = makeCanvas(W, H), g = c.getContext('2d');
      g.clearRect(0, 0, W, H);
      g.fillStyle = CFG.navyHex;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = '900 225px "Microsoft YaHei","PingFang SC","SimHei","Heiti SC",sans-serif';
      var cx = W * 0.5, gap = 278;
      g.fillText('警', cx - gap * 0.5, H * 0.34);
      g.fillText('察', cx + gap * 0.5, H * 0.34);

      g.font = '800 132px "Arial","Helvetica Neue","Segoe UI",sans-serif';
      var word = 'POLICE', sp = 14, widths = [], total = 0;
      for (var k = 0; k < word.length; k++) {
        var w = g.measureText(word[k]).width;
        widths.push(w);
        total += w + (k < word.length - 1 ? sp : 0);
      }
      var x0 = cx - total * 0.5, y2 = H * 0.625;
      for (var j = 0; j < word.length; j++) {
        g.fillText(word[j], x0 + widths[j] * 0.5, y2);
        x0 += widths[j] + sp;
      }
      return makeCanvasTex(c, srcTex, false);
    }

    function createBadgeTex(srcTex) {
      var W = 512, H = 680;
      var c = makeCanvas(W, H), g = c.getContext('2d');
      g.clearRect(0, 0, W, H);
      if (badgeImg && badgeImg.complete && badgeImg.naturalWidth > 0) {
        var pad = 16;
        var th = H - pad * 2;
        var tw = th * (badgeImg.naturalWidth / badgeImg.naturalHeight);
        if (tw > W - pad * 2) {
          tw = W - pad * 2;
          th = tw * (badgeImg.naturalHeight / badgeImg.naturalWidth);
        }
        g.drawImage(badgeImg, (W - tw) * 0.5, (H - th) * 0.5, tw, th);
      }
      return makeCanvasTex(c, srcTex, false);
    }

    function createGongAnTex(srcTex) {
      var W = 1024, H = 512;
      var c = makeCanvas(W, H), g = c.getContext('2d');
      g.clearRect(0, 0, W, H);
      g.fillStyle = CFG.navyHex;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 310px "Microsoft YaHei","PingFang SC","SimHei","Heiti SC",sans-serif';
      g.fillText('公', W * 0.30, H * 0.52);
      g.fillText('安', W * 0.70, H * 0.52);
      return makeCanvasTex(c, srcTex, false);
    }

    /* ------------------------------------------------------------ 主流程 */
    function ready() {
      return !!(Ne && Ne.sm_car && Ne.sm_car.meshData && Ne.sm_car.meshData.materials &&
        Ne.sm_car.meshData.materials.Car_body && Ne.ut_car_body_t_gm && Ne.ut_car_body_t_gm.value);
    }

    var START = performance.now();
    function waitReady() {
      var badgeOk = !badgeImg || badgeImg.complete || badgeImg.error;
      if (ready() && (badgeOk || performance.now() - START > 6000)) {
        try { build(); } catch (e) { dbg('构建失败: ' + e.message + '\n' + (e.stack || '')); }
        return;
      }
      if (performance.now() - START > 180000) { dbg('等待资源超时'); return; }
      setTimeout(waitReady, 200);
    }

    var lightBar = null;
    var decalGroup = null;
    var fxGroup = null;
    var animHandle = null;
    var flashTargets = [];
    var fxFadeables = [];
    var shellMats = null;
    var isPoliceActive = false;
    var lightsOn = true;
    var sirenOn = false;
    var uiRefs = null;

    function build() {
      var root = Ne.sm_car;
      var bodyMat = root.meshData.materials.Car_body;
      var V3 = root.position.constructor;
      var M4 = root.matrixWorld.constructor;

      root.updateWorldMatrix(true, true);
      var rootInv = new M4().copy(root.matrixWorld).invert();

      var meshes = [];
      var roofMeshes = [];
      var namedNodes = {};

      root.traverse(function (o) {
        if (o.name) namedNodes[o.name] = o;
        if (!o.isMesh) return;
        var m = o.material;
        var matName = (m && m.name) ? m.name : '';
        if (m === bodyMat || matName === bodyMat.name) meshes.push(o);
        if (m === bodyMat || matName === bodyMat.name || matName === 'Car_window') {
          roofMeshes.push(o);
        }
      });
      if (!meshes.length) throw new Error('未找到 Car_body 网格');

      var v = new V3();
      var parts = [];
      for (var mi = 0; mi < meshes.length; mi++) {
        var mesh = meshes[mi];
        var Mg = new M4().multiplyMatrices(rootInv, mesh.matrixWorld);
        var geo = mesh.geometry;
        var aPos = geo.attributes.position, aNor = geo.attributes.normal;
        var aUv = geo.attributes.uv, aIdx = geo.index;
        if (!aPos || !aUv) continue;

        var n = aPos.count;
        var P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2);
        var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (var i = 0; i < n; i++) {
          v.fromBufferAttribute(aPos, i).applyMatrix4(Mg);
          P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
          if (v.x < mn[0]) mn[0] = v.x; if (v.y < mn[1]) mn[1] = v.y; if (v.z < mn[2]) mn[2] = v.z;
          if (v.x > mx[0]) mx[0] = v.x; if (v.y > mx[1]) mx[1] = v.y; if (v.z > mx[2]) mx[2] = v.z;
          if (aNor) { v.fromBufferAttribute(aNor, i).transformDirection(Mg); }
          else { v.set(0, 1, 0); }
          N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z;
          UV[i * 2] = aUv.getX(i); UV[i * 2 + 1] = aUv.getY(i);
        }
        var diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
        var isMirror = /houshijin/i.test(mesh.name || '') || (mesh.parent && /houshijin/i.test(mesh.parent.name || ''));
        parts.push({
          name: mesh.name || '', mn: mn, mx: mx, diag: diag, geo: geo,
          P: P, N: N, UV: UV, idx: aIdx, count: n, isMirror: isMirror
        });
      }

      var ref0 = parts[0];
      for (var q = 1; q < parts.length; q++) if (parts[q].diag > ref0.diag) ref0 = parts[q];
      var size = [ref0.mx[0] - ref0.mn[0], ref0.mx[1] - ref0.mn[1], ref0.mx[2] - ref0.mn[2]];
      var cen = [(ref0.mx[0] + ref0.mn[0]) * 0.5, (ref0.mx[1] + ref0.mn[1]) * 0.5, (ref0.mx[2] + ref0.mn[2]) * 0.5];

      var order = [0, 1, 2].sort(function (a, b) { return size[b] - size[a]; });
      var iL = order[0], iW = order[1], iU = order[2];
      var axL = [0, 0, 0], axW = [0, 0, 0], axU = [0, 0, 0];
      axL[iL] = 1; axW[iW] = 1; axU[iU] = 1;
      var lenL = size[iL], lenW = size[iW], lenU = size[iU];

      var frontSign = 1;
      var hintNode = namedNodes.YuGua || namedNodes.dingbuleida || namedNodes.houshijin;
      if (hintNode) {
        var wp = new V3().setFromMatrixPosition(hintNode.matrixWorld).applyMatrix4(rootInv);
        var d = (wp.x - cen[0]) * axL[0] + (wp.y - cen[1]) * axL[1] + (wp.z - cen[2]) * axL[2];
        if (Math.abs(d) > lenL * 0.02) frontSign = d > 0 ? 1 : -1;
      }

      var F = [axL[0] * frontSign, axL[1] * frontSign, axL[2] * frontSign];
      var U = [axU[0], axU[1], axU[2]];
      var R = [
        F[1] * U[2] - F[2] * U[1],
        F[2] * U[0] - F[0] * U[2],
        F[0] * U[1] - F[1] * U[0]
      ];
      var rightSign = (R[0] * axW[0] + R[1] * axW[1] + R[2] * axW[2]) >= 0 ? 1 : -1;
      R = [axW[0] * rightSign, axW[1] * rightSign, axW[2] * rightSign];

      function nodeBoundsInLUW(nodeName) {
        var nd = namedNodes[nodeName];
        if (!nd) return null;
        var mnL = 1e9, mxL = -1e9, mnU = 1e9, mxU = -1e9, mnW = 1e9, mxW = -1e9;
        var cnt = 0;
        nd.traverse(function (ch) {
          if (!ch.isMesh || !ch.geometry || !ch.geometry.attributes.position) return;
          var pos = ch.geometry.attributes.position;
          var Mm = new M4().multiplyMatrices(rootInv, ch.matrixWorld);
          for (var i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(Mm);
            var dx = v.x - cen[0], dy = v.y - cen[1], dz = v.z - cen[2];
            var fl = dx * F[0] + dy * F[1] + dz * F[2];
            var fu = dx * U[0] + dy * U[1] + dz * U[2];
            var fw = dx * R[0] + dy * R[1] + dz * R[2];
            if (fl < mnL) mnL = fl; if (fl > mxL) mxL = fl;
            if (fu < mnU) mnU = fu; if (fu > mxU) mxU = fu;
            if (fw < mnW) mnW = fw; if (fw > mxW) mxW = fw;
            cnt++;
          }
        });
        if (!cnt) return null;
        return {
          ttMin: 0.5 - mxL / lenL, ttMax: 0.5 - mnL / lenL,
          hhMin: 0.5 + mnU / lenU, hhMax: 0.5 + mxU / lenU,
          mnL: mnL, mxL: mxL, mnU: mnU, mxU: mxU, mnW: mnW, mxW: mxW
        };
      }

      var bFW = nodeBoundsInLUW('Wheel.001');
      var bRW = nodeBoundsInLUW('Wheel.002');
      var bHL = nodeBoundsInLUW('Light.002') || nodeBoundsInLUW('Light');
      var bTL = nodeBoundsInLUW('Light.003') || nodeBoundsInLUW('LightGlass');

      var lm = {
        fwC: bFW ? (bFW.ttMin + bFW.ttMax) * 0.5 : 0.205,
        fwR: bFW ? Math.max(0.068, (bFW.ttMax - bFW.ttMin) * 0.5) : 0.080,
        rwC: bRW ? (bRW.ttMin + bRW.ttMax) * 0.5 : 0.810,
        rwR: bRW ? Math.max(0.068, (bRW.ttMax - bRW.ttMin) * 0.5) : 0.080,
        // 从大灯中后部上沿起笔，避免延伸到前大灯上方机盖边缘；后飘带止于尾灯前上缘
        hlStart: bHL ? (bHL.ttMin + (bHL.ttMax - bHL.ttMin) * 0.74) : 0.095,
        tlStart: bTL ? (bTL.ttMin + (bTL.ttMax - bTL.ttMin) * 0.14) : 0.895,
        tlEnd: bTL ? bTL.ttMax : 0.965
      };

      /* -------------------------------------------- 烘焙高分辨率对称车身贴图 */
      var SW = CFG.sideCanvasW;
      var SH = Math.max(128, Math.round(SW * lenU / lenL));
      var sideCv = drawSideSymmetric(SW, SH, lm);
      var sD = sideCv.getContext('2d').getImageData(0, 0, SW, SH).data;

      var T = CFG.texSize;
      var atlas = makeCanvas(T, T);
      var actx = atlas.getContext('2d');
      var img = actx.createImageData(T, T);
      var pix = img.data;
      for (var z = 0; z < pix.length; z += 4) { pix[z] = 255; pix[z + 1] = 255; pix[z + 2] = 255; pix[z + 3] = 255; }
      var mask = new Uint8Array(T * T);

      for (var pi = 0; pi < parts.length; pi++) {
        var pt = parts[pi];
        if (pt.isMirror) continue;

        var idx = pt.idx, cnt = idx ? idx.count : pt.count;
        var PU = pt.P, PN = pt.N, PUV = pt.UV;
        for (var t3 = 0; t3 < cnt; t3 += 3) {
          var ia = idx ? idx.getX(t3) : t3;
          var ib = idx ? idx.getX(t3 + 1) : t3 + 1;
          var ic = idx ? idx.getX(t3 + 2) : t3 + 2;

          var u0 = PUV[ia * 2] * T, v0 = PUV[ia * 2 + 1] * T;
          var u1 = PUV[ib * 2] * T, v1 = PUV[ib * 2 + 1] * T;
          var u2 = PUV[ic * 2] * T, v2 = PUV[ic * 2 + 1] * T;

          var minX = Math.max(0, Math.floor(Math.min(u0, u1, u2)));
          var maxX = Math.min(T - 1, Math.ceil(Math.max(u0, u1, u2)));
          var minY = Math.max(0, Math.floor(Math.min(v0, v1, v2)));
          var maxY = Math.min(T - 1, Math.ceil(Math.max(v0, v1, v2)));
          if (maxX < minX || maxY < minY) continue;

          var area = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
          if (Math.abs(area) < 1e-9) continue;
          var inv = 1 / area;

          for (var py = minY; py <= maxY; py++) {
            var fy = py + 0.5;
            for (var pxx = minX; pxx <= maxX; pxx++) {
              var fx = pxx + 0.5;
              var w0 = ((u1 - fx) * (v2 - fy) - (u2 - fx) * (v1 - fy)) * inv;
              var w1 = ((u2 - fx) * (v0 - fy) - (u0 - fx) * (v2 - fy)) * inv;
              var w2 = 1 - w0 - w1;
              if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;

              var X = w0 * PU[ia * 3] + w1 * PU[ib * 3] + w2 * PU[ic * 3];
              var Y = w0 * PU[ia * 3 + 1] + w1 * PU[ib * 3 + 1] + w2 * PU[ic * 3 + 1];
              var Z = w0 * PU[ia * 3 + 2] + w1 * PU[ib * 3 + 2] + w2 * PU[ic * 3 + 2];

              var NX = w0 * PN[ia * 3] + w1 * PN[ib * 3] + w2 * PN[ic * 3];
              var NY = w0 * PN[ia * 3 + 1] + w1 * PN[ib * 3 + 1] + w2 * PN[ic * 3 + 1];
              var NZ = w0 * PN[ia * 3 + 2] + w1 * PN[ib * 3 + 2] + w2 * PN[ic * 3 + 2];

              var dx = X - cen[0], dy = Y - cen[1], dz = Z - cen[2];
              var nl = NX * F[0] + NY * F[1] + NZ * F[2];
              var nw = NX * R[0] + NY * R[1] + NZ * R[2];
              var nu = NX * U[0] + NY * U[1] + NZ * U[2];

              var pl = dx * F[0] + dy * F[1] + dz * F[2];
              var pw = dx * R[0] + dy * R[1] + dz * R[2];
              var pu = dx * U[0] + dy * U[1] + dz * U[2];

              var tt = 0.5 - pl / lenL;
              var hh = 0.5 + pu / lenU;
              var absLat = Math.abs(pw) / (lenW * 0.5);

              var Rcol = 255, Gcol = 255, Bcol = 255;
              var aw = Math.abs(nw), al = Math.abs(nl);

              /* 双重防溢出隔离：
                 1. 依据实测 UV 图集隔离机盖岛 [0.348..0.485] x [0.692..0.916]，绝对不染机盖
                 2. 依据 3D 法线与高度隔离机盖外缘隆起 (tt < 0.34 时，仅允许机盖分缝下方侧壁 aw > 0.48) */
              var uvU = fx / T, uvV = fy / T;
              var inHoodUv = (uvU >= 0.346 && uvU <= 0.486 && uvV >= 0.690 && uvV <= 0.918);
              var onHoodShoulder = (tt < 0.34 && (absLat < 0.74 && nu > 0.50 || aw < 0.45));
              var onBumperCorner = (hh < 0.13 && absLat > 0.42 && tt < 0.14 && (aw > 0.12 || al > 0.25));

              if ((!inHoodUv && !onHoodShoulder && aw > 0.24) || onBumperCorner) {
                var c1 = sampleBilinear(sD, SW, SH, tt * (SW - 1), (1 - hh) * (SH - 1));
                if (c1[3] > 1) {
                  var alpha = c1[3] / 255;
                  Rcol = Math.round(255 * (1 - alpha) + c1[0] * alpha);
                  Gcol = Math.round(255 * (1 - alpha) + c1[1] * alpha);
                  Bcol = Math.round(255 * (1 - alpha) + c1[2] * alpha);
                }
              }

              var o = (py * T + pxx) * 4;
              pix[o] = Rcol; pix[o + 1] = Gcol; pix[o + 2] = Bcol; pix[o + 3] = 255;
              mask[py * T + pxx] = 1;
            }
          }
        }
      }

      for (var it = 0; it < 6; it++) {
        var snap = new Uint8ClampedArray(pix);
        var grew = false;
        for (var y2 = 1; y2 < T - 1; y2++) {
          for (var x2 = 1; x2 < T - 1; x2++) {
            var id = y2 * T + x2;
            if (mask[id]) continue;
            var srcId = -1;
            if (mask[id - 1]) srcId = id - 1;
            else if (mask[id + 1]) srcId = id + 1;
            else if (mask[id - T]) srcId = id - T;
            else if (mask[id + T]) srcId = id + T;
            if (srcId < 0) continue;
            var so = srcId * 4, dof = id * 4;
            pix[dof] = snap[so]; pix[dof + 1] = snap[so + 1]; pix[dof + 2] = snap[so + 2];
            mask[id] = 2;
            grew = true;
          }
        }
        for (var k2 = 0; k2 < T * T; k2++) if (mask[k2] === 2) mask[k2] = 1;
        if (!grew) break;
      }

      actx.putImageData(img, 0, 0);

      var src = Ne.ut_car_body_t_gm.value;
      var tex = new src.constructor(atlas);
      if (typeof tex.onUploadCallback !== 'function') tex.onUploadCallback = function () {};
      tex.image = atlas;
      if (tex.source) tex.source.data = atlas;
      tex.flipY = src.flipY;
      if ('colorSpace' in src) tex.colorSpace = src.colorSpace;
      if ('encoding' in src) tex.encoding = src.encoding;
      tex.wrapS = src.wrapS; tex.wrapT = src.wrapT;
      tex.magFilter = src.magFilter; tex.minFilter = src.minFilter;
      tex.generateMipmaps = src.generateMipmaps;
      tex.anisotropy = src.anisotropy;
      tex.needsUpdate = true;
      ref.value = tex;

      /* -------------------------------------------- 3D 贴合曲面文字与警徽贴花 */
      var MeshCls = meshes[0].constructor;
      var GeoCls = meshes[0].geometry.constructor;
      var AttrCls = meshes[0].geometry.attributes.position.constructor;
      var MatCls = bodyMat.constructor;
      var GrpCls = root.constructor;
      var protoPos = meshes[0].geometry.attributes.position;
      var protoNor = meshes[0].geometry.attributes.normal || protoPos;
      var protoUv = meshes[0].geometry.attributes.uv || protoPos;
      var protoIdx = meshes[0].geometry.index || null;

      function mkAttr(proto, data, size) {
        var a;
        if (proto && typeof proto.clone === 'function') {
          a = proto.clone();
          a.array = data;
          a.itemSize = size;
          a.count = data.length / size;
          a.normalized = false;
        } else {
          a = new AttrCls(data, size);
        }
        if (typeof a.onUploadCallback !== 'function') a.onUploadCallback = function () {};
        a.needsUpdate = true;
        return a;
      }

      function carPos(ttVal, hhVal, latFrac) {
        var pl = (0.5 - ttVal) * lenL;
        var pu = (hhVal - 0.5) * lenU;
        var pw = latFrac * (lenW * 0.5);
        return [
          cen[0] + F[0] * pl + U[0] * pu + R[0] * pw,
          cen[1] + F[1] * pl + U[1] * pu + R[1] * pw,
          cen[2] + F[2] * pl + U[2] * pu + R[2] * pw
        ];
      }

      decalGroup = new GrpCls();
      decalGroup.name = 'policeDecals';

      var hoodTex = createHoodTex(src);
      var badgeTex = createBadgeTex(src);
      var gaTex = createGongAnTex(src);

      var decalBaseOpts = {
        MeshCls: MeshCls, GeoCls: GeoCls, MatCls: MatCls, mkAttr: mkAttr,
        protoPos: protoPos, protoNor: protoNor, protoUv: protoUv, protoIdx: protoIdx,
        baseMat: bodyMat
      };

      function addDecal(opts) {
        var merged = {};
        for (var k in decalBaseOpts) merged[k] = decalBaseOpts[k];
        for (var k2 in opts) merged[k2] = opts[k2];
        var m = buildSurfaceDecal(parts, merged);
        if (m) decalGroup.add(m);
      }

      addDecal({
        name: 'hoodPoliceText',
        O: carPos(0.172, 0.52, 0.0),
        U: [-R[0], -R[1], -R[2]],
        V: [-F[0], -F[1], -F[2]],
        N: U,
        halfW: 0.44,
        halfH: 0.44,
        maxD: 0.35,
        minDot: 0.45,
        offset: 0.0018,
        tex: hoodTex
      });

      addDecal({
        name: 'leftBadge',
        O: carPos(0.452, 0.388, -0.88),
        U: [-F[0], -F[1], -F[2]],
        V: U,
        N: [-R[0], -R[1], -R[2]],
        halfW: 0.145,
        halfH: 0.195,
        maxD: 0.35,
        minDot: 0.35,
        offset: 0.0018,
        tex: badgeTex
      });
      addDecal({
        name: 'leftGongAn',
        O: carPos(0.640, 0.382, -0.88),
        U: [-F[0], -F[1], -F[2]],
        V: U,
        N: [-R[0], -R[1], -R[2]],
        halfW: 0.255,
        halfH: 0.130,
        maxD: 0.35,
        minDot: 0.35,
        offset: 0.0018,
        tex: gaTex
      });

      addDecal({
        name: 'rightBadge',
        O: carPos(0.452, 0.388, 0.88),
        U: F,
        V: U,
        N: R,
        halfW: 0.145,
        halfH: 0.195,
        maxD: 0.35,
        minDot: 0.35,
        offset: 0.0018,
        tex: badgeTex
      });
      addDecal({
        name: 'rightGongAn',
        O: carPos(0.640, 0.382, 0.88),
        U: F,
        V: U,
        N: R,
        halfW: 0.255,
        halfH: 0.130,
        maxD: 0.35,
        minDot: 0.35,
        offset: 0.0018,
        tex: gaTex
      });

      // 柔边纯白贴合补丁：完整遮盖左右尾灯上沿内侧突出的小黑块且无矩形边界痕迹
      var whitePatchCv = makeCanvas(64, 64);
      var wctx = whitePatchCv.getContext('2d');
      var wGrad = wctx.createRadialGradient(32, 32, 12, 32, 32, 32);
      wGrad.addColorStop(0.0, 'rgba(255,255,255,1)');
      wGrad.addColorStop(0.65, 'rgba(255,255,255,1)');
      wGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
      wctx.fillStyle = wGrad;
      wctx.fillRect(0, 0, 64, 64);
      var whitePatchTex = makeCanvasTex(whitePatchCv, src, false);

      addDecal({
        name: 'leftTailEarPatch',
        O: carPos(0.952, 0.580, -0.445),
        U: R,
        V: U,
        N: [-F[0], -F[1], -F[2]],
        halfW: 0.064,
        halfH: 0.025,
        maxD: 0.15,
        minDot: 0.25,
        offset: 0.0032,
        tex: whitePatchTex
      });
      addDecal({
        name: 'rightTailEarPatch',
        O: carPos(0.952, 0.580, 0.445),
        U: R,
        V: U,
        N: [-F[0], -F[1], -F[2]],
        halfW: 0.064,
        halfH: 0.025,
        maxD: 0.15,
        minDot: 0.25,
        offset: 0.0032,
        tex: whitePatchTex
      });

      // 遮盖左右尾灯上沿内侧突出的两个小黑块
      var whitePatchCv = makeCanvas(4, 4);
      var wctx = whitePatchCv.getContext('2d');
      wctx.fillStyle = '#ffffff';
      wctx.fillRect(0, 0, 4, 4);
      var whitePatchTex = new src.constructor(whitePatchCv);
      if (typeof whitePatchTex.onUploadCallback !== 'function') whitePatchTex.onUploadCallback = function () {};
      whitePatchTex.image = whitePatchCv;
      if (whitePatchTex.source) whitePatchTex.source.data = whitePatchCv;
      if ('colorSpace' in src) whitePatchTex.colorSpace = src.colorSpace;
      if ('encoding' in src) whitePatchTex.encoding = src.encoding;
      whitePatchTex.needsUpdate = true;

      addDecal({
        name: 'leftTailEarPatch',
        O: carPos(0.952, 0.578, -0.46),
        U: R,
        V: U,
        N: [-F[0], -F[1], -F[2]],
        halfW: 0.048,
        halfH: 0.018,
        maxD: 0.15,
        minDot: 0.25,
        offset: 0.0025,
        tex: whitePatchTex
      });
      addDecal({
        name: 'rightTailEarPatch',
        O: carPos(0.952, 0.578, 0.46),
        U: R,
        V: U,
        N: [-F[0], -F[1], -F[2]],
        halfW: 0.048,
        halfH: 0.018,
        maxD: 0.15,
        minDot: 0.25,
        offset: 0.0025,
        tex: whitePatchTex
      });

      decalGroup.visible = false;
      root.add(decalGroup);

      /* -------------------------------------------- 精细警灯 + 光学辉光 + 地面反光 */
      var floorU = bFW ? bFW.mnU : -cen[1];
      buildLightBar(root, bodyMat, meshes, roofMeshes, {
        cen: cen, lenL: lenL, lenW: lenW, lenU: lenU,
        F: F, U: U, R: R, rootInv: rootInv, floorU: floorU,
        MeshCls: MeshCls, GeoCls: GeoCls, MatCls: MatCls, GrpCls: GrpCls,
        mkAttr: mkAttr, protoPos: protoPos, protoNor: protoNor, protoUv: protoUv, protoIdx: protoIdx
      });

      window.__policeStatus.ok = true;
      dbg('精细重构完成 decals=' + decalGroup.children.length);
    }

    /* ================================================ 高质感精细警灯与光效 */
    function buildLightBar(root, bodyMat, meshes, roofMeshes, G) {
      var V3 = root.position.constructor;
      var M4 = root.matrixWorld.constructor;
      var scale = G.lenL / 5.0;

      var atOffset = (0.5 - CFG.barAt) * G.lenL;
      var Wb = 0.242 * G.lenL;
      var Db = 0.056 * G.lenL;
      var Hb = 0.0148 * G.lenL;

      var nBins = 41;
      var roofBins = new Float32Array(nBins);
      for (var bi = 0; bi < nBins; bi++) roofBins[bi] = -1e9;
      var bandL = 0.030 * G.lenL;
      var halfSpan = Wb * 0.54;
      var vTmp = new V3();

      for (var ri = 0; ri < roofMeshes.length; ri++) {
        var rm = roofMeshes[ri];
        var geo = rm.geometry;
        if (!geo || !geo.attributes || !geo.attributes.position) continue;
        var pos = geo.attributes.position;
        var Mm = new M4().multiplyMatrices(G.rootInv, rm.matrixWorld);
        for (var vi = 0; vi < pos.count; vi++) {
          vTmp.fromBufferAttribute(pos, vi).applyMatrix4(Mm);
          var dx = vTmp.x - G.cen[0], dy = vTmp.y - G.cen[1], dz = vTmp.z - G.cen[2];
          var fl = dx * G.F[0] + dy * G.F[1] + dz * G.F[2];
          if (Math.abs(fl - atOffset) > bandL) continue;
          var fw = dx * G.R[0] + dy * G.R[1] + dz * G.R[2];
          if (Math.abs(fw) > halfSpan) continue;
          var fu = dx * G.U[0] + dy * G.U[1] + dz * G.U[2];
          if (fu < G.lenU * 0.20) continue;
          var bin = Math.round(((fw + halfSpan) / (2 * halfSpan)) * (nBins - 1));
          bin = Math.max(0, Math.min(nBins - 1, bin));
          if (fu > roofBins[bin]) roofBins[bin] = fu;
        }
      }

      var fallbackRoof = G.lenU * 0.49;
      for (var b1 = 0; b1 < nBins; b1++) {
        if (roofBins[b1] < -1e8) {
          var best = fallbackRoof, bestD = 1e9;
          for (var b2 = 0; b2 < nBins; b2++) {
            if (roofBins[b2] > -1e8 && Math.abs(b2 - b1) < bestD) {
              bestD = Math.abs(b2 - b1); best = roofBins[b2];
            }
          }
          roofBins[b1] = best;
        }
      }
      function sampleRoofU(w) {
        var t = (w + halfSpan) / (2 * halfSpan) * (nBins - 1);
        t = Math.max(0, Math.min(nBins - 1.001, t));
        var i0 = t | 0, f = t - i0;
        return roofBins[i0] * (1 - f) + roofBins[i0 + 1] * f;
      }

      var roofCenterU = sampleRoofU(0);
      var barBaseU = roofCenterU + 0.011 * scale;

      function toCarVec(lOff, uOff, wOff) {
        return [
          G.cen[0] + G.F[0] * (atOffset + lOff) + G.U[0] * uOff + G.R[0] * wOff,
          G.cen[1] + G.F[1] * (atOffset + lOff) + G.U[1] * uOff + G.R[1] * wOff,
          G.cen[2] + G.F[2] * (atOffset + lOff) + G.U[2] * uOff + G.R[2] * wOff
        ];
      }

      function buildLoftGeo(stations, profilePts, capStart, capEnd) {
        var P = [], N = [], UV = [], I = [];
        var m = profilePts.length;
        var ns = stations.length;
        var wMin = stations[0].w, wMax = stations[ns - 1].w;
        var wSpan = (wMax - wMin) || 1;

        for (var si = 0; si < ns - 1; si++) {
          var st0 = stations[si], st1 = stations[si + 1];
          var u0 = (st0.w - wMin) / wSpan;
          var u1 = (st1.w - wMin) / wSpan;
          for (var pi = 0; pi < m; pi++) {
            var pn = (pi + 1) % m;
            var pA = profilePts[pi], pB = profilePts[pn];
            var v00 = toCarVec(pA[0] * st0.sL, st0.archU + pA[1] * st0.sU, st0.w);
            var v01 = toCarVec(pB[0] * st0.sL, st0.archU + pB[1] * st0.sU, st0.w);
            var v10 = toCarVec(pA[0] * st1.sL, st1.archU + pA[1] * st1.sU, st1.w);
            var v11 = toCarVec(pB[0] * st1.sL, st1.archU + pB[1] * st1.sU, st1.w);

            var e1x = v01[0] - v00[0], e1y = v01[1] - v00[1], e1z = v01[2] - v00[2];
            var e2x = v10[0] - v00[0], e2y = v10[1] - v00[1], e2z = v10[2] - v00[2];
            var nx = e1y * e2z - e1z * e2y;
            var ny = e1z * e2x - e1x * e2z;
            var nz = e1x * e2y - e1y * e2x;
            var nl = Math.hypot(nx, ny, nz) || 1;
            nx /= nl; ny /= nl; nz /= nl;

            var base = P.length / 3;
            P.push(v00[0], v00[1], v00[2], v01[0], v01[1], v01[2], v11[0], v11[1], v11[2], v10[0], v10[1], v10[2]);
            for (var k = 0; k < 4; k++) N.push(nx, ny, nz);
            var va = pi / m, vb = (pi + 1) / m;
            UV.push(u0, va, u0, vb, u1, vb, u1, va);
            I.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }

        function addCap(st, flip) {
          var base = P.length / 3;
          var cx = 0, cy = 0;
          for (var k = 0; k < m; k++) { cx += profilePts[k][0]; cy += profilePts[k][1]; }
          cx /= m; cy /= m;
          var vc = toCarVec(cx * st.sL, st.archU + cy * st.sU, st.w);
          var nDir = flip ? -1 : 1;
          var nx = G.R[0] * nDir, ny = G.R[1] * nDir, nz = G.R[2] * nDir;
          P.push(vc[0], vc[1], vc[2]);
          N.push(nx, ny, nz);
          UV.push(0.5, 0.5);
          for (var k2 = 0; k2 < m; k2++) {
            var pt = profilePts[k2];
            var vp = toCarVec(pt[0] * st.sL, st.archU + pt[1] * st.sU, st.w);
            P.push(vp[0], vp[1], vp[2]);
            N.push(nx, ny, nz);
            UV.push(0.5 + pt[0] * 0.4, 0.5 + pt[1] * 0.4);
          }
          for (var k3 = 0; k3 < m; k3++) {
            var a = base + 1 + k3;
            var b = base + 1 + ((k3 + 1) % m);
            if (flip) I.push(base, b, a);
            else I.push(base, a, b);
          }
        }

        if (capStart) addCap(stations[0], true);
        if (capEnd) addCap(stations[ns - 1], false);

        var g = new G.GeoCls();
        g.setAttribute('position', G.mkAttr(G.protoPos, new Float32Array(P), 3));
        g.setAttribute('normal', G.mkAttr(G.protoNor, new Float32Array(N), 3));
        g.setAttribute('uv', G.mkAttr(G.protoUv, new Float32Array(UV), 2));
        g.setIndex(G.mkAttr(G.protoIdx || G.protoPos, new Uint32Array(I), 1));
        return g;
      }

      /* 精细 12 点圆润倒角流线截面（折角顺滑，反光高光条更逼真） */
      var aeroProfile = [
        [-0.36, 0.00], [0.36, 0.00],
        [0.45, 0.14], [0.50, 0.34], [0.50, 0.56], [0.44, 0.78],
        [0.32, 0.95], [0.00, 1.00], [-0.32, 0.95],
        [-0.44, 0.78], [-0.50, 0.56], [-0.50, 0.34], [-0.45, 0.14]
      ];

      function makeBarBox(w0, w1, lHalf, u0, u1) {
        var prof = [[-lHalf, u0], [lHalf, u0], [lHalf, u1], [-lHalf, u1]];
        return buildLoftGeo(
          [{ w: w0, sL: 1, sU: 1, archU: 0 }, { w: w1, sL: 1, sU: 1, archU: 0 }],
          prof, true, true
        );
      }

      function makeQuadPlane(wCenter, wHalf, lCenter, lHalf, uCenter, uHalf, normalAxis) {
        var P = [], N = [], UV = [], I = [0, 1, 2, 0, 2, 3];
        var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        var nVec;
        if (normalAxis === 'U') nVec = G.U;
        else if (normalAxis === 'F') nVec = G.F;
        else nVec = [-G.F[0], -G.F[1], -G.F[2]];

        for (var i = 0; i < 4; i++) {
          var c0 = corners[i][0], c1 = corners[i][1];
          var p;
          if (normalAxis === 'U') {
            p = toCarVec(lCenter + c1 * lHalf, uCenter, wCenter + c0 * wHalf);
          } else {
            p = toCarVec(lCenter, uCenter + c1 * uHalf, wCenter + c0 * wHalf);
          }
          P.push(p[0], p[1], p[2]);
          N.push(nVec[0], nVec[1], nVec[2]);
          UV.push((c0 + 1) * 0.5, (c1 + 1) * 0.5);
        }
        var g = new G.GeoCls();
        g.setAttribute('position', G.mkAttr(G.protoPos, new Float32Array(P), 3));
        g.setAttribute('normal', G.mkAttr(G.protoNor, new Float32Array(N), 3));
        g.setAttribute('uv', G.mkAttr(G.protoUv, new Float32Array(UV), 2));
        g.setIndex(G.mkAttr(G.protoIdx || G.protoPos, new Uint32Array(I), 1));
        return g;
      }

      /* 菲涅尔光学棱纹 + 法向凹凸贴图 */
      function makeFresnelMaps() {
        var cw = 512, ch = 256;
        var cvC = makeCanvas(cw, ch), gC = cvC.getContext('2d');
        var cvB = makeCanvas(cw, ch), gB = cvB.getContext('2d');

        gC.fillStyle = '#edf1f7';
        gC.fillRect(0, 0, cw, ch);
        gB.fillStyle = '#808080';
        gB.fillRect(0, 0, cw, ch);

        // 精细竖向菲涅尔光学棱镜条纹
        for (var x = 0; x < cw; x += 5) {
          gC.fillStyle = 'rgba(255,255,255,0.24)';
          gC.fillRect(x, 0, 2, ch);
          gC.fillStyle = 'rgba(0,0,0,0.18)';
          gC.fillRect(x + 2.5, 0, 2, ch);

          gB.fillStyle = '#e8e8e8';
          gB.fillRect(x, 0, 2, ch);
          gB.fillStyle = '#383838';
          gB.fillRect(x + 2.5, 0, 2, ch);
        }

        // 模块隔断暗缝
        gC.fillStyle = 'rgba(0,0,0,0.45)';
        gC.fillRect(cw * 0.34, 0, 5, ch);
        gC.fillRect(cw * 0.68, 0, 5, ch);
        gB.fillStyle = '#181818';
        gB.fillRect(cw * 0.34, 0, 5, ch);
        gB.fillRect(cw * 0.68, 0, 5, ch);

        // 水平中脊高亮棱线
        gC.fillStyle = 'rgba(255,255,255,0.34)';
        gC.fillRect(0, ch * 0.44, cw, 6);
        gB.fillStyle = '#ffffff';
        gB.fillRect(0, ch * 0.44, cw, 6);

        var src = Ne.ut_car_body_t_gm.value;
        return {
          map: makeCanvasTex(cvC, src, false),
          bump: makeCanvasTex(cvB, src, true)
        };
      }

      function makeSpeakerTex() {
        var cw = 512, ch = 256;
        var cv = makeCanvas(cw, ch), g = cv.getContext('2d');
        g.fillStyle = '#e4eaf1';
        g.fillRect(0, 0, cw, ch);
        var ribs = 24, step = cw / ribs;
        for (var i = 0; i < ribs; i++) {
          var rx = i * step;
          g.fillStyle = '#434b59';
          g.fillRect(rx + step * 0.14, 8, step * 0.24, ch - 16);
          g.fillStyle = '#ffffff';
          g.fillRect(rx + step * 0.40, 8, step * 0.44, ch - 16);
        }
        g.strokeStyle = '#9aa4b2';
        g.lineWidth = 6;
        g.strokeRect(3, 3, cw - 6, ch - 6);
        return makeCanvasTex(cv, Ne.ut_car_body_t_gm.value, false);
      }

      /* 柔和无边缘高斯辉光贴图（Math.exp 衰减至 0，绝无圆形边界线） */
      function makeGlowTex(r, gg, b) {
        var sz = 256;
        var cv = makeCanvas(sz, sz), g = cv.getContext('2d');
        var imgD = g.createImageData(sz, sz), d = imgD.data;
        var half = sz * 0.5;
        for (var y = 0; y < sz; y++) {
          for (var x = 0; x < sz; x++) {
            var nx = (x + 0.5 - half) / half;
            var ny = (y + 0.5 - half) / half;
            var r2 = nx * nx + ny * ny;
            var fall = r2 >= 1 ? 0 : Math.exp(-r2 * 5.8) * Math.pow(1 - r2, 1.6);
            var o = (y * sz + x) * 4;
            d[o] = r; d[o + 1] = gg; d[o + 2] = b;
            d[o + 3] = Math.round(255 * Math.min(1, fall));
          }
        }
        g.putImageData(imgD, 0, 0);
        return makeCanvasTex(cv, Ne.ut_car_body_t_gm.value, false);
      }

      /* 非对称湿滑地面各向异性水渍镜面拉丝反射贴图（彻底摒弃圆形/椭圆，模拟真实湿润地坪狭长漫散光影） */
      function makeWetFloorGlowTex(r, gg, b, sideSign) {
        var W = 512, H = 512;
        var cv = makeCanvas(W, H), g = cv.getContext('2d');
        var imgD = g.createImageData(W, H), d = imgD.data;

        function hash2(ix, iy) {
          var n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
          return n - Math.floor(n);
        }
        function vnoise(px, py) {
          var ix = Math.floor(px), iy = Math.floor(py);
          var fx = px - ix, fy = py - iy;
          var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
          var a = hash2(ix, iy), b0 = hash2(ix + 1, iy);
          var c0 = hash2(ix, iy + 1), d0 = hash2(ix + 1, iy + 1);
          return a + (b0 - a) * ux + (c0 - a) * uy + (a - b0 - c0 + d0) * ux * uy;
        }
        function fbm(px, py) {
          return 0.55 * vnoise(px, py) + 0.30 * vnoise(px * 2.13 + 7.1, py * 2.13 + 3.4) + 0.15 * vnoise(px * 4.41 + 1.9, py * 4.41 + 9.2);
        }

        for (var y = 0; y < H; y++) {
          var v = (y + 0.5) / H; // 0..1 沿车长方向
          var dy = (v - 0.5) * 2.0;
          for (var x = 0; x < W; x++) {
            var u = (x + 0.5) / W; // 0..1 沿横向
            // 靠近车身侧更亮，向外侧呈柔和扇形渐变消散
            var inner = sideSign > 0 ? u : (1.0 - u); // 0=靠车底，1=向外侧
            if (inner <= 0.01 || inner >= 0.98) continue;

            // 横向非对称软衰减（靠车侧紧收、外侧拖尾渐隐）
            var latEnv = Math.pow(Math.sin(Math.min(1, inner / 0.25) * Math.PI * 0.5), 1.4) * Math.exp(-Math.max(0, inner - 0.14) * 4.2);
            // 纵向沿车身扩展成双瓣微歪斜光带（绝非圆/椭圆）
            var spread = 0.42 + 0.48 * inner;
            var skewDy = dy - 0.12 * (inner - 0.3);
            var longEnv = Math.exp(-Math.pow(skewDy / spread, 2.0) * 2.2) * Math.pow(Math.max(0, 1 - dy * dy), 1.6);

            // 各向异性水渍粗糙度斑驳（沿车长拉伸的多尺度噪声）
            var puddle = fbm(u * 6.5 + (sideSign > 0 ? 1.3 : 5.7), v * 2.6);
            var streak = fbm(u * 14.0, v * 4.2 + 2.5);
            var texMod = Math.max(0.0, (puddle * 0.72 + streak * 0.45 - 0.16));

            var a = latEnv * longEnv * texMod;
            if (a <= 0.002) continue;
            var o = (y * W + x) * 4;
            d[o] = r; d[o + 1] = gg; d[o + 2] = b;
            d[o + 3] = Math.round(255 * Math.min(1, a * 1.35));
          }
        }
        g.putImageData(imgD, 0, 0);
        return makeCanvasTex(cv, Ne.ut_car_body_t_gm.value, false);
      }

      var grp = new G.GrpCls();
      grp.name = 'policeLightBar';

      function addPart(geo, mat, order, skipReflect) {
        var m = new G.MeshCls(geo, mat);
        m.castShadow = false;
        m.receiveShadow = false;
        m.frustumCulled = false;
        if (order !== undefined) m.renderOrder = order;
        if (!skipReflect && Ne.PlaneReflectLayer !== undefined) m.layers.enable(Ne.PlaneReflectLayer);
        grp.add(m);
        return m;
      }

      /* 材质（全部接入 applyCarDiscard 与车身同频溶解） */
      var matDarkAl = applyCarDiscard(new G.MatCls({ color: 0x16191f, roughness: 0.34, metalness: 0.78, side: 2 }));
      var matRubber = applyCarDiscard(new G.MatCls({ color: 0x0e1014, roughness: 0.90, metalness: 0.04, side: 2 }));
      var matChrome = applyCarDiscard(new G.MatCls({ color: 0xf0f4fa, roughness: 0.10, metalness: 0.96, side: 2 }));
      var matSilverRib = applyCarDiscard(new G.MatCls({ color: 0x5c6573, roughness: 0.28, metalness: 0.76, side: 2 }));
      var matSpeaker = applyCarDiscard(new G.MatCls({
        color: 0xf0f4f8, map: makeSpeakerTex(), roughness: 0.24, metalness: 0.60, side: 2
      }));
      var matCenterShell = applyCarDiscard(new G.MatCls({
        color: 0xf4f7fc, roughness: 0.06, metalness: 0.08,
        clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.8,
        transparent: true, opacity: 0.42, depthWrite: false, side: 2
      }));

      var fresnel = makeFresnelMaps();
      var matRedShell = applyCarDiscard(new G.MatCls({
        color: 0xdc0a16, map: fresnel.map, bumpMap: fresnel.bump, bumpScale: 0.0045,
        emissive: 0x640004, emissiveIntensity: 0.45,
        roughness: 0.05, metalness: 0.05,
        clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.85,
        transparent: true, opacity: 0.62, depthWrite: false, side: 2
      }));
      var matBlueShell = applyCarDiscard(new G.MatCls({
        color: 0x0a3ce6, map: fresnel.map, bumpMap: fresnel.bump, bumpScale: 0.0045,
        emissive: 0x001a7a, emissiveIntensity: 0.45,
        roughness: 0.05, metalness: 0.05,
        clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.85,
        transparent: true, opacity: 0.62, depthWrite: false, side: 2
      }));

      var matRedLedA = applyCarDiscard(new G.MatCls({ color: 0xff3b2f, emissive: 0xff1608, emissiveIntensity: 2.2, roughness: 0.18, metalness: 0.1, side: 2 }));
      var matRedLedB = applyCarDiscard(new G.MatCls({ color: 0xff3b2f, emissive: 0xff1608, emissiveIntensity: 1.8, roughness: 0.18, metalness: 0.1, side: 2 }));
      var matBlueLedA = applyCarDiscard(new G.MatCls({ color: 0x2e82ff, emissive: 0x145eff, emissiveIntensity: 2.4, roughness: 0.18, metalness: 0.1, side: 2 }));
      var matBlueLedB = applyCarDiscard(new G.MatCls({ color: 0x2e82ff, emissive: 0x145eff, emissiveIntensity: 2.0, roughness: 0.18, metalness: 0.1, side: 2 }));
      var matWhiteLed = applyCarDiscard(new G.MatCls({ color: 0xffffff, emissive: 0xf0f7ff, emissiveIntensity: 2.0, roughness: 0.15, metalness: 0.1, side: 2 }));

      var halfW = Wb * 0.5;
      var centerHalfW = Wb * 0.125;
      var collarW = Wb * 0.011;

      /* 1. 连续流线铝制底梁 + 内部散热脊 */
      var archStations = [];
      for (var ai = 0; ai <= 16; ai++) {
        var frac = -1 + 2 * ai / 16;
        var wPos = frac * (halfW * 0.90);
        var arch = -0.008 * scale * (frac * frac);
        archStations.push({ w: wPos, sL: Db * (1 - 0.12 * frac * frac), sU: Hb * 0.16, archU: barBaseU - Hb * 0.14 + arch });
      }
      addPart(buildLoftGeo(archStations, [[-0.42, 0], [0.42, 0], [0.46, 1], [-0.46, 1]], true, true), matDarkAl, 0);
      addPart(makeBarBox(-(halfW * 0.84), halfW * 0.84, Db * 0.11, barBaseU + Hb * 0.12, barBaseU + Hb * 0.86), matDarkAl, 0);

      /* 2. 双侧固定支架、橡胶垫及不锈钢六角紧固螺栓 */
      [-1, 1].forEach(function (side) {
        var wIn = side * halfW * 0.65;
        var wOut = side * halfW * 0.87;
        var wA = Math.min(wIn, wOut), wB = Math.max(wIn, wOut);
        var wMid = (wA + wB) * 0.5;
        var rUA = sampleRoofU(wA) - 0.004 * scale;
        var rUB = sampleRoofU(wB) - 0.004 * scale;
        var barMidFrac = Math.abs(wMid) / (halfW * 0.90);
        var barUnderside = barBaseU - Hb * 0.10 - 0.008 * scale * (barMidFrac * barMidFrac);

        var padH = 0.009 * scale;
        var padProf = [[-Db * 0.44, 0], [Db * 0.44, 0], [Db * 0.40, padH], [-Db * 0.40, padH]];
        addPart(buildLoftGeo(
          [{ w: wA, sL: 1, sU: 1, archU: rUA }, { w: wB, sL: 1, sU: 1, archU: rUB }],
          padProf, true, true
        ), matRubber, 0);

        var stFoot = [
          { w: wA + 0.008 * scale, sL: 1, sU: 1, archU: rUA + padH * 0.7 },
          { w: wB - 0.008 * scale, sL: 1, sU: 1, archU: rUB + padH * 0.7 }
        ];
        var hFootA = Math.max(0.005 * scale, barUnderside - (rUA + padH * 0.7) + 0.003 * scale);
        var hFootB = Math.max(0.005 * scale, barUnderside - (rUB + padH * 0.7) + 0.003 * scale);
        var fProf = [
          [-Db * 0.36, 0], [Db * 0.36, 0],
          [Db * 0.30, (hFootA + hFootB) * 0.5], [-Db * 0.30, (hFootA + hFootB) * 0.5]
        ];
        addPart(buildLoftGeo(stFoot, fProf, true, true), matDarkAl, 0);

        // 不锈钢夹具螺栓细节
        var boltU = rUA + padH * 0.8 + (hFootA + hFootB) * 0.25;
        addPart(makeBarBox(wMid - 0.032 * scale, wMid - 0.020 * scale, Db * 0.34, boltU - 0.003 * scale, boltU + 0.003 * scale), matChrome, 1);
        addPart(makeBarBox(wMid + 0.020 * scale, wMid + 0.032 * scale, Db * 0.34, boltU - 0.003 * scale, boltU + 0.003 * scale), matChrome, 1);
      });

      /* 3. 中央警笛百叶格栅 + 上下镀铬装饰边条 + 镀铬分隔环 */
      var cW0 = -(centerHalfW - collarW * 0.5), cW1 = (centerHalfW - collarW * 0.5);
      var centerStations = [
        { w: cW0, sL: Db * 0.94, sU: Hb * 0.92, archU: barBaseU + Hb * 0.04 },
        { w: 0,   sL: Db * 0.96, sU: Hb * 0.94, archU: barBaseU + Hb * 0.04 },
        { w: cW1, sL: Db * 0.94, sU: Hb * 0.92, archU: barBaseU + Hb * 0.04 }
      ];
      addPart(buildLoftGeo(centerStations, aeroProfile, true, true), matSpeaker, 0);

      var numLouvers = 16;
      for (var lv = 0; lv < numLouvers; lv++) {
        var lw = cW0 + (cW1 - cW0) * ((lv + 0.5) / numLouvers);
        addPart(makeBarBox(lw - 0.0012 * scale, lw + 0.0012 * scale, Db * 0.47, barBaseU + Hb * 0.12, barBaseU + Hb * 0.98), matSilverRib, 1);
      }
      // 中段上下亮铬横压条
      addPart(makeBarBox(cW0, cW1, Db * 0.44, barBaseU + Hb * 0.02, barBaseU + Hb * 0.10), matChrome, 1);
      addPart(makeBarBox(cW0, cW1, Db * 0.32, barBaseU + Hb * 0.94, barBaseU + Hb * 1.02), matChrome, 1);

      var centerOuterStations = [
        { w: cW0, sL: Db * 1.01, sU: Hb * 1.00, archU: barBaseU },
        { w: 0,   sL: Db * 1.02, sU: Hb * 1.02, archU: barBaseU },
        { w: cW1, sL: Db * 1.01, sU: Hb * 1.00, archU: barBaseU }
      ];
      addPart(buildLoftGeo(centerOuterStations, aeroProfile, false, false), matCenterShell, 2);

      [-1, 1].forEach(function (sd) {
        var rc0 = sd * (centerHalfW - collarW * 0.5);
        var rc1 = sd * (centerHalfW + collarW * 0.5);
        var sA = Math.min(rc0, rc1), sB = Math.max(rc0, rc1);
        addPart(buildLoftGeo([
          { w: sA, sL: Db * 1.028, sU: Hb * 1.035, archU: barBaseU - Hb * 0.012 },
          { w: sB, sL: Db * 1.028, sU: Hb * 1.035, archU: barBaseU - Hb * 0.012 }
        ], aeroProfile, true, true), matChrome, 1);
      });

      /* 4. 左右红/蓝主灯翼（双排高密度 LED 反光碗 + 内部隔断 + 白色辅助照明条 + 菲涅尔透明外罩） */
      function buildWing(sign, shellMat, ledMatA, ledMatB) {
        var wStart = sign * (centerHalfW + collarW * 0.5);
        var wEnd = sign * halfW;
        var span = wEnd - wStart;

        var podSpecs = [
          { f0: 0.06, f1: 0.33, mat: ledMatA, dFrac: 0.365 },
          { f0: 0.38, f1: 0.67, mat: ledMatB, dFrac: 0.355 },
          { f0: 0.72, f1: 0.89, mat: ledMatA, dFrac: 0.285 }
        ];
        for (var pk = 0; pk < podSpecs.length; pk++) {
          var ps = podSpecs[pk];
          var pw0 = wStart + span * ps.f0;
          var pw1 = wStart + span * ps.f1;
          var aW = Math.min(pw0, pw1), bW = Math.max(pw0, pw1);
          var fMid = (ps.f0 + ps.f1) * 0.5;
          var archMid = -0.007 * scale * (fMid * fMid);
          var hLo = barBaseU + Hb * 0.19 + archMid;
          var hHi = barBaseU + Hb * 0.82 + archMid;
          var hMid = (hLo + hHi) * 0.5;

          // 镀铬反光碗背框
          addPart(makeBarBox(aW, bW, Db * (ps.dFrac - 0.03), hLo - Hb * 0.05, hHi + Hb * 0.04), matChrome, 0);
          // 双排 LED 发光灯条（上下两道高密灯珠条，质感更精细）
          addPart(makeBarBox(aW + 0.004 * scale, bW - 0.004 * scale, Db * ps.dFrac, hLo + Hb * 0.04, hMid - Hb * 0.03), ps.mat, 1);
          addPart(makeBarBox(aW + 0.004 * scale, bW - 0.004 * scale, Db * ps.dFrac, hMid + Hb * 0.03, hHi - Hb * 0.04), ps.mat, 1);
        }

        // 模块间金属隔断肋
        [0.355, 0.695].forEach(function (df) {
          var dw = wStart + span * df;
          addPart(makeBarBox(dw - 0.0025 * scale, dw + 0.0025 * scale, Db * 0.39, barBaseU + Hb * 0.14, barBaseU + Hb * 0.86), matDarkAl, 1);
        });

        // 前/后下部白色矩形辅助照明 LED 窗口
        var wkA = wStart + span * 0.38, wkB = wStart + span * 0.66;
        var wa = Math.min(wkA, wkB), wb = Math.max(wkA, wkB);
        addPart(makeBarBox(wa - 0.003 * scale, wb + 0.003 * scale, Db * 0.415, barBaseU + Hb * 0.14, barBaseU + Hb * 0.36), matChrome, 1);
        addPart(makeBarBox(wa, wb, Db * 0.43, barBaseU + Hb * 0.17, barBaseU + Hb * 0.33), matWhiteLed, 1);

        // 外端侧向巷道白灯
        var sideIn = wStart + span * 0.85, sideOut = wStart + span * 0.945;
        var sa = Math.min(sideIn, sideOut), sb = Math.max(sideIn, sideOut);
        addPart(makeBarBox(sa, sb, Db * 0.22, barBaseU + Hb * 0.28, barBaseU + Hb * 0.50), matWhiteLed, 1);

        var wingFactors = [
          { f: 0.00, sL: 1.00, sU: 1.00, arch: 0.000 },
          { f: 0.45, sL: 0.99, sU: 0.99, arch: -0.002 },
          { f: 0.78, sL: 0.95, sU: 0.94, arch: -0.005 },
          { f: 0.90, sL: 0.84, sU: 0.80, arch: -0.004 },
          { f: 0.97, sL: 0.64, sU: 0.54, arch: 0.000 },
          { f: 1.00, sL: 0.46, sU: 0.34, arch: 0.002 }
        ];
        var sts = [];
        for (var wf = 0; wf < wingFactors.length; wf++) {
          var item = wingFactors[wf];
          sts.push({
            w: wStart + span * item.f,
            sL: Db * item.sL,
            sU: Hb * item.sU,
            archU: barBaseU + item.arch * scale
          });
        }
        if (sts[0].w > sts[sts.length - 1].w) sts.reverse();
        addPart(buildLoftGeo(sts, aeroProfile, true, true), shellMat, 2);
      }

      buildWing(1, matRedShell, matRedLedA, matRedLedB);
      buildWing(-1, matBlueShell, matBlueLedA, matBlueLedB);

      /* 5. 警灯体积辉光、车顶反光光斑、动态点光源 & 湿滑地面光效反射 */
      fxGroup = new G.GrpCls();
      fxGroup.name = 'policeLightFx';

      var redFloorTex = makeWetFloorGlowTex(255, 36, 28, 1);
      var blueFloorTex = makeWetFloorGlowTex(36, 125, 255, -1);

      function makeAdditiveGlowMat(tex, emiHex, emiInt, op) {
        return new G.MatCls({
          color: 0x000000,
          emissive: emiHex,
          emissiveMap: tex,
          emissiveIntensity: emiInt,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.0,
          transparent: true,
          opacity: op,
          blending: 2, // AdditiveBlending
          depthWrite: false,
          side: 2
        });
      }

      function makeAdditiveShellMat(emiHex, emiInt, op) {
        return new G.MatCls({
          color: 0x000000,
          emissive: emiHex,
          emissiveIntensity: emiInt,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.0,
          transparent: true,
          opacity: op,
          blending: 2,
          depthWrite: false,
          side: 2
        });
      }

      // 3D 体积辉光壳（包裹红蓝灯翼外围，360° 无平面片硬边，同步映入地面镜面反射）
      var haloRedMat = makeAdditiveShellMat(0xff2014, 1.1, 0.16);
      var haloBlueMat = makeAdditiveShellMat(0x1868ff, 1.2, 0.16);

      function buildWingHaloGeo(sign, expand) {
        var wStart = sign * (centerHalfW + collarW * 0.5);
        var wEnd = sign * halfW;
        var span = wEnd - wStart;
        var wingFactors = [
          { f: 0.00, sL: 1.00, sU: 1.00, arch: 0.000 },
          { f: 0.45, sL: 0.99, sU: 0.99, arch: -0.002 },
          { f: 0.78, sL: 0.95, sU: 0.94, arch: -0.005 },
          { f: 0.93, sL: 0.80, sU: 0.76, arch: -0.003 },
          { f: 1.01, sL: 0.52, sU: 0.40, arch: 0.002 }
        ];
        var sts = [];
        for (var wf = 0; wf < wingFactors.length; wf++) {
          var it = wingFactors[wf];
          sts.push({
            w: wStart + span * it.f,
            sL: Db * it.sL * expand,
            sU: Hb * it.sU * expand,
            archU: barBaseU + (it.arch * scale) - Hb * (expand - 1.0) * 0.45
          });
        }
        if (sts[0].w > sts[sts.length - 1].w) sts.reverse();
        return buildLoftGeo(sts, aeroProfile, true, true);
      }

      var wingMidW = (centerHalfW + halfW) * 0.5;
      var wingHalfSpan = (halfW - centerHalfW) * 0.56;

      function addHaloMesh(geo, mat, skipRef) {
        var m = new G.MeshCls(geo, mat);
        m.frustumCulled = false;
        m.renderOrder = 3;
        if (!skipRef && Ne.PlaneReflectLayer !== undefined) m.layers.enable(Ne.PlaneReflectLayer);
        fxGroup.add(m);
        return m;
      }

      addHaloMesh(buildWingHaloGeo(1, 1.09), haloRedMat, false);
      addHaloMesh(buildWingHaloGeo(1, 1.22), haloRedMat, false);
      addHaloMesh(buildWingHaloGeo(-1, 1.09), haloBlueMat, false);
      addHaloMesh(buildWingHaloGeo(-1, 1.22), haloBlueMat, false);

      // 地面各向异性水渍反射光影（贴合车侧地面水渍，零圆形/椭圆，上帝雷达视图自动隐藏以免干扰雷达纹）
      var floorGlowRedMat = makeAdditiveGlowMat(redFloorTex, 0xff2216, 0.55, 0.14);
      var floorGlowBlueMat = makeAdditiveGlowMat(blueFloorTex, 0x1e74ff, 0.62, 0.14);
      var floorY = G.floorU + 0.004 * scale;
      addHaloMesh(makeQuadPlane(1.18 * scale, 0.85 * scale, 0.05 * scale, 1.95 * scale, floorY, 0, 'U'), floorGlowRedMat, true);
      addHaloMesh(makeQuadPlane(-1.18 * scale, 0.85 * scale, 0.05 * scale, 1.95 * scale, floorY, 0, 'U'), floorGlowBlueMat, true);

      // 动态 3D PointLight（真实照亮车顶白边、后视镜与引擎盖）
      var ptRed = null, ptBlue = null;
      if (PointLightCls) {
        ptRed = new PointLightCls(0xff2216, 0, 4.4 * scale, 2);
        var pR = toCarVec(0, barBaseU + Hb * 1.8, wingMidW);
        ptRed.position.set(pR[0], pR[1], pR[2]);
        fxGroup.add(ptRed);

        ptBlue = new PointLightCls(0x1a6cff, 0, 4.4 * scale, 2);
        var pB = toCarVec(0, barBaseU + Hb * 1.8, -wingMidW);
        ptBlue.position.set(pB[0], pB[1], pB[2]);
        fxGroup.add(ptBlue);
      }

      flashTargets = [
        { mat: matRedLedA, base: 1.5, amp: 3.4, side: 1, sub: 0 },
        { mat: matRedLedB, base: 1.4, amp: 3.2, side: 1, sub: 1 },
        { mat: matBlueLedA, base: 1.6, amp: 3.6, side: -1, sub: 0 },
        { mat: matBlueLedB, base: 1.5, amp: 3.4, side: -1, sub: 1 }
      ];

      fxFadeables = [
        { mat: haloRedMat, baseInt: 0.65, ampInt: 1.15, baseOp: 0.05, ampOp: 0.09, side: 1 },
        { mat: haloBlueMat, baseInt: 0.72, ampInt: 1.25, baseOp: 0.05, ampOp: 0.09, side: -1 },
        { mat: floorGlowRedMat, baseInt: 0.35, ampInt: 0.60, baseOp: 0.04, ampOp: 0.14, side: 1, isFloor: true },
        { mat: floorGlowBlueMat, baseInt: 0.40, ampInt: 0.68, baseOp: 0.04, ampOp: 0.14, side: -1, isFloor: true }
      ];

      fxGroup.userData = { ptRed: ptRed, ptBlue: ptBlue };
      shellMats = { red: matRedShell, blue: matBlueShell };

      grp.visible = false;
      fxGroup.visible = false;
      root.add(grp);
      root.add(fxGroup);
      lightBar = grp;
    }

    /* 真实警灯双闪爆闪波形（红蓝交替双脉冲，保留饱满底亮，绝不黑灯） */
    function strobeEnvelope(phase) {
      // phase ∈ [0, 1)
      if (phase < 0.08) return Math.sin(phase / 0.08 * Math.PI);
      if (phase > 0.14 && phase < 0.24) return Math.sin((phase - 0.14) / 0.10 * Math.PI);
      if (phase > 0.29 && phase < 0.38) return 0.75 * Math.sin((phase - 0.29) / 0.09 * Math.PI);
      return 0.0;
    }

    /* 真实警笛 MP3 播放器（Web Audio 无缝循环 + 渐入渐出 + 随视角距离动态音量） */
    var sirenEngine = (function () {
      var baseDir = location.pathname.replace(/[^\/]*$/, '');
      var sirenUrl = baseDir + '1.0.1/audio/police_siren.mp3';
      var ctx = null, rawBuf = null, audioBuf = null, loading = false;
      var srcNode = null, fadeGain = null, distGain = null, stopTimer = null;
      var wantPlaying = false, activeFadeTarget = 0;

      function ensureCtx() {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') {
          try {
            ctx.resume().then(function () {
              if (wantPlaying && audioBuf && !srcNode) launchSource();
            });
          } catch (e) {}
        }
        return ctx;
      }

      // 裁除 MP3 首尾极微弱静音，确保无限循环零卡顿
      function trimSilence(ac, buf) {
        var ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
        var thr = 0.002, s0 = 0, s1 = len - 1;
        var c0 = buf.getChannelData(0);
        while (s0 < len && Math.abs(c0[s0]) < thr) s0++;
        while (s1 > s0 && Math.abs(c0[s1]) < thr) s1--;
        var outLen = Math.max(1, s1 - s0 + 1);
        if (outLen > len - Math.floor(sr * 0.02)) return buf;
        var trimmed = ac.createBuffer(ch, outLen, sr);
        for (var c = 0; c < ch; c++) {
          trimmed.getChannelData(c).set(buf.getChannelData(c).subarray(s0, s1 + 1));
        }
        return trimmed;
      }

      function prefetch() {
        if (rawBuf || loading) return;
        loading = true;
        fetch(sirenUrl)
          .then(function (r) { return r.arrayBuffer(); })
          .then(function (ab) {
            rawBuf = ab;
            loading = false;
            if (ctx && !audioBuf) decodeAndMaybePlay();
          })
          .catch(function (e) { loading = false; dbg('警笛音频加载失败: ' + e.message); });
      }

      function decodeAndMaybePlay() {
        if (!ctx || !rawBuf || audioBuf) return;
        var copy = rawBuf.slice(0);
        ctx.decodeAudioData(copy, function (decoded) {
          audioBuf = trimSilence(ctx, decoded);
          if (wantPlaying && !srcNode) launchSource();
        }, function (err) { dbg('警笛解码失败: ' + err); });
      }

      function computeDistGain() {
        var d = (Ne && typeof Ne.u_cameraDist === 'number' && Ne.u_cameraDist > 0) ? Ne.u_cameraDist : 7.0;
        d = Math.max(2.5, d);
        var vol = 0.42 * Math.pow(3.2 / (d + 0.4), 0.92);
        return Math.max(0.025, Math.min(0.45, vol));
      }

      function launchSource() {
        if (!ctx || !audioBuf) return;
        if (!fadeGain) {
          fadeGain = ctx.createGain();
          fadeGain.gain.setValueAtTime(0.0, ctx.currentTime);
          distGain = ctx.createGain();
          distGain.gain.setValueAtTime(computeDistGain(), ctx.currentTime);
          fadeGain.connect(distGain);
          distGain.connect(ctx.destination);
        }
        if (!srcNode) {
          srcNode = ctx.createBufferSource();
          srcNode.buffer = audioBuf;
          srcNode.loop = true;
          srcNode.connect(fadeGain);
          srcNode.start(0);
        }
        if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
        var t = ctx.currentTime;
        fadeGain.gain.cancelScheduledValues(t);
        fadeGain.gain.setValueAtTime(fadeGain.gain.value, t);
        fadeGain.gain.linearRampToValueAtTime(1.0, t + 0.45);
        activeFadeTarget = 1;
      }

      function updateDistanceVolume() {
        if (!ctx || !distGain || !wantPlaying) return;
        distGain.gain.setTargetAtTime(computeDistGain(), ctx.currentTime, 0.06);
      }

      function start() {
        wantPlaying = true;
        var ac = ensureCtx();
        if (!ac) return;
        if (!rawBuf) prefetch();
        if (audioBuf) {
          launchSource();
        } else if (rawBuf) {
          decodeAndMaybePlay();
        }
      }
      prefetch();

      function stop() {
        wantPlaying = false;
        if (!ctx || !fadeGain || !srcNode) return;
        var t = ctx.currentTime;
        fadeGain.gain.cancelScheduledValues(t);
        fadeGain.gain.setValueAtTime(fadeGain.gain.value, t);
        fadeGain.gain.linearRampToValueAtTime(0.0, t + 0.45);
        activeFadeTarget = 0;
        if (stopTimer) clearTimeout(stopTimer);
        stopTimer = setTimeout(function () {
          stopTimer = null;
          if (!wantPlaying && srcNode) {
            try { srcNode.stop(); srcNode.disconnect(); } catch (e) {}
            srcNode = null;
          }
        }, 480);
      }

      prefetch();
      return { start: start, stop: stop, updateDistanceVolume: updateDistanceVolume };
    })();

    function startLightBarAnim() {
      if (animHandle) return;
      function tick(now) {
        if (!lightBar || !lightBar.visible) {
          if (fxGroup && fxGroup.userData) {
            if (fxGroup.userData.ptRed) fxGroup.userData.ptRed.intensity = 0;
            if (fxGroup.userData.ptBlue) fxGroup.userData.ptBlue.intensity = 0;
          }
          animHandle = null;
          return;
        }

        // 实时同步警笛音量与相机距离（滑轮缩放远近时音浪随之强弱变化）
        sirenEngine.updateDistanceVolume();

        // 与风阻长按车身溶解动画 u_car_discard 完全同步
        var disc = (Ne.u_car_discard && typeof Ne.u_car_discard.value === 'number') ? Ne.u_car_discard.value : 1.0;
        var glowFade = Math.max(0, Math.min(1, (disc - 0.42) / 0.24));

        if (!lightsOn) {
          if (fxGroup) fxGroup.visible = false;
          if (shellMats) {
            shellMats.red.emissiveIntensity = 0.05;
            shellMats.blue.emissiveIntensity = 0.05;
          }
          for (var i0 = 0; i0 < flashTargets.length; i0++) {
            flashTargets[i0].mat.emissiveIntensity = 0.0;
          }
          if (fxGroup && fxGroup.userData) {
            if (fxGroup.userData.ptRed) fxGroup.userData.ptRed.intensity = 0;
            if (fxGroup.userData.ptBlue) fxGroup.userData.ptBlue.intensity = 0;
          }
          animHandle = requestAnimationFrame(tick);
          return;
        }

        if (shellMats) {
          shellMats.red.emissiveIntensity = 0.45;
          shellMats.blue.emissiveIntensity = 0.45;
        }
        if (fxGroup) fxGroup.visible = glowFade > 0.01;

        var cyc = (now * 0.00105) % 1.0;
        var redPulse = strobeEnvelope(cyc);
        var bluePulse = strobeEnvelope((cyc + 0.50) % 1.0);

        for (var i = 0; i < flashTargets.length; i++) {
          var ft = flashTargets[i];
          var p = (ft.side > 0) ? redPulse : bluePulse;
          if (ft.sub === 1) p = 0.75 * p + 0.25 * ((ft.side > 0) ? strobeEnvelope((cyc + 0.06) % 1.0) : strobeEnvelope((cyc + 0.56) % 1.0));
          ft.mat.emissiveIntensity = (ft.base + ft.amp * p) * Math.max(0.05, glowFade);
        }

        var isRadar = (Ct && Ct.currentShowingState === 5);
        for (var j = 0; j < fxFadeables.length; j++) {
          var fx = fxFadeables[j];
          var fp = (fx.side > 0) ? redPulse : bluePulse;
          // 雷达俯视模式完全隐藏地面光斑，保持雷达地面洁净；其余视角呈现优雅微光水渍反射
          var fMult = (fx.isFloor && isRadar) ? 0.0 : 1.0;
          fx.mat.emissiveIntensity = (fx.baseInt + fx.ampInt * fp) * glowFade * fMult;
          fx.mat.opacity = (fx.baseOp + fx.ampOp * fp) * glowFade * fMult;
        }

        if (fxGroup && fxGroup.userData) {
          if (fxGroup.userData.ptRed) fxGroup.userData.ptRed.intensity = (0.55 + 1.55 * redPulse) * glowFade;
          if (fxGroup.userData.ptBlue) fxGroup.userData.ptBlue.intensity = (0.65 + 1.75 * bluePulse) * glowFade;
        }

        animHandle = requestAnimationFrame(tick);
      }
      animHandle = requestAnimationFrame(tick);
    }

    function stopLightBarAnim() {
      if (animHandle) { cancelAnimationFrame(animHandle); animHandle = null; }
      if (fxGroup && fxGroup.userData) {
        if (fxGroup.userData.ptRed) fxGroup.userData.ptRed.intensity = 0;
        if (fxGroup.userData.ptBlue) fxGroup.userData.ptBlue.intensity = 0;
      }
    }

    /* ------------------------------------------- 右下角警灯与警笛控制栏 */
    function ensurePoliceUI() {
      if (uiRefs) return uiRefs;
      var wrap = document.createElement('div');
      wrap.className = 'police-controls';

      var btnLight = document.createElement('button');
      btnLight.type = 'button';
      btnLight.className = 'pc-btn active-light';
      btnLight.title = '警灯开关';
      btnLight.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M7 14h10l-1.2-6.5A2 2 0 0 0 13.8 6h-3.6a2 2 0 0 0-2 1.5L7 14z"/>' +
        '<path d="M5 17h14"/><path d="M12 2v2"/><path d="M4.2 5.2l1.4 1.4"/><path d="M19.8 5.2l-1.4 1.4"/>' +
        '</svg><span>警灯</span>';

      var btnSiren = document.createElement('button');
      btnSiren.type = 'button';
      btnSiren.className = 'pc-btn';
      btnSiren.title = '中国警笛声效开关';
      btnSiren.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
        '<path class="w1" d="M15.5 8.5a5 5 0 0 1 0 7"/><path class="w2" d="M19 5a10 10 0 0 1 0 14"/>' +
        '</svg><span>警笛</span>';

      function stopEvt(e) { e.stopPropagation(); }
      ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart'].forEach(function (ev) {
        wrap.addEventListener(ev, stopEvt);
      });

      btnLight.addEventListener('click', function (e) {
        e.stopPropagation();
        lightsOn = !lightsOn;
        syncUI();
      });

      btnSiren.addEventListener('click', function (e) {
        e.stopPropagation();
        sirenOn = !sirenOn;
        var active = (currentCarModel === 'su7' && isPoliceActive) || (currentCarModel === 'ultra' && ultraPoliceActive);
        if (sirenOn && active) sirenEngine.start();
        else sirenEngine.stop();
        syncUI();
      });

      wrap.appendChild(btnLight);
      wrap.appendChild(btnSiren);
      document.body.appendChild(wrap);
      uiRefs = { wrap: wrap, btnLight: btnLight, btnSiren: btnSiren };
      return uiRefs;
    }

    var currentCarModel = 'su7';
    var ultraPoliceActive = false;
    function syncUI(fxOverride) {
      var ui = ensurePoliceUI();
      var stateOk = !Ct || (Ct.currentShowingState >= 2); // State1..State4
      var active = (currentCarModel === 'su7' && isPoliceActive) || (currentCarModel === 'ultra' && ultraPoliceActive);
      var show = active && stateOk;
      ui.wrap.style.display = show ? 'flex' : 'none';
      var inFx = (typeof fxOverride === 'boolean') ? fxOverride : !!(Ct && Ct.isInClickEffect);
      ui.wrap.style.opacity = inFx ? '0' : '1';
      ui.wrap.style.pointerEvents = inFx ? 'none' : 'auto';

      ui.btnLight.className = 'pc-btn' + (lightsOn ? ' active-light' : '');
      ui.btnSiren.className = 'pc-btn' + (sirenOn ? ' active-siren' : '');
      var w1 = ui.btnSiren.querySelector('.w1'), w2 = ui.btnSiren.querySelector('.w2');
      if (w1) w1.style.opacity = sirenOn ? '1' : '0.25';
      if (w2) w2.style.opacity = sirenOn ? '1' : '0.25';
    }

    /* ------------------------------------------------------- 事件：切换皮肤 */
    if (Ct && typeof Ct.on === 'function') {
      Ct.on(Ct.CHANGECOLOR, function (col, tcar) {
        var isP = (tcar === ref);
        isPoliceActive = isP;
        if (lightBar) lightBar.visible = isP;
        if (fxGroup) fxGroup.visible = isP && lightsOn;
        if (decalGroup) decalGroup.visible = isP;
        if (isP) {
          startLightBarAnim();
          if (sirenOn) sirenEngine.start();
        } else {
          stopLightBarAnim();
          sirenEngine.stop();
          sirenOn = false;
        }
        syncUI();
        dbg('CHANGE police=' + isP);
      });
      Ct.on(Ct.UPDATESHOWINGSTATE, function () { syncUI(); });
      Ct.on('SWITCH_CAR_MODEL', function (modelId) {
        currentCarModel = modelId || 'su7';
        var ultraTarget = window.__SU7_POLICE && window.__SU7_POLICE.ultraSilverNode;
        var active = (currentCarModel === 'su7' && isPoliceActive) || (currentCarModel === 'ultra' && ultraPoliceActive);
        var host = (currentCarModel === 'ultra' && ultraPoliceActive && ultraTarget) ? ultraTarget : root;
        if (lightBar && lightBar.parent !== host && host && typeof host.add === 'function') host.add(lightBar);
        if (fxGroup && fxGroup.parent !== host && host && typeof host.add === 'function') host.add(fxGroup);
        if (lightBar) {
          lightBar.visible = active;
          lightBar.position.y = (currentCarModel === 'ultra' && ultraPoliceActive) ? 0.025 : 0;
        }
        if (fxGroup) fxGroup.visible = active && lightsOn;
        if (!active) {
          stopLightBarAnim();
          sirenEngine.stop();
        } else {
          startLightBarAnim();
          if (sirenOn) sirenEngine.start();
        }
        syncUI();
      });

      window.__SU7_POLICE.api = {
        drawSideSymmetric: drawSideSymmetric,
        buildSurfaceDecal: buildSurfaceDecal,
        createHoodTex: createHoodTex,
        createBadgeTex: createBadgeTex,
        createGongAnTex: createGongAnTex,
        applyCarDiscard: applyCarDiscard,
        buildLightBar: buildLightBar,
        startLightBarAnim: startLightBarAnim,
        stopLightBarAnim: stopLightBarAnim,
        sirenEngine: sirenEngine,
        setLights: function (on) {
          lightsOn = !!on;
          syncUI();
        },
        setSiren: function (on) {
          sirenOn = !!on;
          var active = (currentCarModel === 'su7' && isPoliceActive) || (currentCarModel === 'ultra' && ultraPoliceActive);
          if (sirenOn && active) sirenEngine.start();
          else sirenEngine.stop();
          syncUI();
        },
        setUltraPoliceActive: function (on) {
          ultraPoliceActive = !!on;
          var ultraTarget = window.__SU7_POLICE && window.__SU7_POLICE.ultraSilverNode;
          var useUltra = ultraPoliceActive && currentCarModel === 'ultra' && ultraTarget;
          var host = useUltra ? ultraTarget : root;
          if (lightBar && lightBar.parent !== host && host && typeof host.add === 'function') host.add(lightBar);
          if (fxGroup && fxGroup.parent !== host && host && typeof host.add === 'function') host.add(fxGroup);
          var showBar = (currentCarModel === 'ultra') ? ultraPoliceActive : isPoliceActive;
          if (lightBar) {
            lightBar.visible = showBar;
            lightBar.position.y = useUltra ? 0.025 : 0;
          }
          if (fxGroup) fxGroup.visible = showBar && lightsOn;
          if (showBar) {
            startLightBarAnim();
            if (sirenOn) sirenEngine.start();
          } else {
            stopLightBarAnim();
            sirenEngine.stop();
            sirenOn = false;
          }
          syncUI();
        }
      };
      var preFxLightsOn = null, preFxSirenOn = null;
      Ct.on(Ct.CLICKEFFECT, function (inFx) {
        // 进入动画前若未开启则自动开启、退出时自动关闭；若进入前已开启则保持开启
        var active = (currentCarModel === 'su7' && isPoliceActive) || (currentCarModel === 'ultra' && ultraPoliceActive);
        if (active) {
          if (inFx) {
            preFxLightsOn = lightsOn;
            preFxSirenOn = sirenOn;
            if (!lightsOn) {
              lightsOn = true;
              startLightBarAnim();
            }
            if (!sirenOn) {
              sirenOn = true;
              sirenEngine.start();
            }
          } else {
            if (preFxLightsOn === false) {
              lightsOn = false;
            }
            if (preFxSirenOn === false) {
              sirenOn = false;
              sirenEngine.stop();
            }
            preFxLightsOn = null;
            preFxSirenOn = null;
          }
        }
        syncUI(!!inFx);
      });
    }

    (function markSwatch(tries) {
      var bars = document.querySelectorAll('.ColorBar-content .Bar');
      var baseDir = location.pathname.replace(/[^\/]*$/, '');
      for (var i = 0; i < bars.length; i++) {
        var bg = bars[i].style.backgroundImage || '';
        if (bg.indexOf('police') >= 0) {
          bars[i].style.backgroundImage = 'url("' + baseDir + '1.0.1/icon/police.webp?v=3")';
          bars[i].style.backgroundColor = 'transparent';
          bars[i].style.backgroundSize = '100% 100%';
          bars[i].style.backgroundRepeat = 'no-repeat';
          bars[i].style.backgroundPosition = 'center';
          if (!bars[i].title) bars[i].title = '警车';
          dbg('swatch @' + i + '/' + bars.length);
          return;
        }
      }
      if (tries > 0) setTimeout(function () { markSwatch(tries - 1); }, 350);
    })(30);

    waitReady();
  }

  (function waitHook(tries) {
    if (window.__SU7_POLICE) {
      try { boot(window.__SU7_POLICE); } catch (e) { console.error('[police]', e); }
      return;
    }
    if (tries <= 0) { console.error('[police] 未找到 __SU7_POLICE 钩子'); return; }
    setTimeout(function () { waitHook(tries - 1); }, 100);
  })(150);
})();
