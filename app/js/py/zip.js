// Packs text files into an uncompressed zip, in memory. Python imports its standard library from one.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** files: { "path/in/zip.py": "text" } */
export function storeZip(files) {
  const enc = new TextEncoder(), parts = [], index = [];
  let at = 0;
  const header = (size, fill) => { const v = new DataView(new ArrayBuffer(size)); fill(v); return new Uint8Array(v.buffer); };
  for (const [path, text] of Object.entries(files)) {
    const name = enc.encode(path), body = enc.encode(text), crc = crc32(body);
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true); v.setUint32(o + 6, 0x00210000, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, body.length, true); v.setUint32(o + 18, body.length, true); v.setUint16(o + 22, name.length, true); };
    const local = header(30, (v) => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), start = at;
    parts.push(local, name, body); at += 30 + name.length + body.length;
    index.push(header(46, (v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, start, true); }), name);
  }
  const size = index.reduce((n, p) => n + p.length, 0), count = Object.keys(files).length;
  return new Blob([...parts, ...index, header(22, (v) => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, count, true); v.setUint16(10, count, true); v.setUint32(12, size, true); v.setUint32(16, at, true); })], { type: 'application/zip' });
}
