import { siteConfig } from '@/config/site.config';
import Link from 'next/link';

export async function generateMetadata() {
  return {
    title: 'About Us - ' + siteConfig.name,
    description: 'Learn about ' + siteConfig.name + ' and our mission to provide honest reviews and buying guides.',
  };
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-brand-bg py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-serif text-5xl font-bold text-brand-dark mb-8">
            About Us
          </h1>

          <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Our Mission
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                At {siteConfig.name}, we believe that making a good purchase shouldn&apos;t require hours of research. Our mission is to provide comprehensive, accurate, and honest product information — through hands-on reviews, side-by-side comparisons, and practical buying guides — so you can make confident decisions and avoid costly mistakes.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                What We Offer
              </h2>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start">
                  <span className="text-brand-primary mr-3">✓</span>
                  <span>In-depth product reviews and comparisons</span>
                </li>
                <li className="flex items-start">
                  <span className="text-brand-primary mr-3">✓</span>
                  <span>Up-to-date buying guides for every budget</span>
                </li>
                <li className="flex items-start">
                  <span className="text-brand-primary mr-3">✓</span>
                  <span>Honest pros and cons — no sponsored fluff</span>
                </li>
                <li className="flex items-start">
                  <span className="text-brand-primary mr-3">✓</span>
                  <span>Practical advice for first-time buyers and enthusiasts alike</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Our Team
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Our team consists of passionate researchers, writers, and product testers. We combine firsthand experience with thorough research and spec analysis to bring you content that is both trustworthy and practical.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Affiliate Disclosure
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                {siteConfig.name} participates in affiliate programs. When you purchase through links on our site, we may earn a commission at no extra cost to you. This never influences our ratings or recommendations — see our <Link href="/privacy" className="text-brand-primary hover:underline">Privacy Policy</Link> for details.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Contact Us
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                We&apos;d love to hear from you! Whether you have questions, suggestions, or feedback, feel free to <Link href="/contact" className="text-brand-primary hover:underline">get in touch</Link>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
