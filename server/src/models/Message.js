import mongoose from 'mongoose';

// Messages sent through the Contact page form. Read them in Admin → Messages.
export const TOPICS = ['General question', 'Code not working', 'Vendor update / listing', 'Price or data correction', 'Partnership', 'Privacy request', 'Other'];

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 120 },
    email: {
      type: String, required: [true, 'Email is required'], trim: true, lowercase: true, maxlength: 200,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address'],
    },
    topic: { type: String, enum: TOPICS, default: 'General question' },
    vendor: { type: String, trim: true, maxlength: 120, default: '' },
    message: { type: String, required: [true, 'Message is required'], trim: true, minlength: [10, 'Message is too short'], maxlength: 5000 },
    pageUrl: { type: String, trim: true, maxlength: 300, default: '' },
    // Structured answers from the "List your store" form (store, codes, shipping, payments, COAs…)
    details: { type: mongoose.Schema.Types.Mixed, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);
