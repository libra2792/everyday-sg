import { describe, expect, it } from 'vitest';
import { TAX_DEFAULTS, computeTaxSavings, nsmanRelief, taxOnChargeable, topRate, workingMotherRelief } from './tax';

describe('taxOnChargeable', () => {
  it('matches the cumulative tax in the IRAS rate table', () => {
    expect(taxOnChargeable(20000)).toBe(0);
    expect(taxOnChargeable(30000)).toBeCloseTo(200);
    expect(taxOnChargeable(40000)).toBeCloseTo(550);
    expect(taxOnChargeable(80000)).toBeCloseTo(3350);
    expect(taxOnChargeable(120000)).toBeCloseTo(7950);
    expect(taxOnChargeable(320000)).toBeCloseTo(44550);
    expect(taxOnChargeable(500000)).toBeCloseTo(84150);
    expect(taxOnChargeable(1000000)).toBeCloseTo(199150);
    expect(taxOnChargeable(1100000)).toBeCloseTo(223150);
  });
  it('handles blanks and negatives', () => {
    expect(taxOnChargeable(-5)).toBe(0);
    expect(taxOnChargeable(Number.NaN)).toBe(0);
    expect(topRate(0)).toBe(0);
    expect(topRate(50000)).toBe(0.07);
    expect(topRate(2e6)).toBe(0.24);
  });
});

describe('computeTaxSavings', () => {
  it('employee example: S$96,000, one parent, full SRS and S$8,000 CPF top-up', () => {
    const r = computeTaxSavings(TAX_DEFAULTS);
    expect(Math.round(r.taxBefore)).toBe(3056);
    expect(Math.round(r.taxPayable)).toBe(1040);
    expect(Math.round(r.totalSaving)).toBe(2016);
    expect(Math.round(r.items.find((i) => i.key === 'srs')!.saving)).toBe(1071);
    expect(Math.round(r.claimSaving)).toBe(385);
  });
  it('self-employed: expenses reduce income and compulsory MediSave reduces voluntary room', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, work: 'self', income: 150000, expenses: 30000, medisave: 5000, vc: 99999, cpfFamily: 8000 });
    expect(r.assessable).toBe(120000);
    expect(r.vcRoom).toBe(32740);
    expect(Math.round(r.taxBefore)).toBe(7260);
    expect(Math.round(r.taxPayable)).toBe(862);
  });
  it('no voluntary room when compulsory MediSave already exceeds 37% of net trade income', () => {
    expect(computeTaxSavings({ ...TAX_DEFAULTS, work: 'self', income: 10000, medisave: 4200 }).vcRoom).toBe(0);
  });
  it('foreigners: no CPF relief, higher SRS cap, no own top-up', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, res: 'foreign', srs: 50000 });
    expect(r.srsCap).toBe(35700);
    expect(r.items.find((i) => i.key === 'srs')!.amount).toBe(35700);
    expect(r.items.find((i) => i.key === 'cpfSelf')!.amount).toBe(0);
  });
  it('caps reliefs at S$80,000 and puts donations outside the cap', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, income: 400000, res: 'foreign', srs: 35700, parents: true, parentCount: 2, parentsLiveWithMe: true, kids: true, kidCount: 3, workingMother: true, donation: 10000 });
    expect(r.reliefsOverCap).toBeGreaterThan(0);
    expect(r.items.find((i) => i.key === 'donation')!.saving).toBeGreaterThan(0);
  });
  it('the Parenthood Tax Rebate never takes tax below zero and reports the balance carried forward', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, income: 60000, baby: true, babyOrder: 3 });
    expect(r.taxPayable).toBe(0);
    expect(r.rebateLeft).toBeGreaterThan(0);
  });
  it('no tax, no saving at low income', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, income: 22000 });
    expect(r.taxBefore).toBe(0);
    expect(r.totalSaving).toBe(0);
  });
  it('survives blanks', () => {
    const r = computeTaxSavings({ ...TAX_DEFAULTS, income: Number.NaN, srs: -1, cpfSelf: Number.NaN });
    expect(r.taxPayable).toBe(0);
    expect(Number.isFinite(r.totalSaving)).toBe(true);
  });
});

describe('relief helpers', () => {
  it('NSman Relief for key appointment holders', () => {
    expect(nsmanRelief(false, false)).toBe(1500);
    expect(nsmanRelief(true, false)).toBe(3000);
    expect(nsmanRelief(false, true)).toBe(3500);
    expect(nsmanRelief(true, true)).toBe(5000);
  });
  it("Working Mother's Child Relief mixes old and new rules and caps at earned income", () => {
    expect(workingMotherRelief(1, 0, 96000)).toBe(14400);
    expect(workingMotherRelief(2, 1, 96000)).toBe(14400 + 10000);
    expect(workingMotherRelief(3, 0, 20000)).toBe(12000);
  });
});
