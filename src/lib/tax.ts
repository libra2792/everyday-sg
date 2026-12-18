/**
 * Singapore resident personal income tax: savings from reliefs and year-end moves.
 *
 * Figures were read on IRAS and CPF Board pages in December 2026 and apply to income earned in
 * 2026 (Year of Assessment 2027). They change with each Budget: recheck every February before
 * filing opens on 1 March, and update TAX_YEAR and the constants below together.
 *
 * Pure functions only. Every input is clamped, so blank, negative or absurd values never produce
 * NaN or Infinity.
 */
import { nonNeg } from './finance';

export const TAX_YEAR = { incomeYear: 2026, ya: 2027, deadline: '2026-12-31', checkedOn: '2026-12-18' } as const;

/** Resident rates "From YA 2024 onwards" (IRAS). [upper bound of band, rate] */
export const TAX_BANDS: [number, number][] = [
  [20000, 0],
  [30000, 0.02],
  [40000, 0.035],
  [80000, 0.07],
  [120000, 0.115],
  [160000, 0.15],
  [200000, 0.18],
  [240000, 0.19],
  [280000, 0.195],
  [320000, 0.2],
  [500000, 0.22],
  [1000000, 0.23],
  [Number.POSITIVE_INFINITY, 0.24],
];

export const LIMITS = {
  reliefCap: 80000,
  srsLocal: 15300,
  srsForeign: 35700,
  cpfTopUpSelf: 8000,
  cpfTopUpFamily: 8000,
  cpfAnnualLimit: 37740,
  cpfWageCeiling: 102000,
  donationMultiplier: 2.5,
  wmcrPerChildCap: 46000, // S$50,000 per child, less S$4,000 Qualifying Child Relief
} as const;

export function taxOnChargeable(chargeable: number): number {
  const ci = nonNeg(chargeable);
  let tax = 0;
  let prev = 0;
  for (const [top, rate] of TAX_BANDS) {
    if (ci <= prev) break;
    tax += (Math.min(ci, top) - prev) * rate;
    prev = top;
  }
  return tax;
}

/** Rate on the next dollar of chargeable income: what one more dollar of relief saves. */
export function topRate(chargeable: number): number {
  const ci = nonNeg(chargeable);
  for (const [top, rate] of TAX_BANDS) if (ci <= top) return rate;
  return 0.24;
}

export type AgeBand = 'u55' | '55' | '60' | '65';

export interface TaxInputs {
  income: number;
  work: 'emp' | 'self';
  res: 'local' | 'foreign';
  age: AgeBand;
  expenses: number;
  medisave: number;
  parents: boolean;
  parentCount: number;
  parentsLiveWithMe: boolean;
  kids: boolean;
  kidCount: number;
  workingMother: boolean;
  kidsBorn2024On: number;
  grandparentCare: boolean;
  spouse: boolean;
  nsman: boolean;
  nsActive: boolean;
  nsKey: boolean;
  baby: boolean;
  babyOrder: 1 | 2 | 3;
  srs: number;
  cpfSelf: number;
  vc: number;
  cpfFamily: number;
  donation: number;
}

export const TAX_DEFAULTS: TaxInputs = {
  income: 96000,
  work: 'emp',
  res: 'local',
  age: 'u55',
  expenses: 0,
  medisave: 0,
  parents: true,
  parentCount: 1,
  parentsLiveWithMe: false,
  kids: false,
  kidCount: 1,
  workingMother: false,
  kidsBorn2024On: 0,
  grandparentCare: false,
  spouse: false,
  nsman: false,
  nsActive: false,
  nsKey: false,
  baby: false,
  babyOrder: 1,
  srs: 15300,
  cpfSelf: 8000,
  vc: 0,
  cpfFamily: 0,
  donation: 0,
};

export type TaxItemKey = 'parents' | 'kids' | 'wmcr' | 'gp' | 'spouse' | 'ns' | 'srs' | 'cpfSelf' | 'vc' | 'cpfFamily' | 'donation';

export interface TaxItem {
  key: TaxItemKey;
  label: string;
  kind: 'claim' | 'act';
  /** Relief or deduction amount that counts. */
  amount: number;
  /** Cash the move takes now (0 for claims). */
  cash: number;
  /** Tax saved, added in order after everything above it. */
  saving: number;
}

export interface TaxResult {
  /** Income taxed before reliefs: salary, or business income less expenses. */
  assessable: number;
  automaticReliefs: number;
  vcRoom: number;
  srsCap: number;
  taxBefore: number;
  taxAfterReliefs: number;
  rebate: number;
  rebateUsed: number;
  rebateLeft: number;
  taxPayable: number;
  totalSaving: number;
  claimSaving: number;
  actSaving: number;
  cashForMoves: number;
  chargeableBefore: number;
  chargeableAfter: number;
  reliefsOverCap: number;
  items: TaxItem[];
}

const CPF_EMPLOYEE_RATE: Record<AgeBand, number> = { u55: 0.2, '55': 0.18, '60': 0.125, '65': 0.075 };
const EARNED_INCOME_RELIEF: Record<AgeBand, number> = { u55: 1000, '55': 6000, '60': 8000, '65': 8000 };
const PTR: Record<1 | 2 | 3, number> = { 1: 5000, 2: 10000, 3: 20000 };

export function nsmanRelief(active: boolean, key: boolean): number {
  return key ? (active ? 5000 : 3500) : active ? 3000 : 1500;
}

export function parenthoodRebate(order: 1 | 2 | 3): number {
  return PTR[order] ?? 0;
}

/** Working Mother's Child Relief: children born from 2024 are fixed amounts, older ones a share of earned income. */
export function workingMotherRelief(kids: number, bornFrom2024: number, earned: number): number {
  const n = Math.max(0, Math.floor(nonNeg(kids)));
  const late = Math.min(n, Math.max(0, Math.floor(nonNeg(bornFrom2024))));
  const pre = n - late;
  const income = nonNeg(earned);
  let total = 0;
  for (let i = 1; i <= n; i++) {
    const amt = i <= pre ? income * (i === 1 ? 0.15 : i === 2 ? 0.2 : 0.25) : i === 1 ? 8000 : i === 2 ? 10000 : 12000;
    total += Math.min(amt, LIMITS.wmcrPerChildCap);
  }
  return Math.min(total, income);
}

export function computeTaxSavings(input: TaxInputs): TaxResult {
  const local = input.res === 'local';
  const self = input.work === 'self';
  const gross = nonNeg(input.income);
  const assessable = self ? Math.max(0, gross - nonNeg(input.expenses)) : gross;

  let cpf = 0;
  let compulsoryMediSave = 0;
  if (local && !self) cpf = Math.min(assessable, LIMITS.cpfWageCeiling) * CPF_EMPLOYEE_RATE[input.age];
  if (local && self) {
    compulsoryMediSave = nonNeg(input.medisave);
    cpf = compulsoryMediSave;
  }
  const eir = Math.min(assessable, EARNED_INCOME_RELIEF[input.age]);
  const automaticReliefs = cpf + eir;
  // Voluntary CPF relief: lower of 37% of net trade income or the CPF Annual Limit, less compulsory MediSave.
  const vcRoom = local && self ? Math.max(0, Math.floor(Math.min(assessable * 0.37, LIMITS.cpfAnnualLimit) - compulsoryMediSave)) : 0;
  const srsCap = local ? LIMITS.srsLocal : LIMITS.srsForeign;

  const steps: Omit<TaxItem, 'saving'>[] = [];
  const claim = (key: TaxItemKey, label: string, amount: number) => steps.push({ key, label, kind: 'claim', amount, cash: 0 });
  if (input.parents) claim('parents', 'Parent Relief', Math.min(2, Math.max(1, Math.floor(nonNeg(input.parentCount)) || 1)) * (input.parentsLiveWithMe ? 9000 : 5500));
  if (input.kids) {
    const n = Math.min(10, Math.max(1, Math.floor(nonNeg(input.kidCount)) || 1));
    claim('kids', 'Qualifying Child Relief', n * 4000);
    if (input.workingMother) {
      claim('wmcr', "Working Mother's Child Relief", workingMotherRelief(n, input.kidsBorn2024On, assessable));
      if (input.grandparentCare) claim('gp', 'Grandparent Caregiver Relief', 3000);
    }
  }
  if (input.spouse) claim('spouse', 'Spouse Relief', 2000);
  if (input.nsman) claim('ns', 'NSman Relief', nsmanRelief(input.nsActive, input.nsKey));

  const srs = Math.min(nonNeg(input.srs), srsCap);
  const cpfSelf = local ? Math.min(nonNeg(input.cpfSelf), LIMITS.cpfTopUpSelf) : 0;
  const vc = Math.min(nonNeg(input.vc), vcRoom);
  const cpfFamily = Math.min(nonNeg(input.cpfFamily), LIMITS.cpfTopUpFamily);
  const donation = nonNeg(input.donation);
  steps.push({ key: 'srs', label: 'SRS deposit', kind: 'act', amount: srs, cash: srs });
  steps.push({ key: 'cpfSelf', label: 'CPF top-up for yourself', kind: 'act', amount: cpfSelf, cash: cpfSelf });
  steps.push({ key: 'vc', label: 'Voluntary CPF (self-employed)', kind: 'act', amount: vc, cash: vc });
  steps.push({ key: 'cpfFamily', label: 'CPF top-up for family', kind: 'act', amount: cpfFamily, cash: cpfFamily });
  steps.push({ key: 'donation', label: 'IPC donation (at 250%)', kind: 'act', amount: donation * LIMITS.donationMultiplier, cash: donation });

  const chargeable = (reliefs: number, deductions: number) => Math.max(0, Math.max(0, assessable - deductions) - Math.min(LIMITS.reliefCap, reliefs));
  let reliefs = automaticReliefs;
  let deductions = 0;
  const chargeableBefore = chargeable(reliefs, deductions);
  const taxBefore = taxOnChargeable(chargeableBefore);
  let prevTax = taxBefore;
  const items: TaxItem[] = steps.map((s) => {
    if (s.key === 'donation') deductions += s.amount;
    else reliefs += s.amount;
    const t = taxOnChargeable(chargeable(reliefs, deductions));
    const item = { ...s, saving: Math.max(0, prevTax - t) };
    prevTax = t;
    return item;
  });
  const chargeableAfter = chargeable(reliefs, deductions);
  const taxAfterReliefs = taxOnChargeable(chargeableAfter);
  const rebate = input.baby ? parenthoodRebate(input.babyOrder) : 0;
  const rebateUsed = Math.min(rebate, taxAfterReliefs);
  const taxPayable = taxAfterReliefs - rebateUsed;
  const claimSaving = items.filter((i) => i.kind === 'claim').reduce((s, i) => s + i.saving, 0) + rebateUsed;
  const actSaving = items.filter((i) => i.kind === 'act').reduce((s, i) => s + i.saving, 0);

  return {
    assessable,
    automaticReliefs,
    vcRoom,
    srsCap,
    taxBefore,
    taxAfterReliefs,
    rebate,
    rebateUsed,
    rebateLeft: rebate - rebateUsed,
    taxPayable,
    totalSaving: taxBefore - taxPayable,
    claimSaving,
    actSaving,
    cashForMoves: items.filter((i) => i.kind === 'act').reduce((s, i) => s + i.cash, 0),
    chargeableBefore,
    chargeableAfter,
    reliefsOverCap: Math.max(0, reliefs - LIMITS.reliefCap),
    items,
  };
}
