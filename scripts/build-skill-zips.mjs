#!/usr/bin/env node
/**
 * Builds reproducible `<slug>.zip` bundles (containing `<slug>/SKILL.md`) into `dist/skills/`
 * for GitHub Releases and Claude.ai `Settings -> Customize -> Skills -> Upload Skill`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const OUT_DIR = path.join(ROOT, 'dist', 'skills');

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Bytes(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildSkillZip(slug, mdContent) {
  const enc = new TextEncoder();
  const dirBytes = enc.encode(`${slug}/`);
  const fileBytes = enc.encode(`${slug}/SKILL.md`);
  const dataBytes = enc.encode(mdContent);
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const entries = [
    { name: dirBytes, data: new Uint8Array(0), crc: 0, attr: ((0o040755 << 16) | 0x10) >>> 0 },
    { name: fileBytes, data: dataBytes, crc: crc32Bytes(dataBytes), attr: (0o100644 << 16) >>> 0 },
  ];

  let localSize = 0;
  let centralSize = 0;
  for (const e of entries) {
    localSize += 30 + e.name.byteLength + e.data.byteLength;
    centralSize += 46 + e.name.byteLength;
  }
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const offsets = [];
  let off = 0;

  for (const e of entries) {
    offsets.push(off);
    view.setUint32(off, 0x04034b50, true);
    view.setUint16(off + 4, 20, true);
    view.setUint16(off + 6, 0x0800, true);
    view.setUint16(off + 8, 0, true);
    view.setUint16(off + 10, dosTime, true);
    view.setUint16(off + 12, dosDate, true);
    view.setUint32(off + 14, e.crc, true);
    view.setUint32(off + 18, e.data.byteLength, true);
    view.setUint32(off + 22, e.data.byteLength, true);
    view.setUint16(off + 26, e.name.byteLength, true);
    view.setUint16(off + 28, 0, true);
    off += 30;
    out.set(e.name, off);
    off += e.name.byteLength;
    out.set(e.data, off);
    off += e.data.byteLength;
  }

  const centralStart = off;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    view.setUint32(off, 0x02014b50, true);
    view.setUint16(off + 4, (3 << 8) | 20, true);
    view.setUint16(off + 6, 20, true);
    view.setUint16(off + 8, 0x0800, true);
    view.setUint16(off + 10, 0, true);
    view.setUint16(off + 12, dosTime, true);
    view.setUint16(off + 14, dosDate, true);
    view.setUint32(off + 16, e.crc, true);
    view.setUint32(off + 20, e.data.byteLength, true);
    view.setUint32(off + 24, e.data.byteLength, true);
    view.setUint16(off + 28, e.name.byteLength, true);
    view.setUint16(off + 30, 0, true);
    view.setUint16(off + 32, 0, true);
    view.setUint16(off + 34, 0, true);
    view.setUint16(off + 36, 0, true);
    view.setUint32(off + 38, e.attr, true);
    view.setUint32(off + 42, offsets[i], true);
    off += 46;
    out.set(e.name, off);
    off += e.name.byteLength;
  }

  view.setUint32(off, 0x06054b50, true);
  view.setUint16(off + 8, entries.length, true);
  view.setUint16(off + 10, entries.length, true);
  view.setUint32(off + 12, off - centralStart, true);
  view.setUint32(off + 16, centralStart, true);
  return out;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const slugs = fs
  .readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

for (const slug of slugs) {
  const mdPath = path.join(SKILLS_DIR, slug, 'SKILL.md');
  const md = fs.readFileSync(mdPath, 'utf8');
  const zip = buildSkillZip(slug, md);
  const outPath = path.join(OUT_DIR, `${slug}.zip`);
  fs.writeFileSync(outPath, zip);
  console.log(`Built ${outPath} (${zip.byteLength} bytes)`);
}
