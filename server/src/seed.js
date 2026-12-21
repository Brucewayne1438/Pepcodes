import './env.js';
import { fileURLToPath } from 'node:url';
import Admin from './models/Admin.js';
import Brand from './models/Brand.js';
import Coupon from './models/Coupon.js';
import Post from './models/Post.js';
import Page from './models/Page.js';
import Settings from './models/Settings.js';

/* ------------------------------------------------------------------
   Starter content. Brands below are FICTIONAL demo vendors with DEMO
   codes so the layout has something to show. Replace them with real
   vendors from the admin dashboard before going live.
------------------------------------------------------------------- */

const defaultSettings = {
  general: {
    siteName: 'Peptide Codes',
    tagline: 'Verified peptide coupon & discount codes.',
    contactEmail: 'hello@example.com',
    announcement: '',
    navLinks: [
      { label: 'Top deals', href: '/#deals' },
      { label: 'Vendors', href: '/vendors' },
      { label: 'All coupons', href: '/peptide-coupons' },
      { label: 'Guides', href: '/guides' },
    ],
  },
  home: {
    eyebrow: '',
    heroTitle: 'Peptide coupon codes, *checked by hand.*',
    heroSubtitle:
      'Every code on this page is tested against the vendor’s checkout and re-checked regularly. No expired filler, no fake “90% off” bait.',
    topDealsTitle: 'Best codes *right now*',
    topDealsSubtitle: 'The strongest sitewide and product discounts we have verified.',
    tableTitle: 'Every active code',
    explainerTitle: 'What a peptide coupon code actually gets you',
    explainer:
      'A coupon code is a short string you enter at checkout to cut the price of your order. Most vendors issue one or two at a time — a sitewide percentage, a first-order discount, or a code tied to specific products.\n\nThe headline number is only half the story. A 30% code on a vendor charging double per milligram is still the more expensive order, so we list what each code covers and link to the vendor’s own COA and policy pages wherever they publish them.',
    howToTitle: 'How to use a code',
    howToSteps: [
      { title: 'Find your vendor', body: 'Search above or browse the table. Each row shows the current code and what it applies to.' },
      { title: 'Copy, then shop', body: 'Copy the code and open the vendor’s site. Add the products you want to your cart.' },
      { title: 'Apply at checkout', body: 'Paste the code into the discount field and confirm the total dropped before you pay.' },
    ],
    methodTitle: 'How we list codes',
    methodSteps: [
      { title: 'Collect', body: 'Codes come from vendor newsletters, partner programs and reader submissions.' },
      { title: 'Test', body: 'We place a cart on the vendor’s site and apply the code before it is published.' },
      { title: 'Date', body: 'Every code carries the date it last worked. Stale codes are re-tested or removed.' },
      { title: 'Compare', body: 'We note what the code covers so you can compare the final price, not just the percentage.' },
    ],
    checklistTitle: 'Before you order',
    checklist: [
      { title: 'Certificate of analysis', body: 'Look for a batch-specific COA, not a generic sample.' },
      { title: 'Third-party testing', body: 'Independent HPLC and mass-spec results carry more weight than in-house ones.' },
      { title: 'Price per mg', body: 'Compare the discounted price per milligram across vendors.' },
      { title: 'Storage & shipping', body: 'Check how the product ships and whether cold packs are included.' },
      { title: 'Policies', body: 'Read the returns and reshipping policy before you need it.' },
      { title: 'Stacking rules', body: 'Most vendors allow one code per order. Sale items are often excluded.' },
    ],
    faqTitle: 'Questions, answered',
    faqs: [
      { q: 'Are these codes free to use?', a: 'Yes. Copying a code costs nothing. Some links are affiliate links, which may earn us a commission at no extra cost to you.' },
      { q: 'Why didn’t my code work?', a: 'The most common reasons are a sale item in the cart, a minimum order not met, or the code being limited to first orders. Check the terms listed under the code.' },
      { q: 'Is the biggest discount always the cheapest order?', a: 'No. Base prices vary widely between vendors. Compare the price per milligram after the discount.' },
      { q: 'Can I combine two codes?', a: 'Almost never. Vendors usually accept one discount code per order.' },
      { q: 'How often are codes checked?', a: 'Featured codes are re-tested regularly. Codes that stop working are updated or removed.' },
    ],
  },
  couponsPage: {
    title: 'All peptide promo codes',
    intro: 'Every active code we track, in one table. Filter by discount, sort by vendor or freshness.',
    body:
      '## How each code is tracked\n\nEach listing records the code itself, the discount it gives, what it applies to, and the date it last worked at checkout. If a vendor runs an automatic discount with no code, it is listed as a deal.\n\n## Why a code might not work\n\n- The cart contains sale items the code excludes\n- The order is below the minimum spend\n- The code is limited to first orders or new accounts\n- Another discount is already applied\n- The code has been retired since we last checked',
    faqs: [],
  },
  brandDefaults: {
    howToUse: [
      'Add the products you want to your cart on the vendor’s site.',
      'Copy the code above.',
      'Paste it into the discount or promo field at checkout and press Apply.',
      'Confirm the discount shows in the total before you pay.',
    ],
    beforeYouOrder: [
      'Check whether the code covers every item in your cart.',
      'Vendors usually allow one code per order.',
      'Compare the discounted price per mg with other vendors.',
      'Match the lot number on your order with the published COA.',
      'Read the shipping and returns policy.',
    ],
  },
  footer: {
    about: 'An independent directory of verified peptide vendor discount codes.',
    disclosure:
      'We are an independent site. Some outbound links are affiliate links and may earn us a commission at no extra cost to you. Products are sold by the vendors listed, for research use only.',
    copyright: '© Peptide Codes',
    social: [],
  },
  seo: {
    titleSuffix: '| Peptide Codes',
    homeTitle: 'Peptide Coupon & Discount Codes',
    homeDescription: 'Verified peptide vendor coupon codes, tested at checkout and dated. Compare discounts, coverage and vendors in one place.',
    couponsTitle: 'Peptide Promo Codes: {count} Verified Coupons',
    couponsDescription: 'Every active peptide promo code in one sortable table, with discount, coverage and last-verified date.',
    brandsTitle: 'Peptide Vendors A–Z | Peptide Codes',
    brandsDescription: 'Browse every peptide vendor we track, with their best current discount.',
    guidesTitle: 'Peptide Buying Guides | Peptide Codes',
    guidesDescription: 'Plain-language guides to coupon codes, price per mg and reading a COA.',
    brandTitleTemplate: '{brand} Discount Code: {discount} Off',
    brandDescriptionTemplate: 'The current {brand} discount code gives {discount} off. Checked by hand, with terms, coverage and how to apply it.',
  },
};

const demoBrands = [
  { name: 'Northwind Peptides', tagline: 'Small-batch research peptides', location: 'Austin, Texas', shipsFrom: 'United States', deliveryTime: '2 days', coaCount: 21, testingLab: 'Independent HPLC lab', featured: true, rating: 4.7, reviewCount: 112, coupon: { code: 'DEMO30', value: 30, appliesTo: 'eligible', isPrimary: true } },
  { name: 'Halcyon Labs', tagline: 'Lab-tested peptides, shipped cold', location: 'Denver, Colorado', shipsFrom: 'United States', deliveryTime: '3 days', coaCount: 34, featured: true, rating: 4.8, reviewCount: 240, coupon: { code: 'DEMO50', value: 50, appliesTo: 'sitewide', isPrimary: true } },
  { name: 'Meridian Amino', tagline: 'Amino acids and peptide blends', location: 'Miami, Florida', shipsFrom: 'United States', deliveryTime: '2 days', coaCount: 12, featured: true, rating: 4.5, reviewCount: 87, coupon: { code: 'DEMO20', value: 20, appliesTo: 'sitewide' } },
  { name: 'Cedar & Pine Research', tagline: 'Research compounds with batch COAs', location: 'Portland, Oregon', shipsFrom: 'United States', deliveryTime: '4 days', coaCount: 18, featured: true, rating: 4.4, reviewCount: 56, coupon: { code: 'DEMO15', value: 15, appliesTo: 'sitewide' } },
  { name: 'Lumen Bio', tagline: 'Peptides with third-party testing', location: 'Raleigh, North Carolina', shipsFrom: 'United States', deliveryTime: '2 days', coaCount: 27, featured: true, rating: 4.6, reviewCount: 131, coupon: { code: 'DEMO15LB', value: 15, appliesTo: 'eligible' } },
  { name: 'Atlas Compounds', tagline: 'Bulk research peptides', location: 'Phoenix, Arizona', shipsFrom: 'United States', deliveryTime: '3 days', coaCount: 9, rating: 4.2, reviewCount: 40, coupon: { code: 'DEMO25', value: 25, appliesTo: 'sitewide' } },
  { name: 'Verity Peptide Co.', tagline: 'Transparent pricing per mg', location: 'Nashville, Tennessee', shipsFrom: 'United States', deliveryTime: '2 days', coaCount: 15, rating: 4.3, reviewCount: 64, coupon: { code: 'DEMO10', value: 10, appliesTo: 'sitewide' } },
  { name: 'Solace Research', tagline: 'Lyophilised peptides', location: 'Boise, Idaho', shipsFrom: 'United States', deliveryTime: '5 days', coaCount: 6, rating: 4.0, reviewCount: 22, coupon: { code: 'DEMO10SR', value: 10, appliesTo: 'first-order' } },
  { name: 'Kestrel Labs', tagline: 'Peptides and lab supplies', location: 'Columbus, Ohio', shipsFrom: 'United States', deliveryTime: '3 days', coaCount: 11, rating: 4.1, reviewCount: 35, coupon: { code: '', value: 0, text: 'Free shipping', type: 'text', appliesTo: 'other' } },
  { name: 'Orion Biochem', tagline: 'Research-grade peptides', location: 'San Diego, California', shipsFrom: 'United States', deliveryTime: '2 days', coaCount: 19, rating: 4.5, reviewCount: 73, coupon: { code: 'DEMO20OB', value: 20, appliesTo: 'eligible' } },
];

const demoPosts = [
  {
    title: 'Coupon code vs promo code vs discount code',
    excerpt: 'Three names, one idea — and a few real differences in how vendors apply them.',
    content:
      'Vendors use the three terms interchangeably, but there are small differences worth knowing.\n\n## Coupon codes\n\nUsually a fixed string, shared publicly, that takes a percentage or amount off.\n\n## Promo codes\n\nOften tied to a campaign — a holiday sale or a newsletter — and tend to expire sooner.\n\n## Discount codes\n\nThe catch-all term. Referral and partner codes usually fall here.\n\n## What matters\n\nWhatever it is called, check three things: what it covers, whether it stacks, and when it expires.',
  },
  {
    title: 'Why your peptide coupon code isn’t working',
    excerpt: 'Seven common reasons a code gets rejected at checkout, and how to fix each one.',
    content:
      'A rejected code is almost always one of a handful of issues.\n\n1. **Sale items in the cart.** Many codes exclude discounted products.\n2. **Minimum spend.** Some codes only apply above a set order value.\n3. **First order only.** Welcome codes usually need a new account.\n4. **Typos and spaces.** Copy the code rather than typing it.\n5. **Another discount applied.** Remove it, then try again.\n6. **Product exclusions.** Some vendors exclude bundles or specific items.\n7. **The code was retired.** Check the verified date on the listing.',
  },
  {
    title: 'How to compare peptide prices by the milligram',
    excerpt: 'The percentage off is not the price you pay. Here’s the quick maths that is.',
    content:
      'Divide the price after discount by the total milligrams in the vial. That single number lets you compare any two vendors fairly.\n\n## Example\n\nA 10 mg vial at $60 with a 20% code costs $48, or **$4.80 per mg**. A 5 mg vial at $28 with no code costs **$5.60 per mg**. The discounted vendor is cheaper despite the higher sticker price.',
  },
];

const defaultPages = [
  { title: 'About', slug: 'about', content: 'We track discount codes for peptide vendors and test each one at checkout before it is listed. Codes are dated so you always know how fresh a listing is.' },
  { title: 'Disclaimer', slug: 'disclaimer', content: 'Products listed by vendors on this site are sold for research use only and are not intended for human consumption. We do not sell any products. Information on this site is not medical advice.\n\nSome links are affiliate links. We may earn a commission when you make a purchase, at no extra cost to you.' },
  { title: 'Privacy Policy', slug: 'privacy', content: 'We collect anonymous usage statistics to understand which pages are useful. We do not sell personal data.' },
  { title: 'Contact', slug: 'contact', content: 'Found a code that no longer works, or want to list your store? Email us at hello@example.com.' },
];

/** Fills any empty settings field with its default without overwriting edits. */
function mergeDefaults(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    const cur = target[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (!cur || typeof cur !== 'object') target[k] = {};
      mergeDefaults(target[k], v);
    } else if (cur === undefined || cur === '' || (Array.isArray(cur) && cur.length === 0)) {
      target[k] = v;
    }
  }
}

export async function ensureSeed({ force = false } = {}) {
  // Admin account
  if ((await Admin.countDocuments()) === 0) {
    const isProd = process.env.NODE_ENV === 'production';
    const email = process.env.ADMIN_EMAIL || (isProd ? '' : 'admin@example.com');
    const password = process.env.ADMIN_PASSWORD || (isProd ? '' : 'changeme123');
    // A public site never gets a guessable default admin login
    if (isProd && (!email || password.length < 12 || /^changeme/i.test(password))) {
      console.warn('[seed] No admin created: set ADMIN_EMAIL and a strong ADMIN_PASSWORD (12+ characters) on the host, then restart.');
    } else {
      await Admin.create({ email, name: 'Admin', passwordHash: await Admin.hash(password) });
      console.log(`[seed] Admin account created for ${email}`);
    }
  }

  // Settings: filled with defaults once; after that, edits (even clearing a field) are kept
  const s = await Settings.getSite();
  // Demo content is loaded only on a brand-new database (or `npm run seed -- --force`),
  // so vendors, guides or pages you delete stay deleted after a restart.
  const firstRun = force || !s.seeded;
  if (firstRun) {
    const obj = s.toObject();
    if (force) Object.assign(obj, JSON.parse(JSON.stringify(defaultSettings)));
    else mergeDefaults(obj, defaultSettings);
    delete obj._id;
    obj.seeded = true;
    s.set(obj);
    await s.save();
  }

  if (force) {
    await Promise.all([Brand.deleteMany({}), Coupon.deleteMany({}), Post.deleteMany({}), Page.deleteMany({})]);
  }

  if (!firstRun) return;

  if ((await Brand.countDocuments()) === 0) {
    let order = 0;
    for (const d of demoBrands) {
      const { coupon, ...brandData } = d;
      const brand = await Brand.create({
        ...brandData,
        sortOrder: order++,
        website: 'https://example.com',
        about: `${d.name} is a **demo vendor** created so you can see how a brand page looks. Replace it with a real vendor from the admin dashboard.\n\nIt lists batch COAs on its site and ships from ${d.location}.`,
        paymentMethods: ['Card', 'Bank transfer'],
        faqs: [
          { q: `Does ${d.name} have a promo code?`, a: `Yes — the code at the top of this page is the current one we verified.` },
          { q: `Is there a ${d.name} first-order discount?`, a: 'Not separately. The listed code works for new and returning customers.' },
          { q: `Why isn’t my ${d.name} code working?`, a: 'Check for sale items in your cart, then make sure no other code is already applied.' },
        ],
      });
      const daysAgo = Math.floor(Math.random() * 20);
      await Coupon.create({
        brand: brand._id,
        title: coupon.type === 'text' ? coupon.text : `${coupon.value}% off ${coupon.appliesTo === 'sitewide' ? 'sitewide' : 'eligible products'}`,
        code: coupon.code,
        discountType: coupon.type || 'percent',
        discountValue: coupon.value,
        discountText: coupon.text || '',
        appliesTo: coupon.appliesTo,
        isPrimary: !!coupon.isPrimary,
        description: 'One code per order. Applies at checkout before shipping.',
        minOrder: 'None published',
        combinable: 'No',
        openTo: 'All customers',
        verifiedAt: new Date(Date.now() - daysAgo * 864e5),
        uses: Math.floor(Math.random() * 300),
      });
      if (order <= 3) {
        await Coupon.create({
          brand: brand._id,
          title: 'Free shipping on orders over $150',
          code: '',
          discountType: 'text',
          discountText: 'Free ship',
          appliesTo: 'other',
          description: 'Applied automatically at checkout — no code needed.',
          verifiedAt: new Date(),
        });
      }
    }
    console.log(`[seed] ${demoBrands.length} demo brands added`);
  }

  if ((await Post.countDocuments()) === 0) {
    for (const p of demoPosts) await Post.create({ ...p, author: 'Editorial team' });
  }
  if ((await Page.countDocuments()) === 0) {
    for (const p of defaultPages) await Page.create(p);
  }
}

// `npm run seed` — wipes content and reloads the demo data
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { connectDB, disconnectDB } = await import('./db.js');
  await connectDB();
  await ensureSeed({ force: process.argv.includes('--force') });
  console.log('[seed] Done');
  await disconnectDB();
}
