import { Buffer } from 'node:buffer';

/**
 * Offset boundary above which Node.js native bindings truncate length and offset
 * arguments to 32 bits. Past 2^32 bytes, `Buffer#copy` writes to the wrong place
 * instead of throwing. See nodejs/node#55422.
 */
export const SAFE_OFFSET = 2 ** 32;

/**
 * Validate the input list and return it as an array of Buffers.
 * @param {Array<Uint8Array>} list
 * @returns {Uint8Array[]}
 */
function toBuffers(list) {
  if (!Array.isArray(list)) {
    throw new TypeError('list must be an array of Buffers or Uint8Arrays');
  }
  for (let i = 0; i < list.length; i++) {
    if (!(list[i] instanceof Uint8Array)) {
      throw new TypeError(`list[${i}] is not a Buffer or Uint8Array`);
    }
  }
  return list;
}

/**
 * Concatenate buffers without ever letting a copy start past the 32-bit boundary.
 *
 * The output is byte-for-byte identical to `Buffer.concat(list, totalLength)`.
 * Each piece is copied into a slice of the destination whose offset stays below
 * `safeOffset`, so the native `copy` call always receives a small, exact offset.
 *
 * @param {Array<Uint8Array>} list buffers to join
 * @param {number} [totalLength] result length; computed from the list when omitted
 * @param {number} [safeOffset] boundary to slice at, defaults to {@link SAFE_OFFSET}
 * @returns {Buffer}
 */
export function safeConcat(list, totalLength, safeOffset = SAFE_OFFSET) {
  const buffers = toBuffers(list);

  let length;
  if (totalLength === undefined) {
    length = 0;
    for (const buf of buffers) {
      length += buf.length;
    }
  } else {
    if (!Number.isSafeInteger(totalLength) || totalLength < 0) {
      throw new RangeError('totalLength must be a non-negative safe integer');
    }
    length = totalLength;
  }

  if (!Number.isSafeInteger(safeOffset) || safeOffset <= 0) {
    throw new RangeError('safeOffset must be a positive safe integer');
  }

  const result = Buffer.allocUnsafe(length);
  let offset = 0;

  for (const buf of buffers) {
    if (offset >= length) {
      break;
    }
    let read = 0;
    while (read < buf.length && offset < length) {
      const room = Math.min(buf.length - read, safeOffset - (offset % safeOffset));
      const roomLeft = Math.min(room, length - offset);
      const target = result.subarray(offset, offset + roomLeft);
      // Buffer#copy keeps the copy native; a plain Uint8Array view falls back to set().
      if (typeof buf.copy === 'function') {
        buf.copy(target, 0, read, read + roomLeft);
      } else {
        target.set(buf.subarray(read, read + roomLeft));
      }
      read += roomLeft;
      offset += roomLeft;
    }
  }

  if (length > offset) {
    // Same contract as Buffer.concat: the tail past the payload is zero-filled.
    result.fill(0, offset);
  }

  return result;
}

export default safeConcat;
