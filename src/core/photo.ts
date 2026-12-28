/* Reads what a JPEG says about the person who took it. Works on the bytes, in the browser. */
export interface PhotoFacts { lat?: number; lon?: number; camera?: string; taken?: string; software?: string; owner?: string }
export function readExif(buf: ArrayBuffer): PhotoFacts {
  const v = new DataView(buf), out: PhotoFacts = {}; if (v.byteLength < 12 || v.getUint16(0) !== 0xffd8) return out;
  let p = 2, tiff = -1;
  while (p + 4 < v.byteLength) { const mark = v.getUint16(p); if ((mark & 0xff00) !== 0xff00 || mark === 0xffda) break; const len = v.getUint16(p + 2); if (mark === 0xffe1 && p + 10 < v.byteLength && v.getUint32(p + 4) === 0x45786966) { tiff = p + 10; break; } p += 2 + len; }
  if (tiff < 0 || tiff + 8 > v.byteLength) return out;
  const le = v.getUint16(tiff) === 0x4949, u16 = (o: number) => v.getUint16(tiff + o, le), u32 = (o: number) => v.getUint32(tiff + o, le);
  const text = (e: number) => { const n = u32(e + 4), o = n > 4 ? u32(e + 8) : e + 8; let s = ""; for (let i = 0; i < Math.min(n, 120); i++) { const c = v.getUint8(tiff + o + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
  const ratio = (o: number) => u32(o) / (u32(o + 4) || 1), dms = (e: number) => { const o = u32(e + 8); return ratio(o) + ratio(o + 8) / 60 + ratio(o + 16) / 3600; };
  const entries = (o: number) => Array.from({ length: u16(o) }, (_, i) => o + 2 + i * 12);
  try {
    let make = "", model = "";
    for (const e of entries(u32(4))) switch (u16(e)) {
      case 0x10f: make = text(e); break; case 0x110: model = text(e); break; case 0x131: out.software = text(e) || undefined; break; case 0x13b: out.owner = text(e) || undefined; break; case 0x132: out.taken ??= text(e) || undefined; break;
      case 0x8769: for (const x of entries(u32(e + 8))) if (u16(x) === 0x9003) out.taken = text(x) || out.taken; break;
      case 0x8825: { let la = NaN, lo = NaN, ns = 1, ew = 1; for (const x of entries(u32(e + 8))) switch (u16(x)) { case 1: ns = text(x) === "S" ? -1 : 1; break; case 2: la = dms(x); break; case 3: ew = text(x) === "W" ? -1 : 1; break; case 4: lo = dms(x); break; } if (Number.isFinite(la) && Number.isFinite(lo) && (la || lo)) { out.lat = la * ns; out.lon = lo * ew; } break; }
    }
    out.camera = (model.startsWith(make) ? model : `${make} ${model}`).trim() || undefined;
  } catch { /* a damaged block: keep what was read */ }
  return out;
}
export interface Box { x: number; y: number; w: number; h: number }
/** Draws the photo again with the boxes covered. A drawn copy carries none of the original's hidden data. */
export async function cleanCopy(img: ImageBitmap, boxes: Box[], type = "image/jpeg"): Promise<Blob> {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d")!; g.drawImage(img, 0, 0); g.fillStyle = "#0F1412";
  for (const b of boxes) g.fillRect(b.x * img.width, b.y * img.height, b.w * img.width, b.h * img.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), type, 0.92));
}
