import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
export const extension = fixture => fixture.format === "tiff" ? "tif" : fixture.format;

export async function loadProfile(path, reference) {
  if (!path) throw new Error("Set PREFLIGHT_ICC to the unmodified ICC sRGB2014 reference profile.");
  const profile = await readFile(path);
  if (sha256(profile) !== reference.sha256) throw new Error("ICC reference digest mismatch.");
  return profile;
}

function pixels({ width, height, channels, bits, group }) {
  const bytes = Buffer.alloc(width * height * channels * (bits / 8));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width - 0.5;
      const v = y / height - 0.5;
      const angle = (group + 1) * Math.PI / 17;
      const a = u * Math.cos(angle) + v * Math.sin(angle);
      const b = v * Math.cos(angle) - u * Math.sin(angle);
      const band = Math.floor((a + 1) * (6 + group % 5));
      const radial = Math.hypot(a + 0.13, b - 0.07);
      const motif = radial < 0.25 ? Math.floor(radial * (13 + group % 7)) : band;
      const light = Math.round(24 * (v + 0.5)) * 3;
      const colour = [
        34 + (group * 23 + motif * 29) % 147 + light,
        21 + (group * 11 + motif * 43) % 159 + light,
        52 + (group * 31 + motif * 17) % 126 + light,
        100 + motif * 8,
      ];
      for (let channel = 0; channel < channels; channel++) {
        const value = Math.min(255, colour[channel]);
        if (bits === 16) { bytes.writeUInt16LE(value * 257, offset); offset += 2; }
        else bytes[offset++] = value;
      }
    }
  }
  return bytes;
}

function packBits(data, rowBytes) {
  const chunks = [];
  for (let row = 0; row < data.length; row += rowBytes) {
    for (let index = row; index < row + rowBytes; index += 128) {
      const chunk = data.subarray(index, Math.min(index + 128, row + rowBytes));
      chunks.push(Buffer.of(chunk.length - 1), chunk);
    }
  }
  return Buffer.concat(chunks);
}

function tiff(spec, data, profile) {
  const { width, height, channels, bits, embeddedPpi } = spec;
  const packed = spec.compression === "packbits";
  const strip = packed ? packBits(data, width * channels * bits / 8) : data;
  const short = (tag, ...values) => ({ tag, type: 3, values });
  const long = (tag, value) => ({ tag, type: 4, values: [value] });
  const rational = tag => ({ tag, type: 5, values: [embeddedPpi, 1] });
  const entries = [
    long(256, width), long(257, height), short(258, ...Array(channels).fill(bits)),
    short(259, packed ? 32773 : 1), short(262, channels === 1 ? 1 : 2),
    long(273, 0), short(274, 1), short(277, channels), long(278, height),
    long(279, strip.length), rational(282), rational(283), short(284, 1),
    short(296, 2), short(339, ...Array(channels).fill(1)),
  ];
  if (channels === 4) entries.push(short(338, 2));
  if (profile) entries.push({ tag: 34675, type: 7, data: profile });
  entries.sort((a, b) => a.tag - b.tag);

  let cursor = 8 + 2 + entries.length * 12 + 4;
  for (const entry of entries) {
    if (entry.type !== 7) {
      const width = entry.type === 3 ? 2 : 4;
      entry.data = Buffer.alloc(entry.values.length * width);
      for (const [index, value] of entry.values.entries()) entry.data.writeUIntLE(value, index * width, width);
    }
    entry.count = entry.type === 5 ? 1 : entry.values?.length ?? entry.data.length;
    if (entry.data.length > 4) {
      entry.offset = cursor;
      cursor += entry.data.length + entry.data.length % 2;
    }
  }
  const output = Buffer.alloc(cursor + strip.length);
  output.write("II", 0);
  output.writeUInt16LE(42, 2);
  output.writeUInt32LE(8, 4);
  output.writeUInt16LE(entries.length, 8);
  for (const [index, entry] of entries.entries()) {
    const start = 10 + index * 12;
    output.writeUInt16LE(entry.tag, start);
    output.writeUInt16LE(entry.type, start + 2);
    output.writeUInt32LE(entry.count, start + 4);
    if (entry.tag === 273) output.writeUInt32LE(cursor, start + 8);
    else if (entry.offset) {
      output.writeUInt32LE(entry.offset, start + 8);
      entry.data.copy(output, entry.offset);
    } else entry.data.copy(output, start + 8);
  }
  strip.copy(output, cursor);
  return spec.truncated ? output.subarray(0, 34) : output;
}

function chunk(type, payload) {
  const output = Buffer.alloc(payload.length + 12);
  output.writeUInt32BE(payload.length);
  output.write(type, 4);
  payload.copy(output, 8);
  let crc = 0xffffffff;
  for (const byte of output.subarray(4, -4)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  output.writeUInt32BE((crc ^ 0xffffffff) >>> 0, output.length - 4);
  return output;
}

function png({ width, height, embeddedPpi }, data, profile) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const density = Buffer.alloc(9);
  density.writeUInt32BE(Math.round(embeddedPpi / 0.0254));
  density.writeUInt32BE(Math.round(embeddedPpi / 0.0254), 4);
  density[8] = 1;
  const rowBytes = width * 3;
  const scanlines = Buffer.alloc((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) data.copy(scanlines, y * (rowBytes + 1) + 1, y * rowBytes, (y + 1) * rowBytes);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header), chunk("pHYs", density),
    chunk("iCCP", Buffer.concat([Buffer.from([115, 82, 71, 66, 0, 0]), deflateSync(profile)])),
    chunk("IDAT", deflateSync(scanlines)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function fixture(spec, reference) {
  const data = pixels(spec);
  const profile = spec.profile === "reference" ? reference : spec.profile === "invalid" ? Buffer.alloc(132) : null;
  if (spec.format === "png") return png(spec, data, profile);
  if (spec.format === "ppm") return Buffer.concat([Buffer.from(`P6\n${spec.width} ${spec.height}\n255\n`), data]);
  return tiff(spec, data, profile);
}
