/**
 * Content for the "Pay less income tax, legally" guide and the tax savings calculator:
 * every relief and move in one table, and the four how-to videos.
 *
 * Checked against IRAS and CPF Board pages on 18 Dec 2026 for income earned in 2026 (YA 2027).
 * Recheck after every Budget (February). The build notes are in docs/tax-saver.md.
 */

export type TaxVideoId = 'srs' | 'cpfSelf' | 'cpfFamily' | 'vc';

export interface TaxVideo {
  id: TaxVideoId;
  title: string;
  /** Short name for buttons: "Watch: SRS". */
  short: string;
  file: string;
  poster: string;
  /** Length in seconds. */
  duration: number;
  who: string;
  note: string;
  deadline: string;
  selfEmployedOnly?: boolean;
  /** [seconds into the video, what happens]. The videos are silent, so these carry the instructions. */
  steps: [number, string][];
}

export const TAX_VIDEOS: TaxVideo[] = [
  {
    id: 'srs',
    title: 'Deposit into SRS',
    short: 'SRS',
    file: '/videos/srs-contribution.mp4',
    poster: '/videos/srs-contribution.jpg',
    duration: 19,
    who: 'Anyone with taxable income',
    note: 'Shown with OCBC internet banking. DBS and UOB, the other two SRS banks, use different screens but ask for the same things: your SRS account, the amount and the date.',
    deadline: 'Banks only process on business days, and some set earlier year-end cut-offs. 31 Dec 2026 is a Thursday; aim for the week before.',
    steps: [
      [0, 'Log in to your bank and find SRS. At OCBC: Transfers and payments, then Make a SRS Contribution'],
      [4, 'Read the year-end cut-off times on the page'],
      [8, 'Check your remaining cap, then enter the amount'],
      [14, 'Accept the terms and select Next'],
      [16, 'Check the details and submit'],
    ],
  },
  {
    id: 'cpfSelf',
    title: 'Top up your own CPF',
    short: 'own CPF',
    file: '/videos/cpf-topup-self.mp4',
    poster: '/videos/cpf-topup-self.jpg',
    duration: 33,
    who: 'Citizens and PRs below the Full Retirement Sum',
    note: 'Under 55, the money goes to your Special Account; from 55, your Retirement Account. The form shows your estimated tax relief before you pay. If it is less than your top-up, stop and check why.',
    deadline: 'CPF Board must receive it by 31 Dec. Pay the PayNow QR before the time shown, or the application is cancelled.',
    steps: [
      [0, 'Go to cpf.gov.sg, then Forms and e-applications, then Top-ups'],
      [6, 'Open Retirement savings, choose Cash top-ups and CPF transfers for retirement, then Apply online'],
      [12, 'Choose Myself'],
      [16, 'Enter the amount and confirm. The estimated tax relief appears'],
      [22, 'Check your contact details'],
      [24, 'Review, accept the declaration and confirm'],
      [30, 'Pay with the PayNow QR code'],
    ],
  },
  {
    id: 'cpfFamily',
    title: "Top up a parent's CPF",
    short: "a parent's CPF",
    file: '/videos/cpf-topup-family.mp4',
    poster: '/videos/cpf-topup-family.jpg',
    duration: 52,
    who: 'Parents, parents-in-law and grandparents. Spouse or siblings if they earned S$8,000 or less',
    note: 'Choose "Cash top-up via PayNow QR". A CPF transfer from your own account gets no tax relief. The form also tells you if your parent qualifies for a matching grant, which replaces the relief on that part.',
    deadline: 'CPF Board must receive it by 31 Dec. Pay the PayNow QR before the time shown, or the application is cancelled.',
    steps: [
      [0, 'Go to cpf.gov.sg, then Forms and e-applications, then Top-ups'],
      [6, 'Open Retirement savings, choose Cash top-ups and CPF transfers for retirement, then Apply online'],
      [14, 'Accept the terms and select Start'],
      [16, 'Choose Cash top-up via PayNow QR, not CPF transfer'],
      [20, 'Choose My loved one, pick Parent and enter their NRIC'],
      [32, 'Enter the amount and confirm. The estimated tax relief appears'],
      [42, 'Check your contact details'],
      [45, 'Review, accept the declaration and confirm'],
      [51, 'Pay with the PayNow QR code'],
    ],
  },
  {
    id: 'vc',
    title: 'Voluntary CPF contribution',
    short: 'voluntary CPF',
    file: '/videos/voluntary-cpf-self-employed.mp4',
    poster: '/videos/voluntary-cpf-self-employed.jpg',
    duration: 44,
    selfEmployedOnly: true,
    who: 'Self-employed citizens and PRs only',
    note: 'Employees get no tax relief through this form. Any MediSave you still owe is paid off first, before the rest is credited.',
    deadline: 'Pay by 31 Dec. Voluntary contributions are not refunded.',
    steps: [
      [0, 'Go to cpf.gov.sg, then Tools and services, then Forms and e-applications'],
      [4, 'Under Top-ups, open Voluntary contributions, then Top up your 3 CPF accounts'],
      [10, 'Read the notes, accept the terms and select Start'],
      [14, 'Log in with Singpass'],
      [16, 'Choose Myself'],
      [18, 'Enter the amount'],
      [33, 'Check your contact details'],
      [37, 'Review, accept the declaration and submit'],
      [42, 'Pay with the PayNow QR code'],
    ],
  },
];

export const TAX_VIDEO_MAP = Object.fromEntries(TAX_VIDEOS.map((v) => [v.id, v])) as Record<TaxVideoId, TaxVideo>;

export interface TaxStrategyRow {
  name: string;
  worth: string;
  who: string;
  how: string;
  video?: TaxVideoId;
}

export interface TaxStrategyGroup {
  title: string;
  note: string;
  lapsed?: boolean;
  rows: TaxStrategyRow[];
}

export const TAX_STRATEGIES: TaxStrategyGroup[] = [
  {
    title: 'Claim when you file',
    note: 'free, 1 Mar to 18 Apr 2027',
    rows: [
      { name: 'Parent Relief', worth: 'S$9,000 per parent who lives with you, S$5,500 if not. With disability: S$14,000 or S$10,000.', who: 'Parents, grandparents and in-laws aged 55+ who earned S$8,000 or less. Up to 2. If you live apart, you spent at least S$2,000 on them.', how: 'Add in your return. Siblings can split it.' },
      { name: 'Qualifying Child Relief', worth: 'S$4,000 per child. With disability: S$7,500.', who: 'Unmarried children under 16, or older in full-time study, earning S$8,000 or less.', how: 'Add in your return. Parents can split it; the higher earner saves more.' },
      { name: "Working Mother's Child Relief", worth: 'Born from 2024: S$8,000, S$10,000, S$12,000 for 1st, 2nd, 3rd+. Born before 2024: 15%, 20%, 25% of earned income.', who: 'Working mothers who are married, divorced or widowed.', how: 'Add in your return. Capped at S$50,000 per child with child relief, and at 100% of her earned income.' },
      { name: 'Spouse Relief', worth: 'S$2,000. With disability: S$5,500.', who: 'Your spouse earned S$8,000 or less in the year.', how: 'Add in your return.' },
      { name: 'Grandparent Caregiver Relief', worth: 'S$3,000', who: "Working mothers whose own or husband's parent minds a child aged 12 or under and earns S$8,000 or less.", how: 'Add in your return. One claimant per grandparent.' },
      { name: 'Sibling Relief (Disability)', worth: 'S$5,500 per sibling', who: "You support your or your spouse's sibling with a disability.", how: 'Add in your return.' },
      { name: 'NSman Relief', worth: 'Self: S$1,500, or S$3,000 with NS activities. Key appointment holders S$3,500 or S$5,000. Wife S$750. Parent S$750.', who: 'NSmen, their wives and parents.', how: 'Automatic.' },
      { name: 'Earned Income Relief', worth: 'S$1,000 under 55, S$6,000 at 55 to 59, S$8,000 at 60+. Higher with disability.', who: 'Everyone with earned income.', how: 'Automatic.' },
      { name: 'Parenthood Tax Rebate', worth: 'S$5,000, S$10,000, S$20,000 for 1st, 2nd, 3rd+ child. Comes off your tax bill.', who: 'Parents of a child born or adopted in 2026.', how: 'Claim once, the year after the birth. Unused balance carries forward. Spouses can share it.' },
      { name: 'Life Insurance Relief', worth: 'Up to S$5,000 minus your CPF contributions.', who: 'Only if your CPF contributions were under S$5,000, so mostly foreigners and some self-employed.', how: 'Add in your return.' },
    ],
  },
  {
    title: 'Act by 31 December',
    note: 'costs money, mostly locked in',
    rows: [
      { name: 'SRS deposit', worth: 'Up to S$15,300 for citizens and PRs, S$35,700 for foreigners.', who: 'Anyone with taxable income. Worth most at a top rate of 7% or more.', how: 'Deposit by 31 Dec. Locked until retirement age, when only 50% of withdrawals is taxed.', video: 'srs' },
      { name: 'CPF cash top-up for yourself', worth: 'Up to S$8,000', who: 'Citizens and PRs below the Full Retirement Sum (or Basic Healthcare Sum for MediSave).', how: 'CPF Board must receive it by 31 Dec. Cannot be withdrawn as cash.', video: 'cpfSelf' },
      { name: 'CPF cash top-up for family', worth: 'Up to another S$8,000', who: 'Parents, parents-in-law, grandparents and grandparents-in-law. Spouse or siblings if they earned S$8,000 or less the year before, or have a disability.', how: 'CPF Board must receive it by 31 Dec. No relief above the current Full Retirement Sum.', video: 'cpfFamily' },
      { name: 'Voluntary CPF (self-employed)', worth: 'Up to the lower of 37% of net trade income or S$37,740, less the compulsory MediSave you paid.', who: 'Self-employed citizens and PRs with net trade income.', how: 'Pay by 31 Dec. No refunds. Included in your return automatically.', video: 'vc' },
      { name: 'Donations to IPCs', worth: 'Deducted at 250%: S$100 given takes S$250 off income. Outside the S$80,000 cap.', who: 'Cash, listed shares and some other gifts to approved Institutions of a Public Character.', how: 'Give by 31 Dec with your NRIC so it is included automatically.' },
    ],
  },
  {
    title: 'Set up once',
    note: 'no deadline',
    rows: [
      { name: 'Give shared reliefs to the higher earner', worth: 'Same relief, bigger saving. S$4,000 of child relief saves S$280 at 7% and S$600 at 15%.', who: 'Couples (child relief, Parenthood Tax Rebate) and siblings (Parent Relief).', how: 'Agree the split before filing.' },
      { name: 'Claim every business expense', worth: 'Each allowable dollar comes off trade income.', who: 'Self-employed and freelancers.', how: 'Keep receipts all year.' },
      { name: 'Claim rental expenses', worth: 'Mortgage interest plus actual expenses, or a 15% deemed expense.', who: 'Landlords.', how: 'Keep records and pick the method when filing.' },
    ],
  },
  {
    title: 'No longer available',
    note: 'do not look for these',
    lapsed: true,
    rows: [
      { name: 'Course Fees Relief', worth: 'Ended from YA 2026.', who: 'MOF said on 8 Apr 2026 there are no plans to bring it back.', how: '' },
      { name: 'Foreign Domestic Worker Levy Relief', worth: 'Ended from YA 2025.', who: 'Households get help through the concessionary levy instead.', how: '' },
      { name: 'Personal income tax rebate', worth: 'None for YA 2026, none announced for YA 2027.', who: 'YA 2025 had 60%, capped at S$200.', how: '' },
    ],
  },
];
