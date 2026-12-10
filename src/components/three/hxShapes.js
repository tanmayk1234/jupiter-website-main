// The tube sheet and the two baffle shapes of the exchanger in graphiteHx.js:
// discs with a hole for every tube, extruded. Their triangulation is the
// costliest step of the build, so graphiteHx.js runs this on a worker thread
// (hxShapes.worker.js), or here on the main thread if the worker can't start.
import { ExtrudeGeometry, Path, Shape, Vector2 } from "three";

// tubes: [y, z] of every tube. Returns { sheet, top, bottom } geometries.
export function shapes({ tubes, RF, RT, CHORD, depth }) {
  // A tube's hole, clockwise like absarc(..., true), with 28 sides like the
  // tube through it. absarc gives a hole 2 x curveSegments points: 80 each,
  // ~4,700 for the tube sheet, whose triangulation then held a frame for
  // 60-70 ms, mid-scroll if the visitor was moving.
  const hole = (x, y, r) => new Path(Array.from({ length: 28 }, (_, i) => {
    const a = (-i / 28) * Math.PI * 2;
    return new Vector2(x + r * Math.cos(a), y + r * Math.sin(a));
  }));
  function tubeSheetGeo() {
    const s = new Shape();
    s.absarc(0, 0, RF, 0, Math.PI * 2, false);
    for (const [y, z] of tubes) s.holes.push(hole(-z, y, RT + 0.003));
    const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
    g.rotateY(Math.PI / 2);
    return g;
  }
  function baffleGeo(windowTop) {
    const Rb = 0.515, a = Math.asin(CHORD / Rb);
    const s = new Shape();
    if (windowTop) s.absarc(0, 0, Rb, a, Math.PI - a, true);   // keeps y < CHORD
    else s.absarc(0, 0, Rb, -a, Math.PI + a, false);            // keeps y > -CHORD
    s.closePath();
    for (const [y, z] of tubes) if (windowTop ? y < CHORD : y > -CHORD) s.holes.push(hole(-z, y, RT + 0.005));
    const g = new ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false, curveSegments: 28 });
    g.translate(0, 0, -0.011);
    g.rotateY(Math.PI / 2);
    return g;
  }
  return { sheet: tubeSheetGeo(), top: baffleGeo(true), bottom: baffleGeo(false) };
}
