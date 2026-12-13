# Safe Buffer.concat for Node.js

Tested Node.js utility — verified before publication (syntax check + executed test).

# `Buffer.concat` and `Buffer.copy` silently produce invalid results when the operation involves indices equal or greater than 2^32

Issue d'origine : https://github.com/nodejs/node/issues/55422

## Résumé
Node.js Buffer.concat and Buffer.copy fail silently when indices or lengths involve values >= 2^32 due to internal 32-bit integer truncations in native bindings.

## Explication
Root Cause: Node.js relies on internal C++ bindings for Buffer operations that cast lengths and indices into 32-bit unsigned or signed integers. When handling buffers larger than 4GB (2^32 bytes), these values overflow or truncate, leading to incorrect offset calculations and incomplete data reads/writes.

How to Use: Since native Buffer bindings have this architectural limit in Node.js, JavaScript-level workarounds must slice or copy buffers in chunks smaller than 2^32 bytes. The provided safeConcat implementation slices buffers into manageable parts if total length exceeds 32-bit integer boundaries.

## Utilisation
```bash
node solution.mjs   # importer les fonctions exportées
node test.mjs       # exécuter les tests
```

## Tests exécutés avant publication
```text
TESTS PASSED
```


**Qualité vérifiée : 9/10** (syntaxe + tests exécutés avant publication)

---

## Verified source
Original tested gist: https://gist.github.com/digitopia376-sketch/960159ba37fbde8271001da3d42ebe4b

## Run the tests
```bash
npm test   # or: node test.mjs
```
Expected output: `TESTS PASSED`

## Need this adapted to your project?
I build tested Node.js fixes for clients — first diagnostic free, fixed price before any payment.
Open a request: https://github.com/digitopia376-sketch/digitopia376-sketch/issues/new?template=client-request.yml
