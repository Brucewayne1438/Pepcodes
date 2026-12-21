import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import rateLimit from 'express-rate-limit';
import Admin from '../models/Admin.js';
import Brand from '../models/Brand.js';
import Coupon from '../models/Coupon.js';
import Post from '../models/Post.js';
import Peptide from '../models/Peptide.js';
import Page from '../models/Page.js';
import Message from '../models/Message.js';
import Settings from '../models/Settings.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { asyncH, escapeRegex } from '../utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const r = Router();

/* ---------- Auth ---------- */
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

r.post('/auth/login', loginLimiter, asyncH(async (req, res) => {
  const { email, password } = req.body || {};
  const admin = await Admin.findOne({ email: String(email || '').toLowerCase().trim() });
  if (!admin || !(await admin.checkPassword(String(password || '')))) {
    return res.status(401).json({ error: 'Email or password is incorrect' });
  }
  res.json({ token: signToken(admin), admin });
}));

r.get('/auth/me', requireAdmin, (req, res) => res.json(req.admin));

r.put('/auth/account', requireAdmin, asyncH(async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body || {};
  const admin = req.admin;
  if (newPassword) {
    if (!(await admin.checkPassword(String(currentPassword || '')))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    if (String(newPassword).length < 8) return res.status(400).json({ error: 'Use at least 8 characters' });
    admin.passwordHash = await Admin.hash(newPassword);
  }
  if (name) admin.name = name;
  if (email) admin.email = email;
  await admin.save();
  res.json(admin);
}));

/* ---------- Everything below requires a signed-in admin ---------- */
r.use(requireAdmin);

/** Generic list/get/create/update/delete for a model. */
function crud(Model, { searchFields = ['name'], populate, defaultSort = { createdAt: -1 }, filters = [] } = {}) {
  const router = Router();

  router.get('/', asyncH(async (req, res) => {
    const q = {};
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q), 'i');
      q.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    for (const f of filters) if (req.query[f] !== undefined && req.query[f] !== '') q[f] = req.query[f];
    let query = Model.find(q).sort(defaultSort);
    if (populate) query = query.populate(populate);
    res.json(await query.lean({ virtuals: true }));
  }));

  router.get('/:id', asyncH(async (req, res) => {
    let query = Model.findById(req.params.id);
    if (populate) query = query.populate(populate);
    const doc = await query;
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  }));

  router.post('/', asyncH(async (req, res) => {
    const body = { ...req.body };
    delete body._id;
    const doc = await Model.create(body);
    res.status(201).json(doc);
  }));

  router.put('/:id', asyncH(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    const body = { ...req.body };
    for (const k of ['_id', 'createdAt', 'updatedAt', '__v', 'id', 'kind', 'label', 'expired']) delete body[k];
    doc.set(body);
    await doc.save();
    res.json(doc);
  }));

  router.delete('/:id', asyncH(async (req, res) => {
    await Model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  }));

  return router;
}

// Brand deletion also removes its coupons
r.delete('/brands/:id', asyncH(async (req, res) => {
  await Coupon.deleteMany({ brand: req.params.id });
  await Brand.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

r.use('/brands', crud(Brand, { searchFields: ['name', 'slug'], defaultSort: { featured: -1, sortOrder: 1, name: 1 } }));
r.use('/coupons', crud(Coupon, {
  searchFields: ['title', 'code'],
  populate: { path: 'brand', select: 'name slug logo' },
  defaultSort: { updatedAt: -1 },
  filters: ['brand', 'active'],
}));
r.use('/peptides', crud(Peptide, { searchFields: ['name', 'slug', 'aka'], defaultSort: { featured: -1, sortOrder: 1, name: 1 } }));
r.use('/posts', crud(Post, { searchFields: ['title', 'slug'], defaultSort: { publishedAt: -1 } }));
r.use('/pages', crud(Page, { searchFields: ['title', 'slug'], defaultSort: { title: 1 } }));
r.use('/messages', crud(Message, { searchFields: ['name', 'email', 'message', 'vendor'], defaultSort: { createdAt: -1 } }));

/* ---------- Bulk: mark coupons verified today ---------- */
r.post('/coupons/verify', asyncH(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  await Coupon.updateMany({ _id: { $in: ids } }, { $set: { verifiedAt: new Date() } });
  res.json({ ok: true, count: ids.length });
}));

/* ---------- Settings ---------- */
r.get('/settings', asyncH(async (_req, res) => res.json(await Settings.getSite())));

r.put('/settings', asyncH(async (req, res) => {
  const s = await Settings.getSite();
  const body = { ...req.body };
  for (const k of ['_id', 'key', 'createdAt', 'updatedAt', '__v']) delete body[k];
  s.set(body);
  await s.save();
  res.json(s);
}));

/* ---------- Dashboard stats ---------- */
r.get('/stats', asyncH(async (_req, res) => {
  const now = new Date();
  const soon = new Date(Date.now() + 14 * 864e5);
  const stale = new Date(Date.now() - 30 * 864e5);
  const [brands, activeCoupons, posts, pages, topBrands, topCoupons, expiringSoon, staleCoupons, clickAgg, useAgg] = await Promise.all([
    Brand.countDocuments(),
    Coupon.countDocuments({ active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }),
    Post.countDocuments(),
    Page.countDocuments(),
    Brand.find().sort({ clicks: -1 }).limit(6).select('name slug clicks logo').lean(),
    Coupon.find().sort({ uses: -1 }).limit(6).populate('brand', 'name').select('title code uses brand').lean(),
    Coupon.find({ active: true, expiresAt: { $gt: now, $lte: soon } }).populate('brand', 'name').select('title code expiresAt brand').lean(),
    Coupon.find({ active: true, verifiedAt: { $lt: stale } }).populate('brand', 'name').select('title code verifiedAt brand').limit(10).lean(),
    Brand.aggregate([{ $group: { _id: null, n: { $sum: '$clicks' } } }]),
    Coupon.aggregate([{ $group: { _id: null, n: { $sum: '$uses' } } }]),
  ]);
  res.json({
    brands, activeCoupons, posts, pages,
    clicks: clickAgg[0]?.n || 0,
    copies: useAgg[0]?.n || 0,
    topBrands, topCoupons, expiringSoon, staleCoupons,
  });
}));

/* ---------- Uploads (logos, cover images, OG images) ---------- */
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(png|jpe?g|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only image files are allowed'), ok);
  },
});

r.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

export default r;
