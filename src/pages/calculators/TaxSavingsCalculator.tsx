import { useMemo, useState, type ReactNode } from 'react';
import { usePersistentState } from '@/lib/usePersistentState';
import { usePrefill } from '@/lib/usePrefill';
import { sgd } from '@/lib/format';
import { LIMITS, TAX_DEFAULTS, TAX_YEAR, computeTaxSavings, nsmanRelief, parenthoodRebate, topRate, type AgeBand, type TaxInputs } from '@/lib/tax';
import type { TaxVideoId } from '@/data/taxSavings';
import { CalculatorShell, InputGroup, ResultsPanel } from '@/components/calculators/CalculatorShell';
import { NumberField, Segmented, SliderField } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Stat, StatGrid } from '@/components/ui/Panel';
import { BarList } from '@/components/charts/Charts';
import { Note } from '@/components/ui/Misc';
import { TaxVideoDialog, WatchButton } from '@/components/TaxVideos';

const pctLabel = (r: number) => `${Math.round(r * 1000) / 10}%`;

/** A relief question: tick it, see the relief's name and amount, answer follow-ups only when ticked. */
function ReliefToggle({ id, checked, onChange, question, relief, amount, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; question: string; relief: string; amount: string; children?: ReactNode }) {
  return (
    <div className={`rounded-md border ${checked ? 'border-sage-400 bg-sage-50' : 'border-stone-300 bg-stone-50'}`}>
      <label htmlFor={id} className="grid cursor-pointer grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3">
        <input id={id} type="checkbox" className="h-[18px] w-[18px] cursor-pointer accent-sage-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="min-w-0">
          <span className="block text-[14.5px] leading-5 text-ink">{question}</span>
          <span className="block text-[12.5px] font-medium text-sage-700">{relief}</span>
        </span>
        <span className="text-right text-[12.5px] tabular-nums text-ink-faint">{amount}</span>
      </label>
      {checked && children && <div className="space-y-3 px-3.5 pb-3.5 pl-[46px]">{children}</div>}
    </div>
  );
}

function Check({ id, checked, onChange, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2 text-[14px] leading-5 text-ink">
      <input id={id} type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-sage-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export default function TaxSavingsCalculator() {
  const [state, setState, reset] = usePersistentState<TaxInputs>('calc:tax-savings', TAX_DEFAULTS);
  const prefilled = usePrefill(setState, { income: 'income', srs: 'srs', cpfself: 'cpfSelf' }, (params, s) => ({
    ...s,
    ...(params.has('parents') ? { parents: params.get('parents') === '1' } : {}),
    ...(params.has('kids') ? { kids: params.get('kids') === '1' } : {}),
  }));
  const [video, setVideo] = useState<TaxVideoId | null>(null);
  const s = { ...TAX_DEFAULTS, ...state };
  const r = useMemo(() => computeTaxSavings(s), [s]);
  const set = <K extends keyof TaxInputs>(key: K) => (v: TaxInputs[K]) => setState((p) => ({ ...TAX_DEFAULTS, ...p, [key]: v }));
  const item = (key: string) => r.items.find((i) => i.key === key);
  const local = s.res === 'local';
  const self = s.work === 'self';
  const rateNow = topRate(r.chargeableAfter);
  const days = Math.ceil((new Date(`${TAX_YEAR.deadline}T23:59:59+08:00`).getTime() - Date.now()) / 86400000);
  const kidRelief = ['kids', 'wmcr', 'gp'].reduce((sum, k) => sum + (item(k)?.amount ?? 0), 0);
  const saves = (key: string, cash: number) => {
    if (!cash) return '';
    const sv = item(key)?.saving ?? 0;
    return sv >= 1 ? `saves ${sgd(sv)}` : 'saves nothing';
  };
  const todo: { text: string; video?: TaxVideoId }[] = [];
  if ((item('srs')?.cash ?? 0) > 0) todo.push({ text: `Deposit ${sgd(item('srs')!.cash)} into SRS`, video: 'srs' });
  if ((item('cpfSelf')?.cash ?? 0) > 0) todo.push({ text: `Top up ${sgd(item('cpfSelf')!.cash)} to your CPF`, video: 'cpfSelf' });
  if ((item('vc')?.cash ?? 0) > 0) todo.push({ text: `Make a voluntary CPF contribution of ${sgd(item('vc')!.cash)}`, video: 'vc' });
  if ((item('cpfFamily')?.cash ?? 0) > 0) todo.push({ text: `Top up ${sgd(item('cpfFamily')!.cash)} to a parent's CPF`, video: 'cpfFamily' });
  if ((item('donation')?.cash ?? 0) > 0) todo.push({ text: `Donate ${sgd(item('donation')!.cash)} to an IPC, with your NRIC` });

  const breakdown = [
    ...r.items.filter((i) => i.kind === 'claim' && i.saving >= 1).map((i) => ({ label: i.label, value: i.saving, colour: 'var(--chart-1)' })),
    ...(r.rebateUsed > 0 ? [{ label: 'Parenthood Tax Rebate', value: r.rebateUsed, colour: 'var(--chart-1)' }] : []),
    ...r.items.filter((i) => i.kind === 'act' && i.saving >= 1).map((i) => ({ label: i.label, value: i.saving, colour: 'var(--chart-4)' })),
  ];

  const move = (key: 'srs' | 'cpfSelf' | 'vc' | 'cpfFamily' | 'donation', label: string, max: number, help: ReactNode, videoId?: TaxVideoId) => (
    <div className="space-y-1.5 border-t border-stone-200 pt-4 first:border-t-0 first:pt-0">
      <SliderField
        id={`tax-${key}`}
        label={
          <span className="inline-flex flex-wrap items-center gap-2">
            {label}
            {videoId && <WatchButton id={videoId} onOpen={setVideo} />}
          </span>
        }
        prefix="S$"
        min={0}
        max={Math.max(max, 100)}
        step={key === 'vc' ? 10 : 100}
        allowAboveMax={key === 'donation'}
        value={key === 'vc' ? Math.min(s.vc, r.vcRoom) : s[key]}
        onChange={(v) => set(key)(Math.min(Math.max(0, v), key === 'donation' ? Number.POSITIVE_INFINITY : max))}
        help={help}
      />
      <p className="text-right text-[12.5px] font-semibold tabular-nums text-sage-700">{saves(key, item(key)?.cash ?? 0)}</p>
    </div>
  );

  return (
    <>
      <CalculatorShell
        id="tax-savings"
        prefilled={prefilled}
        onReset={reset}
        intro={`How much income tax you could save on your ${TAX_YEAR.incomeYear} income, which moves are worth it, and how to make them.`}
        sourceIds={['iras-rates', 'iras-relief-list', 'iras-srs', 'iras-cpf-topup', 'cpf-topup-relief', 'cpf-topup-limit', 'iras-cpf-self-employed', 'iras-donations']}
        relatedGuides={['pay-less-income-tax', 'tax-filing-prep', 'freelance-variable-income']}
        headline={[
          { label: 'You could save', value: sgd(r.totalSaving) },
          { label: 'Tax after', value: sgd(r.taxPayable) },
        ]}
        snapshot={[
          { label: `Income year`, value: `${TAX_YEAR.incomeYear} (YA ${TAX_YEAR.ya})` },
          { label: 'Tax before', value: sgd(r.taxBefore) },
          { label: 'Tax after', value: sgd(r.taxPayable) },
          { label: 'Saving', value: sgd(r.totalSaving) },
          { label: 'Top rate', value: pctLabel(rateNow) },
        ]}
        caveat={
          <>
            {days > 0 ? (
              <>
                <strong className="text-clay-700">{days === 1 ? '1 day' : `${days} days`} left</strong> to make top-ups and donations count for {TAX_YEAR.incomeYear} income.{' '}
              </>
            ) : (
              <>The {TAX_YEAR.incomeYear} window for top-ups has closed; moves made now count for the next year. </>
            )}
            An estimate from your own answers for tax residents. IRAS computes the actual assessment.
          </>
        }
        assumptions={
          <ul className="list-disc space-y-1 pl-5">
            <li>Tax resident (183 days or more in Singapore). Resident rates from YA 2024 onwards. No personal tax rebate for YA {TAX_YEAR.ya}, as none has been announced.</li>
            <li>Employee CPF is estimated at 20%, 18%, 12.5% or 7.5% of income up to S$102,000, by age band (2026 rates; 65+ simplified). Earned Income Relief is added automatically.</li>
            <li>Self-employed: net trade income is business income minus the expenses you enter. Compulsory MediSave is relieved in full. Voluntary contributions get relief up to the lower of 37% of net trade income or S$37,740, less the compulsory MediSave you paid. Being both employed and self-employed is not modelled.</li>
            <li>NSman Relief: S$1,500 (S$3,000 with NS activities); key command and staff appointment holders S$3,500 (S$5,000). Granted automatically by IRAS.</li>
            <li>Child relief is assumed to be claimed in full by you. For working mothers, children born in 2024 or later are taken as the youngest.</li>
            <li>All personal reliefs together are capped at S$80,000. Donations are deducted at 250% outside that cap.</li>
            <li>Not modelled: non-resident rates, CPF limits that block top-ups (Full Retirement Sum, Basic Healthcare Sum), tax on future SRS withdrawals. The CPF form shows your estimated relief before you pay.</li>
          </ul>
        }
        methodology={
          <ul className="list-disc space-y-1 pl-5">
            <li>Tax before: your income less automatic reliefs (employee CPF or compulsory MediSave, and Earned Income Relief), taxed at IRAS's resident rates.</li>
            <li>Each relief and move is then added in the order shown, and its saving is the drop in tax it causes. The savings add up to the total.</li>
            <li>The Parenthood Tax Rebate comes off the tax that remains; any balance carries forward and is shown, not counted.</li>
          </ul>
        }
        results={
          <ResultsPanel title={`Income earned in ${TAX_YEAR.incomeYear} (YA ${TAX_YEAR.ya})`}>
            <StatGrid>
              <Stat label="You could save" value={sgd(r.totalSaving)} size="lg" tone="positive" className="col-span-2 sm:col-span-3" hint={r.taxBefore > 0 ? `${Math.round((r.totalSaving / r.taxBefore) * 100)}% of your tax bill` : undefined} />
              <Stat label="From reliefs you claim" value={sgd(r.claimSaving)} />
              <Stat label="From moves before 31 Dec" value={sgd(r.actSaving)} />
              <Stat label="Tax before" value={sgd(r.taxBefore)} />
              <Stat label="Tax after" value={sgd(r.taxPayable)} tone="positive" />
            </StatGrid>
            <div className="rounded-md border border-sage-200 bg-sage-50 px-3.5 py-3">
              <div className="text-[24px] font-semibold tabular-nums text-sage-800">{pctLabel(rateNow)}</div>
              <p className="text-[13.5px] leading-5 text-ink-muted">{rateNow === 0 ? 'Your top rate. You pay no tax at this level, so more relief saves nothing.' : `Your top rate after these moves. Every extra S$1,000 of relief saves you ${sgd(rateNow * 1000)}.`}</p>
            </div>
            {breakdown.length > 0 ? <BarList items={breakdown} ariaLabel="Where your saving comes from" /> : <p className="text-[13.5px] text-ink-faint">Tick a relief or move a slider to see where your saving comes from.</p>}
            {todo.length > 0 && (
              <div className="border-t border-stone-200 pt-4">
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-faint">Your to-do before 31 Dec</h3>
                <ol className="space-y-2">
                  {todo.map((t, i) => (
                    <li key={t.text} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2 text-[13.5px] leading-5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-clay-100 text-[11.5px] font-bold text-clay-700">{i + 1}</span>
                      <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <span className="text-ink">{t.text}</span>
                        {t.video && <WatchButton id={t.video} onOpen={setVideo} />}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {r.taxBefore === 0 && r.assessable > 0 && <Note tone="caution">You pay no tax on this income. Reliefs and top-ups will not reduce anything this year.</Note>}
            {r.chargeableBefore > 0 && r.chargeableAfter === 0 && r.cashForMoves > 0 && <Note tone="caution">Your moves take you to zero tax. Anything above that saves nothing; try smaller amounts.</Note>}
            {r.reliefsOverCap > 0 && <Note tone="caution">You have reached the S$80,000 relief cap. {sgd(r.reliefsOverCap)} of reliefs will not count.</Note>}
            {r.rebateLeft > 0 && <Note>{sgd(r.rebateLeft)} of your Parenthood Tax Rebate is left over. It carries forward to future years.</Note>}
            {!local && <Note>As a foreigner you have no CPF relief, but your SRS limit is higher at S$35,700.</Note>}
            <p className="border-t border-stone-200 pt-3 text-[13px] leading-5 text-ink-muted">
              {r.cashForMoves > 0
                ? `Your moves set aside ${sgd(r.cashForMoves)} and cut your tax by ${sgd(r.actSaving)}: about ${Math.round((r.actSaving / r.cashForMoves) * 100)} cents back for every dollar. The rest is still your money, in SRS, CPF or with the charity.`
                : 'No moves selected. Reliefs you claim cost nothing.'}
            </p>
          </ResultsPanel>
        }
      >
        <InputGroup title="1. About you">
          <Segmented label="I earn from" value={s.work} onChange={set('work')} options={[{ value: 'emp', label: 'A job' }, { value: 'self', label: 'My own business' }]} />
          <SliderField
            id="tax-income"
            label={self ? `Your business income in ${TAX_YEAR.incomeYear}, before expenses` : `Your income in ${TAX_YEAR.incomeYear}, before CPF`}
            prefix="S$"
            min={0}
            max={500000}
            step={1000}
            value={s.income}
            onChange={set('income')}
            help={self ? 'Total fees or sales from your business for the year.' : 'Salary, bonus and allowances for the year.'}
          />
          {self && (
            <>
              <NumberField id="tax-expenses" label={`Business expenses in ${TAX_YEAR.incomeYear}`} prefix="S$" step={500} value={s.expenses} onChange={set('expenses')} help="Costs incurred only for the business, such as rent, equipment, software and work travel. Personal spending does not count." />
              <div className="flex items-center justify-between gap-3 rounded-md bg-stone-100 px-3.5 py-3">
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">Net trade income</span>
                  <span className="block text-[12.5px] text-ink-faint">Business income minus expenses. This is what you are taxed on.</span>
                </span>
                <span className="text-[18px] font-semibold tabular-nums text-ink">{sgd(r.assessable)}</span>
              </div>
            </>
          )}
          <Segmented label="I am a" value={s.res} onChange={set('res')} options={[{ value: 'local', label: 'Citizen or PR' }, { value: 'foreign', label: 'Foreigner' }]} />
          <Segmented<AgeBand> label={`Age on 31 Dec ${TAX_YEAR.incomeYear}`} value={s.age} onChange={set('age')} options={[{ value: 'u55', label: 'Under 55' }, { value: '55', label: '55 to 59' }, { value: '60', label: '60 to 64' }, { value: '65', label: '65+' }]} />
          {self && local && <NumberField id="tax-medisave" label={`MediSave you paid in ${TAX_YEAR.incomeYear}`} prefix="S$" step={100} value={s.medisave} onChange={set('medisave')} help="Compulsory MediSave is relieved in full. It also uses up part of your room for voluntary contributions in step 3." />}
        </InputGroup>

        <InputGroup title="2. Reliefs you can claim" description="Free. Tick what applies; you claim these when you file.">
          <div className="space-y-2.5">
            <ReliefToggle id="tax-parents" checked={s.parents} onChange={set('parents')} question="I support a parent or grandparent aged 55+" relief="Parent Relief" amount={s.parents ? sgd(item('parents')?.amount ?? 0) : 'S$5,500 to 9,000 each'}>
              <Segmented label="How many?" value={String(s.parentCount) as '1' | '2'} onChange={(v) => set('parentCount')(Number(v))} options={[{ value: '1', label: '1' }, { value: '2', label: '2' }]} />
              <Check id="tax-parents-live" checked={s.parentsLiveWithMe} onChange={set('parentsLiveWithMe')}>They live with me</Check>
              <p className="text-[12.5px] text-ink-faint">They earned S$8,000 or less in {TAX_YEAR.incomeYear}. Siblings can split this relief.</p>
            </ReliefToggle>
            <ReliefToggle
              id="tax-kids"
              checked={s.kids}
              onChange={set('kids')}
              question="I have children under 16 or in full-time study"
              relief={`Qualifying Child Relief${s.kids && s.workingMother ? " + Working Mother's Child Relief" : ''}${s.kids && s.workingMother && s.grandparentCare ? ' + Grandparent Caregiver Relief' : ''}`}
              amount={s.kids ? sgd(kidRelief) : 'S$4,000 each'}
            >
              <NumberField id="tax-kid-count" label="How many?" min={1} max={10} step={1} value={s.kidCount} onChange={(v) => set('kidCount')(Math.min(10, Math.max(1, Math.round(v))))} compact />
              <Check id="tax-mother" checked={s.workingMother} onChange={set('workingMother')}>I am a working mother</Check>
              {s.workingMother && (
                <>
                  <NumberField id="tax-kids-2024" label="Of these, born in 2024 or later" min={0} max={s.kidCount} step={1} value={Math.min(s.kidsBorn2024On, s.kidCount)} onChange={(v) => set('kidsBorn2024On')(Math.min(s.kidCount, Math.max(0, Math.round(v))))} compact />
                  <Check id="tax-gp" checked={s.grandparentCare} onChange={set('grandparentCare')}>A grandparent looks after a child aged 12 or under</Check>
                </>
              )}
            </ReliefToggle>
            <ReliefToggle id="tax-spouse" checked={s.spouse} onChange={set('spouse')} question={`My spouse earned S$8,000 or less in ${TAX_YEAR.incomeYear}`} relief="Spouse Relief" amount="S$2,000" />
            <ReliefToggle id="tax-ns" checked={s.nsman} onChange={set('nsman')} question="I am an NSman" relief="NSman Relief, granted automatically" amount={s.nsman ? sgd(nsmanRelief(s.nsActive, s.nsKey)) : 'S$1,500 to 5,000'}>
              <Check id="tax-ns-active" checked={s.nsActive} onChange={set('nsActive')}>I had NS activities in the work year, such as in-camp training</Check>
              <Check id="tax-ns-key" checked={s.nsKey} onChange={set('nsKey')}>I hold a key command or staff appointment</Check>
              <p className="text-[12.5px] text-ink-faint">IRAS adds this relief for you; you do not claim it.</p>
            </ReliefToggle>
            <ReliefToggle id="tax-baby" checked={s.baby} onChange={set('baby')} question={`I had a baby in ${TAX_YEAR.incomeYear} (adoption included)`} relief="Parenthood Tax Rebate" amount={`${sgd(parenthoodRebate(s.babyOrder))} off tax`}>
              <Segmented label="Which child?" value={String(s.babyOrder) as '1' | '2' | '3'} onChange={(v) => set('babyOrder')(Number(v) as 1 | 2 | 3)} options={[{ value: '1', label: '1st' }, { value: '2', label: '2nd' }, { value: '3', label: '3rd or later' }]} help="Comes straight off your tax. Any balance carries forward." />
            </ReliefToggle>
          </div>
        </InputGroup>

        <InputGroup title={`3. Moves before 31 Dec ${TAX_YEAR.incomeYear}`} description="These cost money now and most lock it away. See what each is worth, then watch how to do it.">
          {move('srs', 'SRS deposit', r.srsCap, `Up to ${sgd(r.srsCap)}. Locked until retirement age.`, 'srs')}
          {local && move('cpfSelf', 'CPF top-up for yourself', LIMITS.cpfTopUpSelf, 'Up to S$8,000. No relief above the Full Retirement Sum.', 'cpfSelf')}
          {local && self &&
            move(
              'vc',
              'Voluntary CPF contribution (self-employed)',
              r.vcRoom,
              r.vcRoom > 0 ? `Up to ${sgd(r.vcRoom)}: the lower of 37% of net trade income or S$37,740, less compulsory MediSave. No refunds.` : r.assessable > 0 ? 'No room left: your compulsory MediSave already uses up the cap.' : 'No room: you have no net trade income.',
              'vc',
            )}
          {move('cpfFamily', 'CPF top-up for parents or family', LIMITS.cpfTopUpFamily, 'Up to S$8,000 more. Goes into their CPF, not yours.', 'cpfFamily')}
          {move('donation', 'Donation to an IPC', 20000, 'Each S$100 takes S$250 off your income. Give your NRIC to the charity.')}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setState((p) => ({ ...TAX_DEFAULTS, ...p, srs: r.srsCap, cpfSelf: local ? LIMITS.cpfTopUpSelf : 0, cpfFamily: LIMITS.cpfTopUpFamily, vc: r.vcRoom }))}>
              Max out top-ups
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setState((p) => ({ ...TAX_DEFAULTS, ...p, srs: 0, cpfSelf: 0, vc: 0, cpfFamily: 0, donation: 0 }))}>
              Clear moves
            </Button>
          </div>
        </InputGroup>
      </CalculatorShell>
      <TaxVideoDialog id={video} onClose={() => setVideo(null)} />
    </>
  );
}
