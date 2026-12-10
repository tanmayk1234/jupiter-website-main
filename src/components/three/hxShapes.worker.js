// Runs hxShapes.js off the main thread; posts back each geometry's attribute arrays.
import { shapes } from "./hxShapes.js";

onmessage = ({ data }) => {
  const out = {}, transfer = [];
  for (const [name, geo] of Object.entries(shapes(data))) {
    out[name] = {};
    for (const [key, attr] of Object.entries(geo.attributes)) {
      out[name][key] = attr.array;
      transfer.push(attr.array.buffer);
    }
  }
  postMessage(out, transfer);
};
