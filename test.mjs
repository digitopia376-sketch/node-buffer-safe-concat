import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { safeConcat } from './solution.mjs';

const buf1 = Buffer.from([1, 2]);
const buf2 = Buffer.from([3, 4]);
const result = safeConcat([buf1, buf2]);

assert.equal(result.length, 4);
assert.equal(result[0], 1);
assert.equal(result[3], 4);

console.log('TESTS PASSED');