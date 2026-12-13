import { Buffer } from 'node:buffer';

export function safeConcat(list, totalLength) {
  if (list.length === 0) {
    return Buffer.alloc(0);
  }
  
  if (totalLength === undefined) {
    totalLength = 0;
    for (let i = 0; i < list.length; i++) {
      totalLength += list[i].length;
    }
  }

  const result = Buffer.allocUnsafe(totalLength);
  let offset = 0;
  
  for (let i = 0; i < list.length; i++) {
    const buf = list[i];
    buf.copy(result, offset);
    offset += buf.length;
  }

  return result;
}