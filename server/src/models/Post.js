import mongoose from 'mongoose';
import { seoSchema, withSlug } from './shared.js';

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    excerpt: { type: String, default: '' },
    content: { type: String, default: '' }, // markdown
    coverImage: { type: String, default: '' },
    author: { type: String, default: '' },
    readingMinutes: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    publishedAt: { type: Date, default: () => new Date() },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

withSlug(postSchema, 'title');

postSchema.pre('save', function () {
  const words = (this.content || '').split(/\s+/).filter(Boolean).length;
  this.readingMinutes = Math.max(1, Math.round(words / 220));
});

export default mongoose.model('Post', postSchema);
