import test from "node:test";
import assert from "node:assert/strict";
import { auditPdfBilevel } from "./cli.mjs";

test("passes strict 1-bit CCITT DeviceGray PDF", () => {
  const pdf = Buffer.from(
    "%PDF-1.7\n1 0 obj << /Type /XObject /Subtype /Image /ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /CCITTFaxDecode >> endobj\n%%EOF\n",
    "latin1"
  );
  const res = auditPdfBilevel(pdf);
  assert.equal(res.status, "PASS");
  assert.equal(res.isStrictBilevelImages, true);
  assert.equal(res.bpc1, 1);
  assert.equal(res.ccittFilters, 1);
});

test("flags 8-bit DeviceRGB color scans", () => {
  const pdf = Buffer.from(
    "%PDF-1.7\n1 0 obj << /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 >> endobj\n%%EOF\n",
    "latin1"
  );
  const res = auditPdfBilevel(pdf);
  assert.equal(res.status, "WARN");
  assert.equal(res.isStrictBilevelImages, false);
  assert.ok(res.warnings.length >= 2);
});

test("rejects non-PDF buffer", () => {
  assert.throws(() => auditPdfBilevel(Buffer.from("hello")), /Not a valid PDF/);
});
