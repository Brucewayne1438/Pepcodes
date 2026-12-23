import mongoose from 'mongoose';
import { faqSchema } from './shared.js';

const stepSchema = new mongoose.Schema(
  { title: { type: String, default: '' }, body: { type: String, default: '' } },
  { _id: false }
);

const linkSchema = new mongoose.Schema(
  { label: { type: String, default: '' }, href: { type: String, default: '' } },
  { _id: false }
);

// Single document holding every editable piece of site-wide content.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    seeded: { type: Boolean, default: false },

    general: {
      siteName: { type: String, default: 'Peptide Codes' },
      tagline: { type: String, default: 'Verified peptide coupon & discount codes.' },
      logo: { type: String, default: '' },
      favicon: { type: String, default: '' },
      contactEmail: { type: String, default: '' },
      extensionUrl: { type: String, default: '' }, // browser extension store link; home banner shows only when set
      announcement: { type: String, default: '' },
      navLinks: { type: [linkSchema], default: [] },
    },

    home: {
      eyebrow: { type: String, default: '' },
      heroTitle: { type: String, default: '' },
      heroSubtitle: { type: String, default: '' },
      topDealsTitle: { type: String, default: '' },
      topDealsSubtitle: { type: String, default: '' },
      tableTitle: { type: String, default: '' },
      explainerTitle: { type: String, default: '' },
      explainer: { type: String, default: '' }, // markdown
      howToTitle: { type: String, default: '' },
      howToSteps: { type: [stepSchema], default: [] },
      methodTitle: { type: String, default: '' },
      methodSteps: { type: [stepSchema], default: [] },
      checklistTitle: { type: String, default: '' },
      checklist: { type: [stepSchema], default: [] },
      faqTitle: { type: String, default: '' },
      faqs: { type: [faqSchema], default: [] },
    },

    couponsPage: {
      title: { type: String, default: '' },
      intro: { type: String, default: '' },
      body: { type: String, default: '' }, // markdown below the table
      faqs: { type: [faqSchema], default: [] },
    },

    brandDefaults: {
      howToUse: { type: [String], default: [] },
      beforeYouOrder: { type: [String], default: [] },
    },

    footer: {
      about: { type: String, default: '' },
      disclosure: { type: String, default: '' },
      copyright: { type: String, default: '' },
      social: { type: [linkSchema], default: [] },
    },

    seo: {
      titleSuffix: { type: String, default: '' },
      homeTitle: { type: String, default: '' },
      homeDescription: { type: String, default: '' },
      couponsTitle: { type: String, default: '' },
      couponsDescription: { type: String, default: '' },
      brandsTitle: { type: String, default: '' },
      brandsDescription: { type: String, default: '' },
      guidesTitle: { type: String, default: '' },
      guidesDescription: { type: String, default: '' },
      brandTitleTemplate: { type: String, default: '' },
      brandDescriptionTemplate: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      twitterHandle: { type: String, default: '' },
      googleVerification: { type: String, default: '' },
      bingVerification: { type: String, default: '' },
      gaId: { type: String, default: '' },
      robotsExtra: { type: String, default: '' },
      headScripts: { type: String, default: '' },
    },
  },
  { timestamps: true, minimize: false }
);

settingsSchema.statics.getSite = async function () {
  let doc = await this.findOne({ key: 'site' });
  if (!doc) doc = await this.create({ key: 'site' });
  return doc;
};

export default mongoose.model('Settings', settingsSchema);
