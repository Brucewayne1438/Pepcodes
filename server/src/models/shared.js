import mongoose from 'mongoose';
import slugify from 'slugify';

export const seoSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    keywords: { type: String, default: '' },
    ogImage: { type: String, default: '' },
    canonical: { type: String, default: '' },
    noindex: { type: Boolean, default: false },
  },
  { _id: false }
);

export const faqSchema = new mongoose.Schema(
  { q: { type: String, required: true }, a: { type: String, default: '' } },
  { _id: false }
);

export function toSlug(str) {
  return slugify(String(str || ''), { lower: true, strict: true, trim: true });
}

/** Adds an auto-filled, unique `slug` derived from `fromField`. */
export function withSlug(schema, fromField = 'name') {
  schema.pre('validate', function () {
    if (!this.slug && this[fromField]) this.slug = toSlug(this[fromField]);
    else if (this.isModified('slug')) this.slug = toSlug(this.slug);
  });
}
