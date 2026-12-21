import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    title: { type: String, required: true, trim: true },
    code: { type: String, default: '', trim: true }, // empty = deal, no code needed
    discountType: { type: String, enum: ['percent', 'amount', 'text'], default: 'percent' },
    discountValue: { type: Number, default: 0 },
    discountText: { type: String, default: '' }, // e.g. "Free shipping", used when type = text
    appliesTo: { type: String, enum: ['sitewide', 'eligible', 'first-order', 'other'], default: 'sitewide' },
    description: { type: String, default: '' },
    terms: { type: String, default: '' },
    minOrder: { type: String, default: '' },
    combinable: { type: String, default: '' },
    openTo: { type: String, default: '' },
    url: { type: String, default: '' }, // optional override landing page
    expiresAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: () => new Date() },
    isPrimary: { type: Boolean, default: false }, // the headline code on the brand page
    exclusive: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    uses: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

couponSchema.virtual('kind').get(function () {
  return this.code ? 'code' : 'deal';
});

couponSchema.virtual('label').get(function () {
  if (this.discountType === 'percent' && this.discountValue) return `${this.discountValue}%`;
  if (this.discountType === 'amount' && this.discountValue) return `$${this.discountValue}`;
  return this.discountText || 'Deal';
});

couponSchema.virtual('expired').get(function () {
  return !!(this.expiresAt && this.expiresAt < new Date());
});

export default mongoose.model('Coupon', couponSchema);
