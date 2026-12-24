# node-buffer-safe-concat

[![npm](https://img.shields.io/npm/v/node-buffer-safe-concat.svg)](https://www.npmjs.com/package/node-buffer-safe-concat)

`Buffer.concat` that keeps every byte when the destination crosses the 32-bit offset boundary.

## The problem

Node's native `Buffer` bindings take 32-bit length and offset arguments. With a
destination larger than 2^32 bytes, `Buffer.concat` and `Buffer.copy` truncate
those arguments and silently produce a corrupted result instead of throwing.

Tracked upstream: [nodejs/node#55422](https://github.com/nodejs/node/issues/55422)
— open, labelled `confirmed-bug`.

## Upstream status

- **main (v26.4.0+)**: fixed by [#63828](https://github.com/nodejs/node/pull/63828).
- **v22.x / v24.x LTS**: still unfixed. Two draft backports,
  [#68568](https://github.com/nodejs/node/pull/68568) (`v22.x-staging`) and
  [#68580](https://github.com/nodejs/node/pull/68580) (`v24.x-staging`), were
  closed without merge on 2026-12-24 after a maintainer flagged them under the
  [automation and bots](https://github.com/nodejs/node/blob/main/CONTRIBUTING.md#automation-and-bots)
  policy. [nodejs/node#55422](https://github.com/nodejs/node/issues/55422) remains open.
- **npm (this package)**: the workaround for Node 20/22/24 until an LTS fix lands.

## Usage

```js
import { safeConcat } from "node-buffer-safe-concat";

const out = safeConcat([a, b]);        // same contract as Buffer.concat
const padded = safeConcat([a, b], 10); // explicit totalLength, zero-padded
```

## API

### `safeConcat(list, totalLength?, safeOffset?)`

| Argument | Type | Description |
| --- | --- | --- |
| `list` | `Array<Buffer \| Uint8Array>` | Buffers to join. |
| `totalLength` | `number` (optional) | Result length. Computed from the list when omitted. Larger than the payload → zero-padded; smaller → truncated. Same as `Buffer.concat`. |
| `safeOffset` | `number` (optional) | Copy boundary. Defaults to `2^32`. Exposed so tests can exercise the slicing path with a small boundary in milliseconds. |

Returns a `Buffer`. Throws `TypeError` for a non-array argument or a non-buffer
element, `RangeError` for an invalid `totalLength` or `safeOffset`.

### `SAFE_OFFSET`

The default boundary, `2 ** 32`.

## How it works

The destination is allocated once. Each source is copied into a slice of the
destination whose offset stays below `safeOffset`, so every native `copy` call
receives an exact 32-bit-safe offset. The result is byte-for-byte identical to
`Buffer.concat` — the boundary is simply never crossed in a single call.

## Tests

```bash
npm test   # node --test
```

16 tests covering: equivalence with `Buffer.concat` (empty list, many buffers,
padded, truncated), the boundary crossing itself, a 64 MiB concatenation, and
argument validation.

CI runs the suite on Node 20, 22 and 24.

## Compatibility

Node.js >= 20.

## License

MIT
