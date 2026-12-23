# pdf-bilevel-bw-audit

Zero-dependency Node.js CLI to audit PDF images and color spaces for true 1-bit bi-level black-and-white compliance (`/BitsPerComponent 1`, `/CCITTFaxDecode`, `/JBIG2Decode`, `/DeviceGray`) vs 8-bit grayscale or RGB toner bloat.

## Usage

```bash
node cli.mjs scan.pdf
node cli.mjs scan.pdf --json
```

## Run Tests

```bash
npm test
```

## Browser Tool

Convert PDFs to monochrome or grayscale locally in browser RAM with 0 KB uploaded at [PDFFields PDF to Grayscale](https://www.pdffields.com/convert-pdf-to-black-and-white).

## License

MIT
