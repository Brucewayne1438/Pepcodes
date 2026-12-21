import mongoose from 'mongoose';
import { seoSchema, withSlug } from './shared.js';

// Static pages: About, Disclaimer, Privacy, Contact, Terms...
const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    content: { type: String, default: '' }, // markdown
    showInFooter: { type: Boolean, default: true },
    published: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

withSlug(pageSchema, 'title');

export default mongoose.model('Page', pageSchema);
