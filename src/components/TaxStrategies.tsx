import { Fragment } from 'react';
import { TAX_STRATEGIES } from '@/data/taxSavings';
import { WatchButton } from '@/components/TaxVideos';

/** Every relief and move, grouped by what you have to do; same pattern as the parent support table. */
export function TaxStrategies() {
  return (
    <div className="space-y-3">
      {/* Desktop: one grouped table */}
      <div className="hidden overflow-hidden rounded-lg border border-stone-200 bg-stone-50 md:block">
        <table className="w-full border-collapse text-left text-[13.5px]">
          <caption className="sr-only">Every income tax relief and year-end move: what it is worth, who qualifies, and how and when</caption>
          <thead>
            <tr className="border-b border-stone-200 text-[12px] uppercase tracking-wider text-ink-faint">
              <th scope="col" className="px-4 py-2.5 font-medium">Relief or move</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Worth</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Who qualifies</th>
              <th scope="col" className="px-4 py-2.5 font-medium">How and when</th>
            </tr>
          </thead>
          <tbody>
            {TAX_STRATEGIES.map((g) => (
              <Fragment key={g.title}>
                <tr className="bg-stone-100">
                  <th scope="colgroup" colSpan={4} className="px-4 py-1.5 text-[12.5px] font-semibold text-sage-800">
                    {g.title} <span className="ml-1 font-normal text-ink-faint">{g.note}</span>
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.name} className="border-t border-stone-200 align-top">
                    <th scope="row" className={`px-4 py-2.5 font-medium text-ink ${g.lapsed ? 'line-through decoration-clay-500 decoration-2' : ''}`}>
                      {r.name}
                    </th>
                    <td className="px-3 py-2.5 text-ink-muted">{r.worth}</td>
                    <td className="px-3 py-2.5 text-ink-muted">{r.who}</td>
                    <td className="px-4 py-2.5 text-ink-muted">
                      {r.how}
                      {r.video && (
                        <div className="mt-1.5">
                          <WatchButton id={r.video} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: the same rows as stacked cards */}
      <div className="space-y-5 md:hidden">
        {TAX_STRATEGIES.map((g) => (
          <div key={g.title}>
            <h3 className="mb-2 text-[14px] font-semibold text-sage-800">
              {g.title} <span className="font-normal text-ink-faint">{g.note}</span>
            </h3>
            <ul className="space-y-2">
              {g.rows.map((r) => (
                <li key={r.name} className="space-y-1 rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-3 text-[13.5px] leading-5 text-ink-muted">
                  <p className={`text-[14.5px] font-semibold text-ink ${g.lapsed ? 'line-through decoration-clay-500' : ''}`}>{r.name}</p>
                  <p>
                    <span className="mr-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">Worth</span>
                    {r.worth}
                  </p>
                  <p>
                    <span className="mr-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">Who</span>
                    {r.who}
                  </p>
                  {r.how && (
                    <p>
                      <span className="mr-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">How</span>
                      {r.how}
                    </p>
                  )}
                  {r.video && <WatchButton id={r.video} className="mt-1" />}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="text-[12.5px] text-ink-faint">All personal reliefs together are capped at S$80,000 a year. Donations and the Parenthood Tax Rebate sit outside the cap. Checked against IRAS and CPF Board on 18 Dec 2026.</p>
    </div>
  );
}
