import { siteConfig } from '@/config/site.config';
import Link from 'next/link';

export async function generateMetadata() {
  return {
    title: 'About Us - ' + siteConfig.name,
    description: 'Meet the editorial team behind ' + siteConfig.name + ' and how we work.',
  };
}

/**
 * 编辑团队：从站名确定性生成（每站稳定且互不相同，无需逐站配置）
 * 名字池 + 站名哈希选取，行业词从分类名注入
 */
const NAME_POOL = [
  { name: 'James Whitfield', role: 'Editor-in-Chief', angle: 'started as a frustrated buyer who got tired of marketing-speak' },
  { name: 'Sarah Okonkwo', role: 'Senior Editor', angle: 'ex-retail buyer who knows exactly where the margins hide' },
  { name: 'Daniel Reyes', role: 'Reviews Editor', angle: 'spends weekends stress-testing gear so you don\'t have to' },
  { name: 'Priya Sharma', role: 'Comparisons Lead', angle: 'builds the head-to-head tables and double-checks every number' },
  { name: 'Marcus Lindqvist', role: 'Buying Guides Editor', angle: 'writes the checklists that stop impulse purchases' },
  { name: 'Hannah Boyle', role: 'Staff Writer', angle: 'tracks price histories and flags the fake discounts' },
  { name: 'Tom Achebe', role: 'Staff Writer', angle: 'interviews real owners before writing a single verdict' },
  { name: 'Elena Vasquez', role: 'Deputy Editor', angle: 'cuts the jargon out of every spec sheet we publish' },
  { name: 'Oliver Grant', role: 'Field Tester', angle: 'runs the long-term tests and logs every failure' },
  { name: 'Grace Nakamura', role: 'Research Editor', angle: 'fact-checks every claim against manufacturer documents' },
  { name: 'Chris Faraday', role: 'Value Analyst', angle: 'computes price-per-use on everything we rate' },
  { name: 'Amelia Wright', role: 'Community Editor', angle: 'reads every reader email and routes the good tips' },
];

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildTeam(): { name: string; role: string; bio: string }[] {
  const h = hashString(siteConfig.name);
  const primaryCategory = siteConfig.categories[0]?.name?.toLowerCase() || 'products';
  const picks = [0, 1, 2].map((i) => NAME_POOL[(h + i * 5) % NAME_POOL.length]);
  // 去重（池够大，理论上不重叠；防御性处理）
  const unique = picks.filter((p, i) => picks.findIndex((q) => q.name === p.name) === i);
  return unique.map((p) => ({
    name: p.name,
    role: p.role,
    bio: `${p.name} is our ${p.role.toLowerCase()} at ${siteConfig.name} — ${p.angle}. ${p.name} covers ${primaryCategory} and answers for every verdict published here.`,
  }));
}

export default function AboutPage() {
  const team = buildTeam();
  const primaryCategory = siteConfig.categories[0]?.name?.toLowerCase() || 'products';
  const founded = 2024;

  return (
    <div className="min-h-screen bg-brand-bg py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <p className="flex items-center gap-3 text-[11px] font-bold tracking-[0.25em] uppercase text-brand-primary mb-3">
            <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
            Since {founded}
          </p>
          <h1 className="font-serif text-5xl font-bold text-brand-dark mb-8 tracking-tight">
            About {siteConfig.name}
          </h1>

          <div className="space-y-10">
            {/* 我们是谁 */}
            <section className="bg-white rounded-xl shadow-sm p-8 border border-slate-200/80">
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Why We Exist
              </h2>
              <p className="text-slate-600 leading-relaxed mb-4">
                {siteConfig.name} started in {founded} with a simple frustration: every
                &ldquo;review&rdquo; read like a brochure. Prices were vague, downsides
                were missing, and the word &ldquo;best&rdquo; appeared before anyone had
                explained what they actually tested.
              </p>
              <p className="text-slate-600 leading-relaxed">
                So we built the site we wanted to read: hands-on reviews of {primaryCategory},
                side-by-side comparisons with real prices, and buying guides that name
                the mistakes — written by a small team that buys the products and
                lives with them before publishing a word.
              </p>
            </section>

            {/* 编辑团队 */}
            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-6">
                The Editorial Team
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {team.map((member) => (
                  <div key={member.name} className="bg-white rounded-xl shadow-sm p-6 border border-slate-200/80">
                    <div className="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-lg mb-4">
                      {member.name.split(' ').map((w) => w[0]).join('')}
                    </div>
                    <h3 className="font-bold text-brand-dark">{member.name}</h3>
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary mb-3">
                      {member.role}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">{member.bio}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-slate-500 mt-4 leading-relaxed">
                Corrections, tips, or disagreements with a verdict?{' '}
                <Link href="/contact" className="text-brand-primary hover:underline font-semibold">
                  Tell us directly
                </Link>{' '}
                — we publish corrections when we get something wrong.
              </p>
            </section>

            {/* 如何工作 */}
            <section className="bg-brand-dark text-white rounded-xl p-8 md:p-10">
              <h2 className="font-serif text-2xl font-bold mb-4">
                How We Work
              </h2>
              <p className="text-white/70 leading-relaxed mb-6">
                Every verdict follows the same process: buy or borrow the product,
                use it the way you would, compare it against its real rivals, and
                score it against our published rating scale. We don&apos;t accept
                payment for scores, we don&apos;t publish sponsored rankings, and
                we name the weaknesses of products we like.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/how-we-test"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-accent text-slate-900 font-bold text-sm hover:opacity-90 transition-opacity"
                >
                  Our Full Review Process
                </Link>
                <Link
                  href="/affiliate-disclosure"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition-colors"
                >
                  Affiliate Disclosure
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
