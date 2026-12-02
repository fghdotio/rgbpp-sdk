import { describe, it, expect } from 'vitest';
import {
  getBtcTimeLockConfigDep,
  getBtcTimeLockDep,
  getBtcTimeLockScript,
  getRgbppLockConfigDep,
  getRgbppLockDep,
  getRgbppLockScript,
} from '../constants';
import { CellDepsObject, fetchTypeIdCellDeps } from './cell-dep';
import { isBtcTimeLockCell, isRgbppLockCell, isRgbppLockOrBtcTimeLock } from './rgbpp';

// CKB testnet deployment for BTC Testnet4
const RGBPP_TESTNET4_CODE_HASH = '0x633d6d41e668c86960f85f50bcebbf59d08a281ced4ecf329e82ac6bda4d07ab';
const RGBPP_TESTNET4_DEP_TX = '0x0b22b592f5e873cb9084a682a1d86cb9fc2b48ecebb342dbe1077014c08c5ca4';
const BTC_TIME_TESTNET4_CODE_HASH = '0xa9899b3b247b0486e264e0b6a71714cd22eee237ea1d6f6276d102ddc993a6c6';
const BTC_TIME_TESTNET4_DEP_TX = '0x9a3f4c9f12579b433d2c1a821bf7a03512168a08860749b6b0717ea2a546026d';

const dep = (txHash: string): CKBComponents.CellDep => ({ outPoint: { txHash, index: '0x0' }, depType: 'code' });

// A remote cell deps object as served today: no testnet4 key
const vendorCellDepsWithoutTestnet4 = {
  rgbpp: {
    mainnet: dep(getRgbppLockDep(true).outPoint!.txHash),
    testnet: dep(getRgbppLockDep(false, 'Testnet3').outPoint!.txHash),
    signet: dep(getRgbppLockDep(false, 'Signet').outPoint!.txHash),
  },
  btcTime: {
    mainnet: dep(getBtcTimeLockDep(true).outPoint!.txHash),
    testnet: dep(getBtcTimeLockDep(false, 'Testnet3').outPoint!.txHash),
    signet: dep(getBtcTimeLockDep(false, 'Signet').outPoint!.txHash),
  },
} as unknown as CellDepsObject;

describe('BTC Testnet4 deployment', () => {
  it('returns the Testnet4 lock scripts and cell deps', () => {
    expect(getRgbppLockScript(false, 'Testnet4').codeHash).toBe(RGBPP_TESTNET4_CODE_HASH);
    expect(getRgbppLockDep(false, 'Testnet4').outPoint).toEqual({ txHash: RGBPP_TESTNET4_DEP_TX, index: '0x0' });
    expect(getRgbppLockConfigDep(false, 'Testnet4').outPoint).toEqual({ txHash: RGBPP_TESTNET4_DEP_TX, index: '0x1' });

    expect(getBtcTimeLockScript(false, 'Testnet4').codeHash).toBe(BTC_TIME_TESTNET4_CODE_HASH);
    expect(getBtcTimeLockDep(false, 'Testnet4').outPoint).toEqual({ txHash: BTC_TIME_TESTNET4_DEP_TX, index: '0x0' });
    expect(getBtcTimeLockConfigDep(false, 'Testnet4').outPoint).toEqual({
      txHash: BTC_TIME_TESTNET4_DEP_TX,
      index: '0x1',
    });
  });

  it('keeps Testnet3 as the default and mainnet unaffected', () => {
    expect(getRgbppLockScript(false).codeHash).toBe(getRgbppLockScript(false, 'Testnet3').codeHash);
    expect(getRgbppLockScript(false).codeHash).not.toBe(RGBPP_TESTNET4_CODE_HASH);
    expect(getRgbppLockScript(true, 'Testnet4').codeHash).toBe(getRgbppLockScript(true).codeHash);
    expect(getBtcTimeLockScript(true, 'Testnet4').codeHash).toBe(getBtcTimeLockScript(true).codeHash);
  });

  it('recognizes Testnet4 RGB++ and BTC time lock cells on CKB testnet only', () => {
    const rgbppLock = { ...getRgbppLockScript(false, 'Testnet4'), args: '0x' };
    const btcTimeLock = { ...getBtcTimeLockScript(false, 'Testnet4'), args: '0x' };
    const output = (lock: CKBComponents.Script) => ({ lock, capacity: '0x0' });

    expect(isRgbppLockCell(output(rgbppLock), false)).toBe(true);
    expect(isRgbppLockCell(output(rgbppLock), true)).toBe(false);
    expect(isBtcTimeLockCell(output(btcTimeLock), false)).toBe(true);
    expect(isRgbppLockOrBtcTimeLock(rgbppLock, false)).toBe(true);
    expect(isRgbppLockOrBtcTimeLock(btcTimeLock, false)).toBe(true);
  });

  it('falls back to the SDK constants, not the testnet3 key, when the remote has no testnet4 key', async () => {
    const [rgbppDep, rgbppConfigDep, btcTimeDep, btcTimeConfigDep] = await fetchTypeIdCellDeps(
      false,
      { rgbpp: true, btcTime: true },
      'Testnet4',
      vendorCellDepsWithoutTestnet4,
    );
    expect(rgbppDep.outPoint).toEqual({ txHash: RGBPP_TESTNET4_DEP_TX, index: '0x0' });
    expect(rgbppConfigDep.outPoint).toEqual({ txHash: RGBPP_TESTNET4_DEP_TX, index: '0x1' });
    expect(btcTimeDep.outPoint).toEqual({ txHash: BTC_TIME_TESTNET4_DEP_TX, index: '0x0' });
    expect(btcTimeConfigDep.outPoint).toEqual({ txHash: BTC_TIME_TESTNET4_DEP_TX, index: '0x1' });
  });

  it('uses the remote testnet4 key when it is published', async () => {
    const upgradedTx = '0x' + '11'.repeat(32);
    const vendorCellDeps = {
      ...vendorCellDepsWithoutTestnet4,
      rgbpp: { ...vendorCellDepsWithoutTestnet4.rgbpp, testnet4: dep(upgradedTx) },
    } as CellDepsObject;
    const [rgbppDep, rgbppConfigDep] = await fetchTypeIdCellDeps(false, { rgbpp: true }, 'Testnet4', vendorCellDeps);
    expect(rgbppDep.outPoint).toEqual({ txHash: upgradedTx, index: '0x0' });
    expect(rgbppConfigDep.outPoint).toEqual({ txHash: upgradedTx, index: '0x1' });
  });

  it('still selects the testnet3 and signet keys for the other BTC testnets', async () => {
    const [testnet3Dep] = await fetchTypeIdCellDeps(false, { rgbpp: true }, 'Testnet3', vendorCellDepsWithoutTestnet4);
    const [signetDep] = await fetchTypeIdCellDeps(false, { rgbpp: true }, 'Signet', vendorCellDepsWithoutTestnet4);
    const [mainnetDep] = await fetchTypeIdCellDeps(true, { rgbpp: true }, undefined, vendorCellDepsWithoutTestnet4);
    expect(testnet3Dep.outPoint?.txHash).toBe(vendorCellDepsWithoutTestnet4.rgbpp.testnet.outPoint!.txHash);
    expect(signetDep.outPoint?.txHash).toBe(vendorCellDepsWithoutTestnet4.rgbpp.signet.outPoint!.txHash);
    expect(mainnetDep.outPoint?.txHash).toBe(vendorCellDepsWithoutTestnet4.rgbpp.mainnet.outPoint!.txHash);
  });
});
