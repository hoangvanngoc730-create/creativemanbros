import { siteConfig } from '@/config/site.config';

export async function generateMetadata() {
  return {
    title: 'How We Test & Review - ' + siteConfig.name,
    description: 'Our review process at ' + siteConfig.name + ': what we test, how we score, and how we stay independent.',
  };
}

const TESTING_PILLARS = [
  {
    title: 'Hands-On First',
    body: 'Every product we recommend has been used the way you would use it — not assessed from a spec sheet. We buy or borrow retail units, use them for real tasks over several weeks, and note what actually breaks, frustrates, or quietly impresses.',
  },
  {
    title: 'Value Over Specs',
    body: 'Bigger numbers rarely mean better experience. We weigh price per use, running costs, and how long a product stays useful — a cheaper pick that lasts five years beats a premium one that frustrates you in month two.',
  },
  {
    title: 'Side-by-Side Comparison',
    body: 'Nothing gets a verdict in isolation. Contenders are compared on the same criteria, in the same price band, with the same real-world tasks — so our "best" actually means best for the money, not just best on paper.',
  },
  {
    title: 'Honest Downsides',
    body: 'Every review names the weakest points, even for our top picks. If a product has a flaw you would discover in week one, you will read about it before you buy — not after.',
  },
];

const SCORE_CARD = [
  { band: '4.5 - 5.0', meaning: 'Outstanding — buy with confidence. Best-in-class for its price and purpose.' },
  { band: '4.0 - 4.4', meaning: 'Very good — small compromises, still easy to recommend.' },
  { band: '3.5 - 3.9', meaning: 'Good with caveats — right choice for specific needs or budgets only.' },
  { band: 'Below 3.5', meaning: 'We would skip it — better options exist at the same price.' },
];

export default function HowWeTestPage() {
  return (
    <div className="min-h-screen bg-brand-bg py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <p className="flex items-center gap-3 text-[11px] font-bold tracking-[0.25em] uppercase text-brand-primary mb-3">
            <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
            Our Review Process
          </p>
          <h1 className="font-serif text-5xl font-bold text-brand-dark mb-6 tracking-tight">
            How We Test &amp; Review
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed mb-12 max-w-2xl">
            {siteConfig.name} exists to answer one question: is this worth your money?
            Here is exactly how we work towards that answer — and the lines we
            do not cross while doing it.
          </p>

          {/* 四大测评支柱 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
            {TESTING_PILLARS.map((pillar, i) => (
              <div key={pillar.title} className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-primary text-white text-sm font-bold">
                    {i + 1}
                  </span>
                  <h2 className="font-serif text-xl font-bold text-brand-dark tracking-tight">
                    {pillar.title}
                  </h2>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{pillar.body}</p>
              </div>
            ))}
          </div>

          {/* 评分标准 */}
          <div className="bg-white rounded-xl p-8 border border-slate-200/80 shadow-sm mb-16">
            <h2 className="font-serif text-2xl font-bold text-brand-dark mb-6">
              What Our Scores Mean
            </h2>
            <div className="space-y-4">
              {SCORE_CARD.map((row) => (
                <div key={row.band} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <span className="sm:w-28 shrink-0 font-bold text-brand-primary tabular-nums">
                    {row.band}
                  </span>
                  <span className="text-sm text-slate-600 leading-relaxed">{row.meaning}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs text-slate-500 leading-relaxed">
              Scores reflect the product as a whole for its category and price band — not
              a weighted average of sub-scores. A 4.2 budget pick is a better buy than a
              4.6 flagship if the flagship doubles the price for 10% more usefulness.
            </p>
          </div>

          {/* 独立性 */}
          <div className="bg-brand-dark text-white rounded-xl p-8 md:p-10">
            <h2 className="font-serif text-2xl font-bold mb-4">
              How We Stay Independent
            </h2>
            <p className="text-white/70 leading-relaxed mb-4">
              {siteConfig.name} earns commission from some outbound links — this never
              costs you more, and it never moves a score, a ranking position, or a
              verdict. We regularly recommend cheaper options over higher-commission
              ones, and we pass on products we cannot honestly rate.
            </p>
            <p className="text-sm text-white/60 leading-relaxed">
              Questions about our process? <a href={`mailto:${siteConfig.contactEmail}`} className="text-brand-accent hover:underline font-semibold">Email the editorial team</a> — we answer every serious one.
              See also our <a href="/affiliate-disclosure" className="text-brand-accent hover:underline font-semibold">affiliate disclosure</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
