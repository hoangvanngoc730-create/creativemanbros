import { siteConfig } from '@/config/site.config';

export async function generateMetadata() {
  return {
    title: 'Affiliate Disclosure - ' + siteConfig.name,
    description: 'How ' + siteConfig.name + ' earns commission from affiliate links, and how it does (and does not) affect our reviews.',
  };
}

export default function AffiliateDisclosurePage() {
  return (
    <div className="min-h-screen bg-brand-bg py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-serif text-5xl font-bold text-brand-dark mb-8">
            Affiliate Disclosure
          </h1>

          <div className="bg-white rounded-lg shadow-sm p-8 space-y-8 text-muted-foreground">
            <section>
              <p className="text-sm">
                Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                What This Means for You
              </h2>
              <p className="leading-relaxed">
                {siteConfig.name} is a participant in affiliate programmes. This means that if you click
                on certain links on this website and then make a purchase, we may receive a commission
                from the retailer. This commission comes at no additional cost to you — the price you
                pay is the same whether you use our link or go to the retailer directly.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                How We Make Money
              </h2>
              <p className="leading-relaxed">
                Some of the links on {siteConfig.name} are affiliate links. If you click one of these
                links and buy something, we may earn a small commission. Other links are editorial —
                included purely because they are useful. We label placements consistently so you
                always know what you are clicking.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                How Commission Affects Our Reviews — It Doesn&apos;t
              </h2>
              <p className="leading-relaxed mb-4">
                Our ratings and verdicts are based on how well a product serves you, the reader —
                not on how much a retailer pays. We regularly recommend cheaper options over
                premium ones, and we flag products we believe are poor value even when a
                retailer offers a higher commission.
              </p>
              <ul className="list-disc list-inside space-y-2">
                <li>Rankings are ordered by value to the reader, never by commission rate</li>
                <li>Every product in our comparisons is assessed on the same criteria</li>
                <li>When a product has a genuine weakness, we say so in the review</li>
                <li>Prices and availability are indicative and can change at any time</li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Advertising and Sponsored Content
              </h2>
              <p className="leading-relaxed">
                Any sponsored content on this website is clearly labelled as such. We do not
                accept payment to change a review score, a ranking position, or a verdict.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Your Trust Matters More Than a Commission
              </h2>
              <p className="leading-relaxed">
                This site only works if our recommendations are genuinely useful. If you ever
                feel a review has been influenced by a commercial relationship rather than the
                product&apos;s merits, we want to hear about it.
              </p>
              <p className="mt-4">
                Questions? Contact us at:{' '}
                <a href={`mailto:${siteConfig.contactEmail}`} className="text-brand-primary hover:underline">
                  {siteConfig.contactEmail}
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
