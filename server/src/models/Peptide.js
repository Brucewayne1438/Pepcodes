import mongoose from 'mongoose';
import { seoSchema, faqSchema, withSlug } from './shared.js';

// One vendor selling one size of this peptide at one price.
const listingSchema = new mongoose.Schema({
  brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
  size: { type: String, default: '' }, // shown as-is, e.g. "5mg" or "10mg x 10 vials"
  mg: { type: Number, default: 0 }, // total mg in the item, used for price per mg
  price: { type: Number, default: 0 }, // USD, before any coupon
  url: { type: String, default: '' }, // product page; falls back to the vendor's affiliate link
  inStock: { type: Boolean, default: true },
});

const peptideSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    aka: { type: String, default: '' }, // other names, shown under the title and used by search
    image: { type: String, default: '' }, // optional; a drawn vial is used when empty
    tagline: { type: String, default: '' },
    about: { type: String, default: '' }, // markdown
    benefits: { type: [String], default: [] }, // research-area tags
    intake: { type: [String], default: [] }, // Injection, Oral, Nasal, Topical
    forms: { type: [String], default: [] }, // Vial, Capsule, Spray, Cream
    coaCount: { type: Number, default: 0 },
    listings: { type: [listingSchema], default: [] },
    faqs: { type: [faqSchema], default: [] },
    featured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

withSlug(peptideSchema, 'name');

export default mongoose.model('Peptide', peptideSchema);
