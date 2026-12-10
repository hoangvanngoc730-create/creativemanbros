/**
 * Homepage configuration (generated per site)
 */
export const homepageConfig = {
  modules: {
    hero: true,
    featured: true,
    destinations: true,
    timeline: true,
    guides: true,
    latest: true,
    newsletter: true,
  },

  limits: {
    hero: 3,
    featured: 3,
    destinations: 6,
    guides: 4,
    itineraries: 6,
    latest: 9,
    timelineItems: 7,
  },

  categoryMapping: {
    destinations: ["design-tool","review"],
    guides: ["branding","guide"],
  },

  autoDetection: {
    itineraryKeywords: ['itinerary', 'day trip', 'plan', 'checklist'],
    priceKeywords: ['price', 'deal', 'comparison', 'tracker'],
    guideKeywords: ['guide', 'how to', 'tips', 'tutorial'],
  },

  copy: {
    heroSubtitle: 'Design Tools & Branding Guides',
    heroFallbackDescription: 'Creative software compared and branding advice from working designers.',
    heroCtaText: 'Read More',

    featuredEyebrow: 'Studio Notes',
    featuredTitle: 'Fresh From The Studio',

    destinationsEyebrow: 'Tools',
    destinationsTitle: 'Design Tool Reviews',
    destinationsSubtitle: 'Creative software and apps, compared',

    guidesEyebrow: 'Craft',
    guidesTitle: 'Branding Guides',

    latestEyebrow: 'New',
    latestTitle: 'Latest Design Articles',

    emptyStateTitle: 'Sketching New Guides',
    emptyStateDescription: 'The studio is working on fresh tool reviews and branding guides.',

    newsletterTitle: 'Stay Creative',
    newsletterDescription: 'Tool reviews and branding tips for makers and designers',
  },
};
