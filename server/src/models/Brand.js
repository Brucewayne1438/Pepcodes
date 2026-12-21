import mongoose from 'mongoose';
import { seoSchema, faqSchema, withSlug } from './shared.js';

const brandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    logo: { type: String, default: '' },
    website: { type: String, default: '' },
    affiliateUrl: { type: String, default: '' },
    tagline: { type: String, default: '' },
    about: { type: String, default: '' }, // markdown
    offerNote: { type: String, default: '' }, // "The offer" prose, markdown

    // Facts shown in "About the brand" / comparison tiles
    location: { type: String, default: '' },
    country: { type: String, default: 'United States' }, // where the vendor is based (flag in listings)
    shipsFrom: { type: String, default: '' },
    shipsTo: { type: [String], default: [] }, // countries they deliver to, e.g. ["United States", "Canada"]
    productCount: { type: Number, default: 0 },
    // Your own quality grade, shown in the ranked list. Leave empty for "Not graded".
    grade: { type: String, enum: ['', 'S', 'A', 'B', 'C', 'D', 'E'], default: '' },
    // Trending: higher = shown first in the default "Trending" sort. Set from a public popularity
    // signal (e.g. reviews in the last 12 months); live Visit clicks on this site break ties.
    trendScore: { type: Number, default: 0 },
    trendNote: { type: String, default: '' },
    // Vendor review page (/vendors/:slug), separate from the coupon page
    review: { type: String, default: '' }, // markdown; falls back to `about`
    pros: { type: [String], default: [] },
    cons: { type: [String], default: [] },
    reviewFaqs: { type: [faqSchema], default: [] },
    reviewSeo: { type: seoSchema, default: () => ({}) },
    score: { type: Number, default: 0, min: 0, max: 10 },
    deliveryTime: { type: String, default: '' },
    coaCount: { type: Number, default: 0 },
    testingLab: { type: String, default: '' },
    paymentMethods: { type: [String], default: [] },
    links: {
      coa: { type: String, default: '' },
      shipping: { type: String, default: '' },
      returns: { type: String, default: '' },
    },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },

    howToUse: { type: [String], default: [] },
    beforeYouOrder: { type: [String], default: [] },
    faqs: { type: [faqSchema], default: [] },

    featured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    clicks: { type: Number, default: 0 },

    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

withSlug(brandSchema, 'name');

export default mongoose.model('Brand', brandSchema);
