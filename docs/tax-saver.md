# Tax saver: build notes

Internal notes for the "Pay less income tax, legally" guide and the tax savings calculator. This folder is not part of the website: Vite publishes only `public/` and the app, so nothing here is deployed.

## Where everything lives

| Piece | Location |
| --- | --- |
| Tax engine (rates, caps, reliefs, savings) | `src/lib/tax.ts`, tests in `src/lib/tax.test.ts` |
| Every relief and move, and the video steps | `src/data/taxSavings.ts` |
| Guide entry | `src/data/guides/cpf.ts` (`pay-less-income-tax`) |
| Quick check and figure | `src/data/quick/cpf.ts` |
| "Watch how" and "Every relief and move" sections | `src/components/TaxVideos.tsx`, `src/components/TaxStrategies.tsx`, wired in `src/pages/GuidePage.tsx` |
| Calculator page | `src/pages/calculators/TaxSavingsCalculator.tsx` at `/calculators/tax-savings` |
| Videos and posters | `public/videos/` (4.4 MB, self-hosted, nothing loads until play) |
| Sources | `src/data/sources.ts` (`TAX_CHECKED`) |

## Yearly update (every February, after the Budget, before filing opens on 1 March)

1. Recheck the IRAS rate table, every relief amount, the S$80,000 cap, SRS caps, CPF top-up caps and rules, the CPF Annual Limit, and any personal tax rebate.
2. Update `TAX_YEAR` and the constants in `src/lib/tax.ts`, the rows in `src/data/taxSavings.ts`, and `TAX_CHECKED` in `src/data/sources.ts`.
3. Update the employee CPF rates by age if they changed (`CPF_EMPLOYEE_RATE`).
4. Re-record the videos if CPF Board or bank screens changed, and update the step timestamps.
5. Run `npm test`.

## What was done to the videos

- Cropped to the page content: removes the screenrec "Microphone Recording is DISABLED" warning, its side toolbar, the black bars and the LastPass pop-up in the SRS video.
- Dropped the audio track (it was silent). The written steps carry the instructions.
- Compressed from 53 MB to 4.4 MB with fast start.
- Checked one frame per second for personal data: NRICs, contact details, account numbers, amounts and QR codes are blurred throughout.

## How it was deployed

The live site is the Netlify project `everyday-sg` (https://everyday-sg.netlify.app). It builds automatically from `main` of `libra2792/everyday-sg` on GitHub; the merge on 20 Dec 2026 (commit `c38b01c`) published this feature. To deploy, merge to `main`.

`.netlify/state.json` links the repo to that project. It used to point at a different project, `everydaysg` (https://everydaysg.netlify.app), which builds from Netlify's own hosted git and is not the live site. A manual upload on 18 Dec 2026 went there by mistake and was later replaced by another deploy to that project.

## Known limits and decisions

- Shipped "as is" on 18 Dec 2026, including the OCBC-only SRS video, labelled as an example. DBS and UOB screens differ.
- On-screen dates ("Payment by 12 Dec 2026", a CPF maintenance notice for 13 Dec 2026) will age; re-record yearly.
- The tax prep checklist tool stays separate from the calculator.
- Not modelled: non-resident rates, being both employed and self-employed, CPF limits that block top-ups (Full Retirement Sum, Basic Healthcare Sum), tax on SRS withdrawals.

## Recheck before next season

- Voluntary CPF cap formula: confirmed by IRAS's worked example; the rule text was read as a summary.
- Whether voluntary CPF relief covers MediSave only or all three accounts (IRAS examples mention MediSave).
- 250% donation deduction to 31 Dec 2029: in the draft Finance (Income Taxes) Bill 2026.
- Rental and business expense rows: not yet checked against IRAS.
- 2026 Basic Healthcare Sum (S$75,500 in 2025).

## Removed

- The "File income tax without the scramble" guide (`tax-filing-prep`) was removed on 20 Dec 2026 so people do not confuse it with "Pay less income tax, legally", matching the change made on the `everydaysg` project. Its links now point to the tax savings guide or the tax prep checklist tool, and `/guides/tax-filing-prep` redirects to `/guides/pay-less-income-tax`.

- Course Fees Relief (ended from YA 2026) and Foreign Domestic Worker Levy Relief (ended from YA 2025) were taken out of the tax prep checklist and quick checks. Amounts users saved earlier for them are ignored.
