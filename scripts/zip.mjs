// Packs a folder into a ZIP file, so that a sample project can be downloaded as one file.
import fs from 'node:fs'
import path from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'

export function zipFolder(dir) {
  const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).filter((f) => !/[\\/](bin|obj)[\\/]/.test(f)).sort()
  const parts = [], list = []; let at = 0
  for (const file of files) {
    const name = Buffer.from(`${path.basename(dir)}/${path.relative(dir, file).split(path.sep).join('/')}`), data = fs.readFileSync(file), packed = deflateRawSync(data), head = Buffer.alloc(26)
    // version, UTF-8 names, deflate, time 0:00, date 2026-01-01, checksum, sizes, length of the name
    head.writeUInt16LE(20, 0); head.writeUInt16LE(0x0800, 2); head.writeUInt16LE(8, 4); head.writeUInt16LE(0, 6); head.writeUInt16LE(((2026 - 1980) << 9) | (1 << 5) | 1, 8)
    head.writeUInt32LE(crc32(data), 10); head.writeUInt32LE(packed.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(name.length, 22)
    const entry = Buffer.alloc(14); entry.writeUInt32LE(at, 10)
    list.push(Buffer.concat([Buffer.from('504b01021400', 'hex'), head, entry, name]))
    const local = Buffer.concat([Buffer.from('504b0304', 'hex'), head, name, packed]); parts.push(local); at += local.length
  }
  const index = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(index.length, 12); end.writeUInt32LE(at, 16)
  return Buffer.concat([...parts, index, end])
}
