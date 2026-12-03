import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateQrMatrix, generateQrSvgMarkup } from './qrCodeSvg.ts';

function assertFinderPattern(modules: boolean[][], top: number, left: number): void {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const expected =
        r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      assert.equal(
        modules[top + r][left + c],
        expected,
        `Finder pattern mismatch at (${top + r}, ${left + c})`
      );
    }
  }
}

describe('Offline ISO/IEC 18004 QR Code SVG Generator', () => {
  it('1. Encodes standard non-PII sample QR tokens in Version 2 (25x25) with valid finder patterns and dark module', () => {
    const qr = generateQrMatrix('SVQR-TRB-GAD-014-A1B2C3');
    assert.equal(qr.version, 2);
    assert.equal(qr.size, 25);
    assert.equal(qr.modules.length, 25);
    assert.ok(qr.modules.every((row) => row.length === 25));

    // Three corner finder patterns
    assertFinderPattern(qr.modules, 0, 0);
    assertFinderPattern(qr.modules, 0, qr.size - 7);
    assertFinderPattern(qr.modules, qr.size - 7, 0);

    // Fixed ISO dark module at (4 * version + 9, 8)
    assert.equal(qr.modules[4 * qr.version + 9][8], true);
  });

  it('2. Automatically selects Version 3 (29x29) and Version 4 (33x33) for longer opaque tokens', () => {
    const v3 = generateQrMatrix('SVQR-MAHARASHTRA-DISTRICT-PHC-SAMPLE-00123456');
    assert.equal(v3.version, 3);
    assert.equal(v3.size, 29);

    const v4 = generateQrMatrix('SVQR-' + 'X'.repeat(65));
    assert.equal(v4.version, 4);
    assert.equal(v4.size, 33);
  });

  it('3. Produces self-contained crisp SVG markup with quiet zone and rejects payloads exceeding 78 bytes', () => {
    const svg = generateQrSvgMarkup('SVQR-TRB-MEL-009-9F8E7D', 4);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33"'));
    assert.ok(svg.includes('shape-rendering="crispEdges"'));
    assert.ok(svg.includes('<path d="M'));
    assert.ok(svg.endsWith('</svg>'));

    assert.throws(
      () => generateQrMatrix('S'.repeat(79)),
      /exceeds QR Version 4-L byte capacity/i
    );
  });
});
