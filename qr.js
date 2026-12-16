/** QR matrix helper built on the vendored MIT qrcode-generator library. */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const qrcode = require('./vendor/qrcode-generator.cjs')

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']

/**
 * Encode text as a byte-mode QR code and return a compact, serializable matrix.
 * The client draws the matrix itself and never needs a QR dependency.
 * @param {string} text
 * @param {'L'|'M'|'Q'|'H'} [level]
 * @returns {{ size: number, bits: string }}
 */
export function qrMatrix(text, level = 'M') {
  const code = qrcode(0, level)
  code.addData(text, 'Byte')
  code.make()
  const size = code.getModuleCount()
  const rows = []
  for (let row = 0; row < size; row++) {
    let bits = ''
    for (let col = 0; col < size; col++) bits += code.isDark(row, col) ? '1' : '0'
    rows.push(bits)
  }
  return { size, bits: rows.join('') }
}
