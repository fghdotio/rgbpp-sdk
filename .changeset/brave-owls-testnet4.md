---
'@rgbpp-sdk/ckb': minor
'rgbpp': minor
---

feat: support BTC Testnet4

Add `'Testnet4'` to `BTCTestnetType`. With `isMainnet: false` and `btcTestnetType: 'Testnet4'` the SDK uses the RGB++ lock and BTC time lock deployed on CKB Testnet for BTC Testnet4, whose SPV client starts at BTC Testnet4 block 163296.

`fetchTypeIdCellDeps` reads the `testnet4` key of the typeid-contract-cell-deps service when it exists and otherwise uses the SDK constants; it never falls back to the `testnet` key, which holds the BTC Testnet3 deployment.
