#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const MAX_BYTES = 50 * 1024 * 1024;

export function auditPdfBilevel(buf) {
  if (!Buffer.isBuffer(buf)) throw new TypeError("Expected Buffer");
  if (buf.length > MAX_BYTES) throw new Error("File exceeds 50 MB audit cap");
  const head = buf.subarray(0, 1024).toString("latin1");
  if (!head.includes("%PDF-")) throw new Error("Not a valid PDF file (missing %PDF- header)");

  const text = buf.toString("latin1");
  const imageXObjects = (text.match(/\/Subtype\s*\/Image\b/g) || []).length;
  const rgbSpaces = (text.match(/\/DeviceRGB\b/g) || []).length;
  const cmykSpaces = (text.match(/\/DeviceCMYK\b/g) || []).length;
  const graySpaces = (text.match(/\/DeviceGray\b/g) || []).length;
  const bpc1 = (text.match(/\/BitsPerComponent\s+1\b/g) || []).length;
  const bpc8 = (text.match(/\/BitsPerComponent\s+8\b/g) || []).length;
  const ccittFilters = (text.match(/\/CCITTFaxDecode\b/g) || []).length;
  const jbig2Filters = (text.match(/\/JBIG2Decode\b/g) || []).length;
  const colorOps = (text.match(/\b(?:RG|rg|K|k)\b/g) || []).length;

  const warnings = [];
  if (rgbSpaces > 0 || cmykSpaces > 0) {
    warnings.push(`Found color spaces (DeviceRGB=${rgbSpaces}, DeviceCMYK=${cmykSpaces}); file is not monochrome`);
  }
  if (bpc8 > 0 && bpc1 === 0) {
    warnings.push(`Found ${bpc8} 8-bit image(s) and zero 1-bit bi-level images; shaded backgrounds may waste laser toner`);
  }
  if (colorOps > 0) {
    warnings.push(`Detected ${colorOps} RGB/CMYK color painting operator token(s)`);
  }

  return {
    imageXObjects,
    rgbSpaces,
    cmykSpaces,
    graySpaces,
    bpc1,
    bpc8,
    ccittFilters,
    jbig2Filters,
    isStrictBilevelImages: imageXObjects > 0 && bpc1 >= imageXObjects && rgbSpaces === 0 && cmykSpaces === 0,
    status: warnings.length === 0 ? "PASS" : "WARN",
    warnings,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const jsonFlag = args.includes("--json");
  const target = args.find((a) => !a.startsWith("-"));
  if (!target) {
    console.error("Usage: node cli.mjs <file.pdf> [--json]");
    process.exit(1);
  }
  const abs = path.resolve(target);
  const stat = fs.statSync(abs);
  if (stat.size > MAX_BYTES) {
    console.error("Error: file exceeds 50 MB limit");
    process.exit(1);
  }
  const result = auditPdfBilevel(fs.readFileSync(abs));
  if (jsonFlag) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`File: ${path.basename(abs)}`);
    console.log(`Images: ${result.imageXObjects} | 1-bit: ${result.bpc1} | 8-bit: ${result.bpc8} | CCITT: ${result.ccittFilters} | JBIG2: ${result.jbig2Filters}`);
    console.log(`ColorSpaces: Gray=${result.graySpaces}, RGB=${result.rgbSpaces}, CMYK=${result.cmykSpaces}`);
    console.log(`Status: ${result.status}`);
    for (const w of result.warnings) console.log(`  - ${w}`);
  }
}
