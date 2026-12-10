// Graphite shell & tube heat exchanger, modelled in code and driven by scroll.
// Ported from lab/graphite-hx.js for the home page's Services section, which
// imports it lazily. Units are metres-ish; the exchanger's axis is x, its front
// faces +z. Every DOM lookup is scoped to `root`; the site's LenisProvider owns
// smooth scrolling and keeps ScrollTrigger in step with it.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { shapes } from "./hxShapes.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// root: the <section> holding the canvas, label layer, chapters and rail.
// labelText: the 3D callout strings in the current language (see Services.tsx).
// scrollTo(y): smooth scroll for the chapter rail.
// onReady(): first frame is on screen.
// Throws if WebGL is unavailable; the caller falls back to plain text.
export async function mountExchanger(root, { context, labelText, scrollTo, onReady, isCancelled }) {
  const canvas = root.querySelector("canvas");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Deterministic noise so every load looks the same.
  let seed = 20180;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // The build runs while the visitor is still scrolling the sections above, so
  // it is cut into slices. Between slices the page gets a frame, and while the
  // visitor is mid-scroll the next slice waits (at most 300 ms) for a pause.
  // Done in one go it froze the scroll twice, ~0.4 s each. The waiting has a
  // 1 s budget for the whole build: with ~60 slices, someone scrolling
  // steadily down got here to a blank stage for 15-20 s.
  // Smooth scrolling (Lenis: not on touch or with reduced motion, as in
  // LenisProvider) eases out for up to a second after the wheel stops. Its
  // tail, under 120px/s, doesn't count: waiting that out spent the budget on a
  // page at rest. Speed, not pixels a frame, so 144Hz and 240Hz screens agree.
  const glides = !matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches;
  let lastScroll = 0, lastY = scrollY, lastT = performance.now(), waitLeft = 1000;
  const onScroll = () => {
    const now = performance.now();
    if (!glides || Math.abs(scrollY - lastY) >= 0.12 * Math.min(50, now - lastT)) lastScroll = now;
    lastY = scrollY;
    lastT = now;
  };
  addEventListener("scroll", onScroll, { passive: true });
  // Leaving the page mid-build (a hero button, say) cancels it: the next slice
  // undoes what the build has set up so far and throws, instead of the rest of
  // the build running on a detached section over the next page.
  const undo = [() => removeEventListener("scroll", onScroll)];
  const bail = () => {
    if (!isCancelled?.()) return;
    undo.forEach((f) => f());
    throw new Error("cancelled");
  };
  const breathe = () => new Promise((resolve) => {
    const start = performance.now();
    let prev = start;
    const check = (t) => {
      if (t - lastScroll > 120 || t - start > 300 || waitLeft <= 0) return setTimeout(resolve);
      waitLeft -= t - prev;
      prev = t;
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }).then(bail);

  // ---------------------------------------------------------------- renderer
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, powerPreference: "high-performance" });
  undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); });
  // Its error checks ask the GPU for each shader's log on first use, a
  // round trip that waits behind whatever the GPU is busy with.
  renderer.debug.checkShaderErrors = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);

  const PAPER = new THREE.Color("#F5F5F0");
  const INK = new THREE.Color("#000000");
  const HOT = new THREE.Color("#ff6a2b");
  const HOT_END = new THREE.Color("#ffb347");
  const COLD = new THREE.Color("#4fc3ff");
  const COLD_END = new THREE.Color("#d6f0ff");

  // ------------------------------------------------- studio light, no addons
  // A box room with emissive softboxes, prefiltered once. This is what the
  // metal reflects, so it carries most of the realism.
  function studioScene() {
    const env = new THREE.Scene();
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(30, 16, 30),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(0.16, 0.16, 0.17) })
    );
    room.position.y = 5;
    env.add(room);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.55, 0.52) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.9;
    env.add(floor);
    const panel = (w, h, pos, k, tint = [1, 1, 1]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(tint[0] * k, tint[1] * k, tint[2] * k), side: THREE.DoubleSide })
      );
      m.position.set(...pos);
      m.lookAt(0, 0.5, 0);
      env.add(m);
    };
    panel(16, 7, [0, 12.5, 1], 3.4);                    // overhead softbox
    panel(3, 11, [-13, 4, 5], 5.0);                     // tall strip, left
    panel(3, 11, [13, 4, -4], 3.6, [1, 0.94, 0.88]);    // tall strip, right, warm
    panel(12, 2.2, [0, 2.5, 13.5], 1.8);                // low front fill
    panel(9, 3, [0, 4, -13.5], 2.6, [0.88, 0.94, 1]);   // back, cool
    return env;
  }
  await breathe();
  // Its shaders compile in the background first. Left to fromScene(), they
  // compiled on its first draws and held a frame for ~50 ms, mid-scroll if
  // the visitor was moving. Compiled into a render target, they get the state
  // fromScene() draws in (linear, no tone mapping), so it reuses them.
  const studio = studioScene();
  const studioTarget = new THREE.WebGLRenderTarget(1, 1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  renderer.setRenderTarget(studioTarget);
  const compiling = [renderer.compileAsync(studio, camera)];
  renderer.setRenderTarget(null);
  await breathe();
  // ponytail: its blur shader only exists inside fromScene(), so this takes
  // three r170's own steps to it (internals; skipped if an upgrade drops them,
  // and fromScene() then compiles it on the spot again). fromScene() reuses it.
  renderer.setRenderTarget(studioTarget);
  if (pmrem._allocateTargets && pmrem._setSize) {
    pmrem._setSize(256);
    pmrem._allocateTargets().dispose();
    if (pmrem._blurMaterial && pmrem._lodPlanes?.[0]) compiling.push(renderer.compileAsync(new THREE.Mesh(pmrem._lodPlanes[0], pmrem._blurMaterial), camera));
  }
  renderer.setRenderTarget(null);
  await Promise.all(compiling);
  studioTarget.dispose();
  await breathe();
  // fromScene(studio, 0.035), a few draws a slice: in one go it held a frame
  // for ~28 ms. Its blur passes are recorded, then replayed in the same order.
  // ponytail: r170 internals again; plain fromScene() if an upgrade drops them.
  let envTarget;
  if (pmrem._setSize && pmrem._allocateTargets && pmrem._sceneToCubeUV && pmrem._blur && pmrem._applyPMREM && pmrem._cleanup) {
    pmrem._setSize(256);
    envTarget = pmrem._allocateTargets();
    envTarget.depthBuffer = true;
    pmrem._sceneToCubeUV(studio, 0.1, 100, envTarget);
    await breathe();
    pmrem._blur(envTarget, 0, 0, 0.035);
    const blurs = [];
    pmrem._blur = (...args) => blurs.push(args);
    pmrem._applyPMREM(envTarget);
    delete pmrem._blur;
    for (let i = 0; i < blurs.length; i++) {
      if (i % 3 === 0) await breathe();
      renderer.autoClear = false; // as _applyPMREM() has it
      pmrem._blur(...blurs[i]);
      renderer.autoClear = true;
    }
    pmrem._cleanup(envTarget);
  } else envTarget = pmrem.fromScene(studio, 0.035);
  scene.environment = envTarget.texture;
  pmrem.dispose();
  studio.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  await breathe();

  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(2.5, 8, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 5, bottom: -5, near: 1, far: 25 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.015;
  scene.add(key);
  const rimWarm = new THREE.DirectionalLight(0xff8a4a, 0);
  rimWarm.position.set(-5, 3.5, -4);
  const rimCool = new THREE.DirectionalLight(0x7cc8ff, 0);
  rimCool.position.set(6, 2, -3);
  scene.add(rimWarm, rimCool);

  // ------------------------------------------------------------- textures
  // Drawn into plain pixel arrays, not 2D canvases: the GPU paints a canvas
  // in one go when it is first uploaded (~80 ms for the grain), which held
  // the frames of whatever was moving on screen.
  // pixels(w, h, rgba): w x h of one opaque colour, as 0xAABBGGRR (little-endian).
  const pixels = (w, h, rgba) => {
    const d = new Uint8ClampedArray(w * h * 4);
    new Uint32Array(d.buffer).fill(rgba);
    return d;
  };
  // fillRect(x, y, rw, rh) of grey v at opacity a, anti-aliased the way a
  // canvas does it: each pixel blends by how much of it the rectangle covers.
  // Rows are top-down like a canvas's; the array is stored bottom-up, as a
  // canvas texture was uploaded (flipY).
  function rect(d, w, h, x, y, rw, rh, v, a = 1) {
    const x1 = Math.min(w, x + rw), y1 = Math.min(h, y + rh);
    for (let py = Math.max(0, Math.floor(y)); py < y1; py++) {
      const ay = a * (Math.min(py + 1, y + rh) - Math.max(py, y));
      for (let px = Math.max(0, Math.floor(x)); px < x1; px++) {
        const k = ay * (Math.min(px + 1, x + rw) - Math.max(px, x)), i = ((h - 1 - py) * w + px) * 4;
        d[i] = d[i + 1] = d[i + 2] = d[i] + (v - d[i]) * k;
      }
    }
  }
  function texture(d, w, h, repeat = [1, 1]) {
    const t = new THREE.DataTexture(d, w, h);
    Object.assign(t, {
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: maxAniso,
      magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true,
    });
    t.repeat.set(...repeat);
    return t;
  }
  // Greys by distance from the centre, as a radial gradient: stops [[t, v]], t = distance / r.
  const radial = (stops, t) => {
    let i = 1;
    while (i < stops.length - 1 && t > stops[i][0]) i++;
    const [t0, v0] = stops[i - 1], [t1, v1] = stops[i];
    return v0 + (v1 - v0) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  };
  // Brushed finish: a roughness map that varies across the grain only.
  const brushed = (() => {
    const d = pixels(1024, 4, 0xff000000);
    let v = 90;
    for (let x = 0; x < 1024; x++) {
      v = Math.min(118, Math.max(62, v + (rand() - 0.5) * 22));
      rect(d, 1024, 4, x, 0, 1, 4, v | 0);
    }
    return texture(d, 1024, 4, [4, 1]);
  })();
  await breathe();
  // Graphite grain: fine speckle, used for both roughness and bump.
  const grainPixels = pixels(512, 512, 0xff808080);
  for (let i = 0; i < 30000; i++) {
    const v = (95 + rand() * 70) | 0, s = 0.8 + rand() * 2.2;
    rect(grainPixels, 512, 512, rand() * 512, rand() * 512, s, s, v, 0.5);
    if (i % 10000 === 9999) await breathe();
  }
  const grainTexture = texture(grainPixels, 512, 512);
  const grain = (rx, ry) => { const t = grainTexture.clone(); t.repeat.set(rx, ry); return t; }; // one upload
  const dotSprite = (() => {
    const d = pixels(64, 64, 0xffffffff);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      d[(y * 64 + x) * 4 + 3] = radial([[0, 255], [0.3, 140.25], [1, 0]], Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32);
    }
    return texture(d, 64, 64);
  })();

  await breathe();
  // ------------------------------------------------------------ materials
  const graphiteGrain = grain(5, 5), tubeGrain = grain(1, 26);
  const mats = {
    steel: new THREE.MeshPhysicalMaterial({ color: "#cdd1d6", metalness: 1, roughnessMap: brushed }),
    steelInner: new THREE.MeshStandardMaterial({ color: "#9a9ea4", metalness: 1, roughness: 0.42, side: THREE.BackSide }),
    bolt: new THREE.MeshStandardMaterial({ color: "#8f959c", metalness: 1, roughness: 0.3, flatShading: true }),
    stud: new THREE.MeshStandardMaterial({ color: "#a3a8ae", metalness: 1, roughness: 0.28 }),
    paint: new THREE.MeshStandardMaterial({ color: "#41464c", metalness: 0.5, roughness: 0.42 }),
    graphite: new THREE.MeshPhysicalMaterial({
      color: "#3a3c40", metalness: 0.5, roughness: 0.78,
      roughnessMap: graphiteGrain, bumpMap: graphiteGrain, bumpScale: 0.5,
    }),
    tube: new THREE.MeshPhysicalMaterial({
      color: "#3a3c40", metalness: 0.5, roughness: 0.74,
      roughnessMap: tubeGrain, bumpMap: tubeGrain, bumpScale: 0.4,
      transparent: true,
    }),
    tubeInner: new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.9, side: THREE.BackSide, transparent: true }),
    baffle: new THREE.MeshStandardMaterial({ color: "#4b5057", metalness: 0.85, roughness: 0.4 }),
  };

  // The cutaway: two planes, intersected, so only the FRONT half (z > 0) is
  // removed and only LEFT of the sweep line (x < s). Sliding s along the axis
  // peels the shell open from end to end.
  const cutX = new THREE.Plane(new THREE.Vector3(1, 0, 0), 4);
  const cutZ = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const clipped = (m) => Object.assign(m, { clippingPlanes: [cutX, cutZ], clipIntersection: true, clipShadows: true });
  [mats.steel, mats.steelInner, mats.bolt, mats.stud].forEach(clipped);

  // --------------------------------------------------------- geometry kit
  const AX = new THREE.Matrix4().makeRotationZ(-Math.PI / 2); // y axis -> x axis
  function mesh(geo, mat, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }
  function cylX(r, len, x, open, seg) {
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open);
    g.applyMatrix4(AX);
    g.translate(x, 0, 0);
    return g;
  }
  // A thick-walled ring along x from x0 to x1: outer and inner skins plus the
  // two end faces, each a separate mesh so the edges stay crisp.
  function hollow(rIn, rOut, x0, x1, seg = 96) {
    const g = new THREE.Group(), len = x1 - x0, cx = (x0 + x1) / 2;
    g.add(mesh(cylX(rOut, len, cx, true, seg), mats.steel));
    g.add(mesh(cylX(rIn, len, cx, true, seg), mats.steelInner));
    for (const [x, dir] of [[x0, -1], [x1, 1]]) {
      const ring = new THREE.RingGeometry(rIn, rOut, seg);
      ring.rotateY(dir * Math.PI / 2);
      ring.translate(x, 0, 0);
      g.add(mesh(ring, mats.steel));
    }
    return g;
  }
  function disc(r, x0, x1) {
    return mesh(cylX(r, x1 - x0, (x0 + x1) / 2, false, 96), mats.steel);
  }
  // Hex nuts with a stub of stud, on a bolt circle. faces: [[x, dir]] where
  // dir points away from the face the nut sits on. One geometry each for every
  // ring, so flatten() can pool a group's rings into one instanced mesh.
  const nutGeo = new THREE.CylinderGeometry(0.031, 0.031, 0.034, 6).applyMatrix4(AX);
  const studGeo = new THREE.CylinderGeometry(0.0155, 0.0155, 0.07, 12).applyMatrix4(AX);
  function nutRing(faces, radius, count, phase = 0) {
    const n = faces.length * count;
    const nuts = new THREE.InstancedMesh(nutGeo, mats.bolt, n);
    const studs = new THREE.InstancedMesh(studGeo, mats.stud, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    let i = 0;
    for (const [x, dir] of faces) {
      for (let k = 0; k < count; k++) {
        const a = phase + (k / count) * Math.PI * 2;
        const y = Math.cos(a) * radius, z = Math.sin(a) * radius;
        q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), rand() * Math.PI);
        nuts.setMatrixAt(i, m.compose(p.set(x + dir * 0.017, y, z), q, s));
        studs.setMatrixAt(i, m.compose(p.set(x + dir * 0.03, y, z), q, s));
        i++;
      }
    }
    for (const im of [nuts, studs]) { im.castShadow = true; im.receiveShadow = true; }
    return [nuts, studs];
  }

  // --------------------------------------------------------------- layout
  const R = 0.55;          // shell outer radius
  const RI = 0.525;        // shell inner radius
  const RF = 0.7;          // flange / tube sheet radius
  const BOLT_R = 0.635;
  const TS0 = 2.5, TS1 = 2.74;               // tube sheet faces (|x|)
  const GROUND = -1.05;      // saddles tall enough to clear the bottom nozzles

  // Tube layout: triangular pitch, rows offset half a row from the centre line.
  const PITCH = 0.11, ROW = PITCH * Math.sqrt(3) / 2;
  const RT = 0.038, RTI = 0.026;
  const tubes = [];
  for (let k = -6; k < 6; k++) {
    const y = (k + 0.5) * ROW;
    const off = ((k % 2) + 2) % 2 ? PITCH / 2 : 0;
    for (let j = -6; j <= 6; j++) {
      const z = j * PITCH + off;
      if (Math.hypot(y, z) <= 0.44) tubes.push([y, z]);
    }
  }
  const BAFFLES = [-2, -1, 0, 1, 2];   // first window at the bottom, then alternating
  const CHORD = 0.2858;                // between two tube rows, so no tube straddles it
  // The tube sheet and baffles (hxShapes.js), on a worker thread: triangulating
  // their ~100 holes took 12-23 ms a slice, enough to hold a frame of the intro.
  const holeyShapes = new Promise((resolve) => {
    const job = { tubes, RF, RT, CHORD, depth: TS1 - TS0 };
    const here = () => resolve(shapes(job)); // no worker: on the main thread, as before
    try {
      const w = new Worker(new URL("./hxShapes.worker.js", import.meta.url), { type: "module" });
      undo.push(() => w.terminate());
      w.onerror = () => { w.terminate(); here(); };
      w.onmessage = ({ data }) => {
        w.terminate();
        resolve(Object.fromEntries(Object.entries(data).map(([name, attrs]) => {
          const g = new THREE.BufferGeometry();
          for (const [key, a] of Object.entries(attrs)) g.setAttribute(key, new THREE.BufferAttribute(a, key === "uv" ? 2 : 3));
          return [name, g];
        })));
      };
      w.postMessage(job);
    } catch { here(); }
  });

  const model = new THREE.Group();
  const gBase = new THREE.Group(), gShell = new THREE.Group(), gBundle = new THREE.Group();
  const gChannel = new THREE.Group(), gChannelR = new THREE.Group();
  model.add(gBase, gShell, gBundle, gChannel, gChannelR);
  scene.add(model);

  // --- shell
  gShell.add(hollow(RI, R, -2.43, 2.43));
  gShell.add(hollow(RI, RF, -TS0, -2.43));
  gShell.add(hollow(RI, RF, 2.43, TS0));
  gShell.add(...nutRing([[-2.43, 1], [2.43, -1]], BOLT_R, 20));

  function nozzle(x, dir, parent) {   // dir: "up" | "down" | "axial" (out of a right-hand cover)
    const g = new THREE.Group();
    const r = 0.11, len = 0.34, y0 = dir === "axial" ? 0 : Math.sqrt(R * R - r * r) - 0.012;
    g.add(hollow(r - 0.013, r, y0, y0 + len, 48));
    g.add(hollow(r - 0.013, 0.195, y0 + len - 0.045, y0 + len, 64));
    g.add(...nutRing([[y0 + len - 0.045, -1]], 0.158, 8, Math.PI / 8));
    g.rotation.z = { up: Math.PI / 2, down: -Math.PI / 2, axial: 0 }[dir];
    g.position.x = x;
    parent.add(g);
  }
  // counter-flow: hot shell side enters right, cold tube side enters left
  nozzle(2.25, "up", gShell);      // shell side in
  nozzle(-2.25, "down", gShell);   // shell side out

  await breathe();
  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.12, 0);
  lugShape.lineTo(0.12, 0);
  lugShape.lineTo(0.12, 0.1);
  lugShape.absarc(0, 0.1, 0.12, 0, Math.PI, false);
  lugShape.lineTo(-0.12, 0);
  const lugHole = new THREE.Path();
  lugHole.absarc(0, 0.11, 0.045, 0, Math.PI * 2, true);
  lugShape.holes.push(lugHole);
  const lugGeo = new THREE.ExtrudeGeometry(lugShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 32 });
  lugGeo.translate(0, 0, -0.015);
  for (const x of [-1.05, 1.05]) {
    const lug = mesh(lugGeo, mats.steel);
    lug.position.set(x, R - 0.03, 0);
    gShell.add(lug);
  }

  await breathe();
  // --- nameplate, bent to the shell
  const plateMat = new THREE.MeshPhysicalMaterial({ metalness: 0.75, roughness: 0.38 });
  clipped(plateMat);
  {
    const w = 0.64, h = 0.27, rr = R + 0.004;
    const geo = new THREE.PlaneGeometry(w, h, 1, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getY(i) / rr;
      pos.setXYZ(i, pos.getX(i), Math.sin(a) * rr, Math.cos(a) * rr);
    }
    geo.computeVertexNormals();
    const plate = mesh(geo, plateMat, false);
    plate.position.x = 0.35;
    gShell.add(plate);
  }
  async function drawNameplate() {
    const c = document.createElement("canvas");
    c.width = 1600; c.height = 675;
    // Painted on the CPU, a part a slice (getImageData paints what is drawn so
    // far). On the GPU, it was painted in one go when first uploaded.
    const g = c.getContext("2d", { willReadFrequently: true, alpha: false });
    const paint = () => { g.getImageData(0, 0, 1, 1); return breathe(); };
    const bg = g.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, "#eceef0");
    bg.addColorStop(1, "#c4c8cc");
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < c.height; y += 2) {
      g.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "0,0,0"},${rand() * 0.06})`;
      g.fillRect(0, y, c.width, 2);
    }
    await paint();
    g.strokeStyle = "#1d1f22";
    g.lineWidth = 7;
    g.strokeRect(34, 34, c.width - 68, c.height - 68);
    for (const [x, y] of [[70, 70], [c.width - 70, 70], [70, c.height - 70], [c.width - 70, c.height - 70]]) {
      const rv = g.createRadialGradient(x - 6, y - 6, 2, x, y, 18);
      rv.addColorStop(0, "#ffffff");
      rv.addColorStop(1, "#7d8288");
      g.fillStyle = rv;
      g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill();
    }
    await paint();
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    try {
      const [orb, ink] = await Promise.all([load("/jupiter-mark-orb.webp"), load("/jupiter-mark-ink.webp")]);
      g.drawImage(orb, 110, 120, 296, 170);
      g.drawImage(ink, 110, 120, 296, 170);
    } catch { /* the plate still reads without the mark */ }
    await paint();
    await Promise.all(["600 60px Switzer", "500 34px Switzer"].map((f) => document.fonts.load(f)));
    g.fillStyle = "#15161a";
    if ("letterSpacing" in g) g.letterSpacing = "6px";
    g.font = "600 66px Switzer";
    g.fillText("JUPITER ENGINEERING", 450, 205);
    g.fillText("SOLUTIONS", 450, 285);
    g.fillRect(110, 345, c.width - 220, 4);
    if ("letterSpacing" in g) g.letterSpacing = "4px";
    g.font = "600 40px Switzer";
    g.fillText("GRAPHITE SHELL & TUBE HEAT EXCHANGER", 110, 430);
    g.font = "500 34px Switzer";
    g.fillStyle = "#2a2d31";
    g.fillText("DESIGN  10 bar(g)   ·   −20 / 150 °C   ·   ASME / IS 2825", 110, 505);
    g.fillText("NASHIK  ·  INDIA", 110, 570);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    plateMat.map = t;
  }

  await breathe();
  // --- channels, one at each end: flange, body, flange, flat bolted cover.
  // Single tube pass, so no pass partition plate.
  for (const [g, s] of [[gChannel, -1], [gChannelR, 1]]) {
    const span = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    g.add(hollow(RI, RF, ...span(TS1, 2.81)));
    g.add(hollow(RI, R, ...span(2.81, 3.29)));
    g.add(hollow(RI, RF, ...span(3.29, 3.36)));
    g.add(disc(RF, ...span(3.36, 3.42)));
    g.add(...nutRing([[s * 2.81, s], [s * 3.42, s]], BOLT_R, 20, Math.PI / 20));
  }
  nozzle(-3.05, "up", gChannel);     // tube side in
  nozzle(3.42, "axial", gChannelR);  // tube side out

  // --- tube bundle: graphite tube sheets, graphite tubes, baffles
  const { sheet: sheetGeo, top: baffleTop, bottom: baffleBottom } = await holeyShapes;
  gBundle.add(mesh(sheetGeo.clone().translate(-TS1, 0, 0), mats.graphite));
  gBundle.add(mesh(sheetGeo.translate(TS0, 0, 0), mats.graphite));

  {
    const len = TS1 * 2;
    const outer = new THREE.CylinderGeometry(RT, RT, len, 28, 1, true).applyMatrix4(AX);
    const inner = new THREE.CylinderGeometry(RTI, RTI, len, 20, 1, true).applyMatrix4(AX);
    const capL = new THREE.RingGeometry(RTI, RT, 28).rotateY(-Math.PI / 2).translate(-TS1 - 0.002, 0, 0);
    const capR = new THREE.RingGeometry(RTI, RT, 28).rotateY(Math.PI / 2).translate(TS1 + 0.002, 0, 0);
    const m = new THREE.Matrix4();
    for (const [geo, mat] of [[outer, mats.tube], [inner, mats.tubeInner], [capL, mats.tube], [capR, mats.tube]]) {
      const im = new THREE.InstancedMesh(geo, mat, tubes.length);
      tubes.forEach(([y, z], i) => im.setMatrixAt(i, m.makeTranslation(0, y, z)));
      im.castShadow = true;
      im.receiveShadow = true;
      // Bore before tube: under the x-ray (no depth writes) the two tied in the
      // transparent sort, so their order, and the shading, flipped as the camera moved.
      im.renderOrder = mat === mats.tubeInner ? 1 : 2;
      gBundle.add(im);
    }
  }

  await breathe();
  BAFFLES.forEach((x, i) => {
    const b = mesh(i % 2 ? baffleTop : baffleBottom, mats.baffle);
    b.position.x = x;
    gBundle.add(b);
  });

  // --- saddles
  {
    const w = 0.44, yb = GROUND + 0.025, rr = 0.553, yt = -Math.sqrt(rr * rr - w * w);
    const s = new THREE.Shape();
    s.moveTo(-w, yb);
    s.lineTo(w, yb);
    s.lineTo(w, yt);
    s.absarc(0, 0, rr, Math.atan2(yt, w), Math.atan2(yt, -w), true);
    s.lineTo(-w, yb);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 48 });
    geo.translate(0, 0, -0.045);
    geo.rotateY(Math.PI / 2);
    const base = new THREE.BoxGeometry(0.2, 0.025, 1.0);
    for (const x of [-1.55, 1.55]) {
      const sd = mesh(geo, mats.paint);
      sd.position.x = x;
      const bp = mesh(base, mats.paint);
      bp.position.set(x, GROUND + 0.0125, 0);
      gBase.add(sd, bp);
    }
  }

  // Each group moves as one piece, so its meshes can be one mesh per material
  // and its bolt rings one instanced mesh per material: ~100 draws a pass
  // (drawn twice, shadow map and screen) down to ~20. Draw calls were most of
  // the per-frame CPU time, and frames dropped wherever the CPU was slower than
  // a desktop's: phones, and DevTools' phone mode. Geometries stay unwelded, so
  // edges stay crisp. Labels hang off the groups, which are unchanged.
  function flatten(group) {
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(), rel = new THREE.Matrix4(), m = new THREE.Matrix4();
    const sets = new Map();
    group.traverse((o) => {
      if (!o.isMesh) return;
      rel.multiplyMatrices(inv, o.matrixWorld);
      const key = [o.isInstancedMesh && o.geometry.uuid, o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join();
      if (!sets.has(key)) sets.set(key, { o, geos: [], mats: [] });
      const s = sets.get(key);
      if (!o.isInstancedMesh) s.geos.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(rel));
      else for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); s.mats.push(m.clone().premultiply(rel)); }
    });
    group.clear();
    for (const { o, geos, mats } of sets.values()) {
      const out = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, o.material, mats.length) : new THREE.Mesh(mergeGeometries(geos), o.material);
      mats.forEach((mt, i) => out.setMatrixAt(i, mt));
      Object.assign(out, { castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder });
      group.add(out);
    }
  }
  for (const g of [gShell, gChannel, gChannelR, gBundle, gBase]) {
    await breathe();
    flatten(g);
  }

  // --- floor: shadow catcher, contact shadow, and the site's + marks
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.2 });
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), shadowMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = GROUND;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 2.6),
    new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false,
      alphaMap: (() => {
        const d = pixels(256, 128, 0xff000000);
        for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
          // a circle squashed into an ellipse
          const v = radial([[0, 255], [0.55, 102], [1, 0]], Math.hypot(x + 0.5 - 128, (y + 0.5) * 2 - 128) / 128), i = (y * 256 + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = v;
        }
        return texture(d, 256, 128);
      })(),
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = GROUND + 0.002;
  scene.add(contact);

  const plusMat = new THREE.MeshBasicMaterial({
    color: INK.clone(), transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false,
    // Still a canvas: ~800 solid rectangles are quick for the GPU to paint,
    // while 2048 x 2048 pixels from an array took ~30 ms to upload.
    alphaMap: (() => {
      const w = 2048, cells = 26, step = w / cells, c = document.createElement("canvas");
      c.width = c.height = w;
      const g = c.getContext("2d");
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          const cx = (i + 0.5) * step, cy = (j + 0.5) * step;
          const d = Math.hypot(cx - w / 2, cy - w / 2) / (w / 2);
          const a = Math.max(0, 1 - d) ** 1.4;
          if (a < 0.02) continue;
          const v = (255 * a) | 0;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(cx - 9, cy - 1.5, 18, 3);
          g.fillRect(cx - 1.5, cy - 9, 3, 18);
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
      return t;
    })(),
  });
  const plusFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), plusMat);
  plusFloor.rotation.x = -Math.PI / 2;
  plusFloor.position.y = GROUND + 0.001;
  scene.add(plusFloor);

  // --- the cutting light: a glowing half ring and a faint light sheet
  const toFront = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  const scan = new THREE.Group();
  const scanCore = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.012, 0.006, 10, 160, Math.PI).applyMatrix4(toFront),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9c2"), toneMapped: false, transparent: true })
  );
  const scanGlow = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.012, 0.035, 12, 160, Math.PI).applyMatrix4(toFront),
    new THREE.MeshBasicMaterial({ color: HOT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  const scanSheet = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 96, 0, Math.PI).applyMatrix4(toFront),
    new THREE.MeshBasicMaterial({ color: HOT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  );
  scan.add(scanCore, scanGlow, scanSheet);
  scene.add(scan);

  await breathe();
  // ----------------------------------------------------------------- flow
  function route(points, n = 900) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const arr = new Float32Array(n * 3);
    curve.getSpacedPoints(n - 1).forEach((p, i) => p.toArray(arr, i * 3));
    return { arr, n, len: curve.getLength() };
  }
  function sample(r, t, out) {
    const f = t * (r.n - 1), i = Math.min(r.n - 2, f | 0), u = f - i, a = r.arr, k = i * 3;
    return out.set(a[k] + (a[k + 3] - a[k]) * u, a[k + 1] + (a[k + 4] - a[k + 1]) * u, a[k + 2] + (a[k + 5] - a[k + 2]) * u);
  }
  class Flow {
    constructor({ routes, per, trail, gap, speed, from, to, size, offset }) {
      this.parts = [];
      for (const r of routes) {
        for (let i = 0; i < per; i++) {
          this.parts.push({ r, t: rand(), zr: rand() * 2 - 1, yr: rand() * 2 - 1, xr: rand() * 2 - 1, sp: speed * (0.85 + rand() * 0.3) });
        }
      }
      Object.assign(this, { trail, gap, from, to, offset });
      const n = this.parts.length * trail;
      this.pos = new Float32Array(n * 3);
      this.col = new Float32Array(n * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
      this.points = new THREE.Points(geo, new THREE.PointsMaterial({
        size, map: dotSprite, vertexColors: true, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false,
      }));
      this.points.frustumCulled = false;
      this.points.renderOrder = 3;
      this.v = new THREE.Vector3();
      this.c = new THREE.Color();
      scene.add(this.points);
    }
    update(dt, amount) {
      this.points.visible = amount > 0.002;
      if (!this.points.visible) return;
      this.points.material.opacity = amount;
      let j = 0;
      for (const p of this.parts) {
        p.t = (p.t + (dt * p.sp) / p.r.len) % 1;
        for (let k = 0; k < this.trail; k++, j++) {
          let t = p.t - (k * this.gap) / p.r.len;
          if (t < 0) t += 1;
          sample(p.r, t, this.v);
          if (this.offset) this.offset(this.v, p);
          this.v.toArray(this.pos, j * 3);
          const edge = Math.min(1, t / 0.035, (1 - t) / 0.035);
          this.c.lerpColors(this.from, this.to, t).multiplyScalar((1 - k / this.trail) ** 1.7 * edge * 1.6);
          this.c.toArray(this.col, j * 3);
        }
      }
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.color.needsUpdate = true;
    }
  }

  // Shell side: in at the top, down under the first baffle, over the next, ...
  // out at the bottom. Each particle keeps its own lane across the shell.
  // Laid out left to right, then mirrored so it runs right to left (counter-flow).
  const shellPath = [[-2.25, 0.97, 0], [-2.25, 0.55, 0], [-2.17, 0.12, 0]];
  BAFFLES.forEach((x, i) => {
    const y = i % 2 ? 0.4 : -0.4;
    shellPath.push([x, y, 0]);
    if (i < BAFFLES.length - 1) shellPath.push([x + 0.5, 0, 0]);
  });
  shellPath.push([2.2, -0.5, 0], [2.25, -0.97, 0]);
  const shellFlow = new Flow({
    routes: [route(shellPath.map(([x, y, z]) => [-x, y, z]))], per: 280, trail: 7, gap: 0.045, speed: 0.95,
    from: HOT, to: HOT_END, size: 0.16,
    offset(v, p) {
      const w = smooth(0.46, 0.62, Math.abs(v.y));
      const hw = Math.sqrt(Math.max(0, 0.47 * 0.47 - v.y * v.y));
      v.z += p.zr * (hw * (1 - w) + 0.075 * w);
      v.x += p.xr * 0.075 * w;
      v.y += p.yr * 0.035 * (1 - w);
    },
  });

  // Tube side, one pass: in at the left channel's top nozzle, spread across
  // every tube, gather in the right channel, out of its axial nozzle.
  await breathe();
  const tubeRoutes = [];
  for (const [y, z] of tubes) {
    tubeRoutes.push(route([
      [-3.05, 0.97, 0], [-3.05, 0.55, 0], [-2.96, y * 0.7 + 0.1, z * 0.5], [-2.78, y, z],
      [-1.3, y, z], [0, y, z], [1.3, y, z], [2.78, y, z],
      [3.02, y * 0.6, z * 0.6], [3.3, 0, 0], [3.56, 0, 0], [3.85, 0, 0],
    ], 1400));
    if (tubeRoutes.length % 6 === 0) await breathe();
  }
  const tubeFlow = new Flow({ routes: tubeRoutes, per: 4, trail: 7, gap: 0.05, speed: 1.35, from: COLD, to: COLD_END, size: 0.13 });

  await breathe();
  // --------------------------------------------------------------- labels
  const labelDefs = [
    { group: "l1", obj: gShell, p: [0.95, R + 0.02, 0.15], text: "shell", sub: "shellSub" },
    { group: "l1", obj: gChannel, p: [-3.16, 0.45, 0.4], text: "channel", flip: true, phone: false },
    { group: "l1", obj: gChannelR, p: [3.16, 0.42, 0.25], text: "channel", flip: true },
    { group: "l1", obj: gBundle, p: [-2.62, -0.55, 0.38], text: "tubeSheet", flip: true, down: true, phone: false },
    { group: "l1", obj: gBundle, p: [-1.45, 0.33, 0.24], text: "tubes" },
    { group: "l1", obj: gBundle, p: [0, -0.42, 0.25], text: "baffles", sub: "baffleSub", down: true },
    { group: "l2", obj: gBundle, p: [-TS1, 0.333, 0.165], text: "tube", sub: "tubeSub" },
    { group: "l2", obj: gBundle, p: [-TS1, -0.6, -0.2], text: "tubeSheet", sub: "tubeSheetSub", down: true, phone: false },
    { group: "l3", obj: model, p: [2.25, 1.0, 0], text: "shellIn", tone: "hot" },
    { group: "l3", obj: model, p: [-2.25, -1.0, 0], text: "shellOut", tone: "hot", flip: true, down: true, phone: false },
    { group: "l3", obj: model, p: [-3.05, 1.0, 0], text: "tubeIn", tone: "cold", flip: true },
    { group: "l3", obj: model, p: [3.85, 0, 0], text: "tubeOut", tone: "cold", flip: true, down: true, phone: false },
  ];
  const labelLayer = root.querySelector("[data-labels]");
  const labels = labelDefs.map((d) => {
    const el = document.createElement("div");
    el.className = ["tag", d.down && "down", d.tone].filter(Boolean).join(" ");
    labelLayer.append(el);
    return { ...d, el, v: new THREE.Vector3(...d.p), last: -1 };
  });
  // The strings are the site's own copy, never visitor input.
  const paintLabels = (text) => {
    for (const l of labels) {
      l.el.innerHTML = `<i class="dot"></i><i class="ln"></i><span class="tx"><b>${text[l.text]}</b>${l.sub ? `<small>${text[l.sub]}</small>` : ""}</span>`;
    }
  };
  paintLabels(labelText);
  const tmp = new THREE.Vector3();

  await breathe();
  // ---------------------------------------------------------- scroll state
  // Everything the scroll controls lives here; the timeline sets it and the
  // render loop reads it.
  // Portrait only: fit pulls the camera back, mb is how far the model reaches
  // below its centre per unit of width, ci whose copy it must clear (see frame).
  const state = {
    az: 0.62, el: 0.2, dist: 12.6, tx: 0.1, ty: 0.05, tz: 0, ox: 0.165, oy: 0.09, fit: 1.4, paz: 0.32, mb: 0.244, ci: 0,
    explode: 0, chan: 0, cut: 0, dark: 0, flow: 0, xray: 0, l1: 0, l2: 0, l3: 0, idle: 1, count: 0,
  };

  // Paused: frame() moves it to one smoothed scroll progress a frame (see there).
  // It ends 20vh before the stage unpins, so the smoothing has caught up by then.
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, paused: true });
  const st = ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom+=20%" });
  undo.push(() => { st.kill(); tl.kill(); });
  const at = (vars, pos, dur) => tl.to(state, { ...vars, duration: dur }, pos);
  const ch = (id) => root.querySelector(`[data-ch="${id}"]`);
  const chIn = (id, pos) => tl.fromTo(ch(id), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 3.5, ease: "power2.out" }, pos);
  const chOut = (id, pos) => tl.to(ch(id), { autoAlpha: 0, y: -40, duration: 3, ease: "power2.in" }, pos);

  // hero
  chOut("hero", 4);
  at({ idle: 0 }, 6, 4);
  // 01 explode
  at({ explode: 1, az: 0.5, el: 0.3, dist: 15.6, tx: 0.3, ty: 0.55, ox: 0.12, oy: 0.13, fit: 1.6, mb: 0.27, ci: 1 }, 7, 14);
  chIn("1", 11);
  at({ l1: 1 }, 18, 4);
  at({ l1: 0 }, 27, 3);
  chOut("1", 27);
  // 02 graphite close-up
  at({ chan: 1, az: -0.88, el: 0.15, dist: 3.1, tx: -2.76, ty: 0.02, ox: 0.11, oy: 0.17, fit: 1.2, paz: -0.32, mb: 0.527, ci: 2 }, 28, 12);
  chIn("2", 33);
  at({ l2: 1 }, 37, 3);
  at({ l2: 0 }, 46, 3);
  chOut("2", 46);
  // back together, then cut open in the dark
  at({ explode: 0, chan: 0, az: 0.3, el: 0.24, dist: 12.6, tx: 0, ty: 0, ox: 0.17, oy: 0.15, fit: 1, paz: 0.32, mb: 0.182, ci: 3 }, 47, 10);
  at({ dark: 1 }, 55, 6);
  at({ cut: 1 }, 57, 9);
  // 03 flow
  at({ xray: 1, flow: 1 }, 63, 6);
  at({ az: 0.1, el: 0.36, dist: 14.2, tx: 0.2, ty: -0.05, fit: 1.4, paz: 0.38 }, 60, 10);
  chIn("3", 64);
  at({ l3: 1 }, 68, 3);
  at({ l3: 0 }, 79, 3);
  chOut("3", 79);
  at({ flow: 0, xray: 0 }, 80, 4);
  at({ cut: 0 }, 81, 7);
  at({ dark: 0 }, 83, 6);
  // 04 lifecycle, in once the fade is done (see theme())
  at({ az: -0.5, el: 0.17, dist: 13.8, ty: 0.15, ox: 0.2, oy: 0.2, idle: 1, fit: 1.4, paz: -0.32, mb: 0.251, ci: 4 }, 82, 10);
  chIn("4", 89);
  at({ count: 1 }, 91, 7);
  tl.set({}, {}, 100);
  // Until frame() takes over at the end of the build, the copy follows the scroll as is.
  const follow = () => tl.progress(st.progress);
  gsap.ticker.add(follow);
  undo.push(() => gsap.ticker.remove(follow));
  await breathe(); // with the one after measure(): timeline to nameplate was one 25-50 ms slice

  const counters = [...root.querySelectorAll("[data-count]")].map((el) => ({ el, to: +el.dataset.count, last: -1 }));

  // ---------------------------------------------------------------- chrome
  const rail = root.querySelector(".rail");
  const railButtons = [...rail.querySelectorAll("button")];
  const CHAPTER_AT = { 1: 0.2, 2: 0.39, 3: 0.72, 4: 0.98 };
  const CHAPTER_SPAN = [[0.09, 0.3], [0.3, 0.5], [0.55, 0.82], [0.82, 1.01]];
  const goTo = (e) => scrollTo(st.start + (st.end - st.start) * CHAPTER_AT[e.currentTarget.dataset.go]);
  railButtons.forEach((b) => b.addEventListener("click", goTo));
  undo.push(() => railButtons.forEach((b) => b.removeEventListener("click", goTo)));
  const progressBar = root.querySelector("[data-progress]");
  const cue = root.querySelector("[data-cue]");

  // ---------------------------------------------------------------- frame
  let W = 0, H = 0, dpr = 0, portrait = false, sized = false;

  // Where the copy is, for the framing and the callouts: each chapter's top
  // (portrait: the copy sits under the model), the copy column's right edge
  // (landscape), and the lines of text a callout must not print over. Read on
  // resize, and again when fonts load or the language changes reflow the text.
  const chapters = [...root.querySelectorAll(".ch")];
  const range = document.createRange();
  let copyTops = [], colRight = 0, copyLines = {}, railTop = 0;
  let dirty = true; // the next frame must draw even if the scroll hasn't moved (see frame)
  function measure() {
    dirty = true;
    copyTops = chapters.map((c) => c.offsetTop);
    railTop = getComputedStyle(rail).display === "none" ? H : rail.offsetTop;
    colRight = (ch("1").offsetLeft + ch("1").offsetWidth) / W;
    const stage = canvas.getBoundingClientRect();
    for (const c of chapters) {
      const lift = gsap.getProperty(c, "y"); // its fade-in/out offset, not its place
      copyLines[c.dataset.ch] = [...c.querySelectorAll("p, h2, h3, .chips span, .legend span, .specs > div, .cta")].flatMap((n) => {
        if (!/^(P|H2|H3)$/.test(n.tagName)) return [n.getBoundingClientRect()];
        range.selectNodeContents(n);
        // the glyphs, not the whole line box
        return [...range.getClientRects()].filter((r) => r.width > 1).map((r) => ({ left: r.left, right: r.right, top: r.top + r.height * 0.2, bottom: r.bottom - r.height * 0.2 }));
      }).map((r) => ({ l: r.left - stage.left, r: r.right - stage.left, t: r.top - stage.top - lift, b: r.bottom - stage.top - lift }));
    }
    for (const l of labels) {
      const tx = l.el.querySelector(".tx"), pad = getComputedStyle(tx);
      l.box = {
        w: tx.offsetWidth, h: tx.offsetHeight, px: parseFloat(pad.paddingLeft), py: parseFloat(pad.paddingTop),
        gap: l.el.classList.contains("flip") ? -tx.offsetLeft - tx.offsetWidth : tx.offsetLeft, // dot to text, sideways
        vgap: l.down ? tx.offsetTop : -tx.offsetTop - tx.offsetHeight, // and up or down
      };
    }
  }

  // Landscape callouts keep their designed side unless their text would run
  // off the stage (or into the chapter rail) there, and fade out (null) rather
  // than print over a line of their chapter's copy: 4:3 and short screens, mostly.
  function side(l, x, y) {
    const b = l.box, lines = copyLines[l.group.slice(1)];
    for (const flip of [!!l.flip, !l.flip]) {
      const left = flip ? x - b.gap - b.w : x + b.gap, top = l.down ? y + b.vgap : y - b.vgap - b.h;
      if (left < 2 || left + b.w > W - 2 || top < 2 || top + b.h > railTop - 6) continue;
      const tl = left + b.px, tr = left + b.w - b.px, tt = top + b.py, tb = top + b.h - b.py;
      return lines.some((r) => r.l < tr && r.r > tl && r.t < tb && r.b > tt) ? null : flip;
    }
    return null;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio, 2);
    // Phones fire resize while the address bar slides, with the stage (100svh)
    // unchanged; resizing the canvas anyway reallocates it mid-scroll.
    if (w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d;
    // Until the warm-up below sizes it, once: every resize waits on the GPU.
    if (sized) {
      renderer.setPixelRatio(d); // a phone-size window can have a different density
      renderer.setSize(W, H, false);
    }
    camera.aspect = W / H;
    portrait = matchMedia("(max-aspect-ratio: 9/10)").matches; // the copy layout's own test (index.css)
    camera.updateProjectionMatrix();
    for (const l of labels) l.el.classList.toggle("flip", !!l.flip); // measure() reads the designed side
    measure();
  }
  window.addEventListener("resize", resize);
  undo.push(() => window.removeEventListener("resize", resize));
  await breathe();
  resize();
  // Built under the intro, the stage loses the scrollbar's width when the
  // intro lets the page scroll again, and no resize event says so.
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  undo.push(() => ro.disconnect());
  document.fonts.ready.then(measure);
  await breathe();

  const bg = new THREE.Color(), ink = new THREE.Color();
  const rootStyle = root.style;
  // Rewriting --bg/--ink on the section restyles every element under it, the
  // hidden chapters and labels too: ~2.5 ms a write, twice a frame through the
  // fades, which made them stutter. So only the chrome on screen through a fade
  // follows it frame by frame, plus the section's own background (not
  // inherited, so cheap; it shows below the stage when a phone's address bar
  // hides). The section's colours switch once, at each end of the fade. That
  // relies on no chapter or label being visible mid-fade: see the timeline.
  const fading = [rail, ".hx-line", ".hx-progress", ".hx-fade"].map((el) => (typeof el === "string" ? root.querySelector(el) : el).style);
  let lastDark = -1, rootDark = -1;
  function theme(d) {
    const end = d < 0.002 ? 0 : d > 0.998 ? 1 : -1;
    if (Math.abs(d - lastDark) < 0.002 && (end < 0 || end === rootDark)) return;
    if (end >= 0) d = end;
    lastDark = d;
    bg.lerpColors(PAPER, INK, d);
    ink.lerpColors(INK, PAPER, d);
    renderer.setClearColor(bg);
    const b = bg.getStyle(), i = ink.getStyle();
    const colors = (s) => { s.setProperty("--bg", b); s.setProperty("--ink", i); };
    fading.forEach(colors);
    rootStyle.backgroundColor = b;
    if (end >= 0 && end !== rootDark) { colors(rootStyle); rootDark = end; }
    plusMat.color.copy(ink);
    plusMat.opacity = 0.2 - 0.1 * d;
    shadowMat.opacity = 0.2 * (1 - d);
    contact.material.opacity = 0.38 * (1 - d);
    scene.environmentIntensity = 1 - 0.62 * d;
    key.intensity = 1.8 - 1.15 * d;
    rimWarm.intensity = 3.2 * d;
    rimCool.intensity = 2.6 * d;
  }

  // Render only while the section is on (or about to come on) screen.
  let onScreen = false;
  const io = new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; }, { rootMargin: "200px 0px" });
  io.observe(root);
  undo.push(() => io.disconnect());

  // Scroll smoothing: one critically damped spring on the timeline's progress.
  // Lenis alone moves in a burst at each wheel notch, and the camera used to be
  // eased again on its own, so it trailed the parts and the copy by up to a
  // third of a move. One spring under everything keeps them in step and the
  // motion even: ~0.2 s behind Lenis, settled ~0.8 s after the wheel stops.
  const SPRING = 10;
  let clock = performance.now(), firstFrame = true, prog = 0, vel = 0, jump = true;
  function frame() {
    const now = performance.now();
    if (!onScreen) { clock = now; jump = true; return; }
    const dt = Math.min(0.05, (now - clock) / 1000);
    clock = now;

    const goal = st.progress;
    if (jump || reduceMotion) { // in place as it comes on screen
      if (jump || prog !== goal) dirty = true;
      prog = goal; vel = 0; jump = false;
    } else {
      const y = prog - goal, k = Math.exp(-SPRING * dt), j = (vel + SPRING * y) * dt;
      prog = goal + (y + j) * k;
      vel = (vel - SPRING * j) * k;
    }
    // Settled, with nothing that moves on its own (no idle sway or flow, so
    // chapters 01-03): the last frame still stands. Skip this one rather than
    // draw the same picture 60 times a second while the visitor reads.
    if (!dirty && Math.abs(prog - goal) < 1e-5 && Math.abs(vel) < 1e-4 && state.idle < 1e-3 && state.flow < 1e-3) return;
    dirty = false;
    const p = clamp01(prog);
    tl.progress(p);

    // camera
    let { az, el, dist } = state, shift = state.ox;
    if (portrait) {
      // A long horizontal object on a tall screen: look more along its axis and
      // step back, less so for the close-up. paz carries its own sign and is
      // tweened with az: taking the sign from az swung the camera ~40 degrees
      // in one frame each time it passed the front view. At least 1.2x back, or
      // near-square portrait screens cut the near channel head off.
      az += state.paz;
      dist *= 1 + (Math.max(1.2, Math.min(2.2, 0.78 / camera.aspect)) - 1) * state.fit;
    } else {
      // Keep the model in the room right of the copy column. The framing was
      // set at 1440x900, where the column ends at 37.4% of the width; where it
      // takes more (4:3 screens, short landscapes), step back and move right.
      dist *= Math.max(1, ((1.6 / camera.aspect) * 0.626) / (1 - colRight));
      shift += Math.max(0, colRight - 0.374) / 2;
    }
    const ce = Math.cos(el);
    camera.position.set(state.tx + dist * ce * Math.sin(az), state.ty + dist * Math.sin(el), state.tz + dist * ce * Math.cos(az));
    camera.lookAt(state.tx, state.ty, state.tz);
    camera.updateMatrixWorld(); // lookAt leaves it on last frame's rotation; the labels project with it
    if (portrait) {
      // Short phones: the copy under the model reaches up into it, so shrink the
      // view about its top centre until the model's bottom clears the top of the
      // copy on screen. s is 1, the view untouched, wherever it already fits.
      const i = Math.floor(state.ci), top = copyTops[i] + ((copyTops[i + 1] ?? copyTops[i]) - copyTops[i]) * (state.ci - i);
      const s = Math.min(1, Math.max(0.3, (top - 16) / (H * (0.5 - state.oy) + state.mb * W)));
      camera.setViewOffset(W * s, H * s, (-(1 - s) * W) / 2, s * state.oy * H, W, H);
    } else camera.setViewOffset(W, H, -shift * W, 0, W, H);

    // model
    const e = state.explode;
    gShell.position.y = 1.65 * e + 1.8 * state.chan; // out of shot for the close-up
    // A wider screen sees further sideways: past 16:9 the channel travels
    // further, or on 21:9-32:9 it crossed the copy on its way out of the close-up.
    gChannel.position.x = -1.15 * e - 1.6 * state.chan * Math.max(1, (camera.aspect / 1.78) ** 2);
    gChannelR.position.x = 1.15 * e;
    const spin = reduceMotion ? 0 : Math.sin(now / 5200) * 0.07 * state.idle;
    model.rotation.y = spin;

    // cutaway sweep and its light
    // Parked left of the left channel, which moves out with explode/chan
    // (always 0 while cutting): at a fixed -3.7 it sliced the channel in half.
    const s = -3.7 + 7.2 * state.cut + gChannel.position.x;
    cutX.constant = -s;
    const glow = clamp01(Math.min(state.cut, 1 - state.cut) * 14);
    scan.visible = glow > 0.01;
    scan.position.x = s;
    scanCore.material.opacity = glow;
    scanGlow.material.opacity = 0.28 * glow;
    scanSheet.material.opacity = 0.07 * glow;

    // x-ray tubes so the tube side flow shows through
    const op = 1 - 0.78 * state.xray;
    mats.tube.opacity = op;
    mats.tubeInner.opacity = op;
    mats.tube.depthWrite = mats.tubeInner.depthWrite = op > 0.99;

    shellFlow.update(dt, state.flow);
    tubeFlow.update(dt, state.flow);
    theme(state.dark);

    scene.updateMatrixWorld();
    for (const l of labels) {
      let a = portrait && l.phone === false ? 0 : state[l.group];
      if (a >= 0.01) {
        tmp.copy(l.v).applyMatrix4(l.obj.matrixWorld).project(camera);
        const x = ((tmp.x + 1) / 2) * W, y = ((1 - tmp.y) / 2) * H;
        const flip = portrait ? x > W / 2 : side(l, x, y);
        if (flip === null) a = 0;
        else {
          l.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          l.el.classList.toggle("flip", flip);
        }
      }
      if (a < 0.01) {
        if (l.last !== 0) { l.el.style.opacity = 0; l.last = 0; }
        continue;
      }
      if (Math.abs(a - l.last) > 0.004) {
        l.el.style.opacity = 1;
        l.el.style.setProperty("--a", a.toFixed(3));
        l.last = a;
      }
    }

    // chrome
    railButtons.forEach((b, i) => b.classList.toggle("on", p >= CHAPTER_SPAN[i][0] && p < CHAPTER_SPAN[i][1]));
    rail.classList.toggle("away", p < 0.06);
    progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
    cue.style.opacity = String(1 - smooth(0.0, 0.025, p));
    for (const c of counters) {
      const v = Math.round(c.to * state.count);
      if (v !== c.last) { c.el.textContent = v; c.last = v; }
    }

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onReady?.();
    }
  }

  theme(0);
  await breathe();
  await drawNameplate();
  bail();
  // Warm up before the section scrolls into view, so nothing compiles or
  // uploads mid-animation: compiling on first use froze the scroll for up to
  // half a second where the cutaway glow and the flow particles first appear.
  // On Windows (ANGLE/D3D11) a shader is only finalised on its first draw, so
  // each part is also drawn once, on its own, a slice at a time.
  const textures = new Set();
  scene.traverse((o) => {
    for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
  });
  for (const t of textures) {
    renderer.initTexture(t);
    await breathe();
  }
  camera.position.set(0, 3, 16);
  camera.lookAt(0, 0, 0);

  // compileAsync() compiles in the background, but only for the clipping state
  // the last draw left behind, and never the shadow-depth shaders. So the
  // clipped shell parts and every depth variant used to compile on first draw,
  // freezing phones for 0.3-1.5 s. Each set is compiled here under the state it
  // will be drawn with: depth twins into a render target, the clipped parts
  // after a clipped probe draw. The probe is a raw shader, whose program does
  // not depend on that state, so drawing it compiles nothing.
  // ponytail: leans on three r170 internals; anything it misses still compiles in the part draws below.
  const plain = [], cut = [];
  scene.traverse((o) => { if (o.material) (o.material.clippingPlanes ? cut : plain).push(o); });
  const only = (list) => ({ traverse: (fn) => list.forEach(fn), traverseVisible() {} });
  const SHADOW_SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
  const twins = [];
  const depthTwins = (list) => {
    const byKey = new Map();
    for (const o of list) {
      const m = o.material, k = m.side + (o.isInstancedMesh ? "i" : "");
      if (!o.castShadow || byKey.has(k)) continue;
      const twin = o.clone(false);
      twin.material = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, side: SHADOW_SIDE[m.side],
        clippingPlanes: m.clippingPlanes, clipIntersection: m.clipIntersection, clipShadows: m.clipShadows,
      });
      byKey.set(k, twin);
      twins.push(twin);
    }
    return [...byKey.values()];
  };
  const target = new THREE.WebGLRenderTarget(1, 1);
  const probe = new THREE.Mesh(new THREE.PlaneGeometry(), clipped(new THREE.RawShaderMaterial({
    vertexShader: "uniform mat4 modelViewMatrix, projectionMatrix; attribute vec3 position; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "precision mediump float; void main() { gl_FragColor = vec4(1.0); }",
  })));
  const probeScene = new THREE.Scene().add(probe);
  const compileInto = (rt, ...sets) => {
    renderer.setRenderTarget(rt);
    const done = sets.map((s) => renderer.compileAsync(s, camera, scene));
    renderer.setRenderTarget(null);
    return done;
  };
  // One object a frame: three writes out every new program of a compile() in
  // one go, ~13 ms of JavaScript each; four a frame held frames for ~50 ms.
  // Nothing draws in between, so the clipping state holds. A plain frame, not
  // breathe(): cancelling there would dispose the renderer under compiles still
  // polling it; the bail() after they all finish handles a cancel instead.
  const compileSliced = async (rt, list) => {
    const done = [];
    for (const o of list) {
      done.push(...compileInto(rt, only([o])));
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    }
    return done;
  };
  await Promise.all([...await compileSliced(null, plain), ...await compileSliced(target, depthTwins(plain)), ...compileInto(target, probeScene)]);
  bail();
  renderer.setRenderTarget(target);
  renderer.render(probeScene, camera);
  renderer.setRenderTarget(null);
  await Promise.all([...await compileSliced(null, cut), ...await compileSliced(target, depthTwins(cut))]);
  bail();

  const parts = [...model.children.flatMap((g) => g.children), ...scene.children.filter((o) => o !== model && !o.isLight)];
  // Into a quarter-size canvas: these draws are for the shaders, not the
  // pixels. At full size (4x MSAA) they queued behind the page's own painting
  // while the visitor scrolled, holding a frame for up to ~130 ms each; at
  // 16x9 Chrome waited out each first draw instead (~90 ms).
  renderer.setDrawingBufferSize(Math.ceil(W / 4), Math.ceil(H / 4), dpr);
  for (const part of parts) {
    for (const o of parts) o.visible = o === part;
    renderer.render(scene, camera);
    await breathe();
  }
  renderer.setSize(W, H, false);
  sized = true;
  for (const m of [...twins.map((t) => t.material), probe.material, probe.geometry, target]) m.dispose();
  for (const o of parts) o.visible = true;
  removeEventListener("scroll", onScroll);
  gsap.ticker.remove(follow);
  gsap.ticker.add(frame);

  // For local screenshot and frame-time checks.
  if (import.meta.env.DEV) window.__hx = { tl, state, camera, snap: () => { jump = true; } };

  return {
    setLabels: (text) => { paintLabels(text); measure(); }, // the copy has reflowed too
    destroy() {
      gsap.ticker.remove(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", resize);
      railButtons.forEach((b) => b.removeEventListener("click", goTo));
      st.kill();
      tl.kill();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) {
          if (!m) continue;
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      labelLayer.replaceChildren();
      if (import.meta.env.DEV) delete window.__hx;
    },
  };
}
