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
    destinations: ["design-tool","comparison","review"],
    guides: ["guide","branding","typography","portfolio"],
  },

  autoDetection: {
    itineraryKeywords: ['itinerary', 'day trip', 'plan', 'checklist'],
    priceKeywords: ['price', 'deal', 'comparison', 'tracker'],
    guideKeywords: ['guide', 'how to', 'tips', 'tutorial'],
  },

  copy: {
    heroSubtitle: 'Trusted Reviews & Honest Verdicts',
    heroFallbackDescription: 'Independent reviews and comparisons from Creative Man Bros.',
    heroCtaText: 'Read The Review',

    featuredEyebrow: "What's Hot",
    featuredTitle: 'Featured Reviews',

    destinationsEyebrow: 'Head-to-Head',
    destinationsTitle: 'Comparisons & Verdicts',
    destinationsSubtitle: 'Tool Comparisons tested side by side, priced honestly',

    guidesEyebrow: 'Decide',
    guidesTitle: 'Buying Guides',

    latestEyebrow: 'Fresh',
    latestTitle: 'Latest Reviews & Comparisons',

    emptyStateTitle: 'Reviews In Progress',
    emptyStateDescription: 'Our review bench is working on the next batch of comparisons.',

    newsletterTitle: 'Don\'t Buy The Wrong One',
    newsletterDescription: 'Weekly verdicts, price checks and new comparisons',
  },
};
