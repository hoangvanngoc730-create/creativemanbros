import { siteConfig } from '@/config/site.config';
import { ContactForm } from '@/components/ContactForm';

export async function generateMetadata() {
  return {
    title: 'Contact Us - ' + siteConfig.name,
    description: 'Get in touch with the ' + siteConfig.name + ' team. We\'d love to hear from you!',
  };
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-brand-bg py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-serif text-5xl font-bold text-brand-dark mb-8">
            Contact Us
          </h1>

          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="mb-8">
              <h2 className="font-serif text-2xl font-bold text-brand-dark mb-4">
                Get in Touch
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Have a question, suggestion, or just want to say hello? We'd love to hear from you! Fill out the form below and we'll get back to you as soon as possible.
              </p>
            </div>

            {/* 联系表单：POST /api/contact（Pages Function → Resend） */}
            <ContactForm />

            <div className="mt-8 pt-8 border-t">
              <h3 className="font-semibold text-brand-dark mb-4">Other Ways to Reach Us</h3>
              <div className="space-y-3 text-muted-foreground">
                <p>Follow us on social media for daily updates and tips</p>
                <p>Email us directly at: <a href={`mailto:${siteConfig.contactEmail}`} className="text-brand-primary hover:underline">{siteConfig.contactEmail}</a></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
