import { useState } from 'react';
import { api } from '../lib/api.js';
import { useForm, useToast, Modal, Input, Textarea, Select, Toggle, Field } from './ui.jsx';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const BLANK_COUPON = {
  title: '',
  code: '',
  discountType: 'percent',
  discountValue: 10,
  discountText: '',
  appliesTo: 'sitewide',
  description: '',
  terms: '',
  minOrder: '',
  combinable: '',
  openTo: '',
  url: '',
  expiresAt: '',
  verifiedAt: new Date().toISOString(),
  isPrimary: false,
  exclusive: false,
  active: true,
  sortOrder: 0,
};

export default function CouponForm({ coupon, brands, fixedBrand, onClose, onSaved }) {
  const toast = useToast();
  const isNew = !coupon?._id;
  const form = useForm({
    ...BLANK_COUPON,
    ...(coupon || {}),
    brand: coupon?.brand?._id || coupon?.brand || fixedBrand || '',
    expiresAt: toDateInput(coupon?.expiresAt),
    verifiedAt: toDateInput(coupon?.verifiedAt || new Date()),
  });
  const v = form.values;
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!v.brand) return toast('Choose a brand', 'err');
    if (!v.title.trim()) return toast('Add a title', 'err');
    setBusy(true);
    try {
      const body = { ...v, expiresAt: v.expiresAt || null, verifiedAt: v.verifiedAt || new Date() };
      const saved = isNew ? await api.post('/api/admin/coupons', body) : await api.put(`/api/admin/coupons/${coupon._id}`, body);
      toast(isNew ? 'Coupon created' : 'Coupon saved');
      onSaved?.(saved);
      onClose();
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  const autoTitle = () => {
    const amt = v.discountType === 'percent' ? `${v.discountValue}% off` : v.discountType === 'amount' ? `$${v.discountValue} off` : v.discountText;
    const scope = { sitewide: 'sitewide', eligible: 'eligible products', 'first-order': 'your first order', other: '' }[v.appliesTo];
    form.set('title', [amt, scope].filter(Boolean).join(' '));
  };

  return (
    <Modal
      title={isNew ? 'New coupon' : 'Edit coupon'}
      onClose={onClose}
      footer={
        <>
          <button className="abtn" onClick={onClose}>Cancel</button>
          <button className="abtn abtn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save coupon'}</button>
        </>
      }
    >
      <div className="fstack">
        {!fixedBrand && (
          <Select
            label="Brand"
            value={v.brand}
            onChange={(e) => form.set('brand', e.target.value)}
            options={[{ value: '', label: 'Choose a brand…' }, ...brands.map((b) => ({ value: b._id, label: b.name }))]}
          />
        )}
        <div className="frow">
          <Input label="Coupon code" hint="Leave empty for a deal that needs no code" mono {...form.bind('code')} placeholder="SAVE20" />
          <Select
            label="Applies to"
            {...form.bind('appliesTo')}
            options={[
              { value: 'sitewide', label: 'Sitewide' },
              { value: 'eligible', label: 'Eligible products' },
              { value: 'first-order', label: 'First order' },
              { value: 'other', label: 'Special offer' },
            ]}
          />
        </div>
        <div className="frow" style={{ '--c': 3 }}>
          <Select
            label="Discount type"
            {...form.bind('discountType')}
            options={[{ value: 'percent', label: 'Percent off' }, { value: 'amount', label: '$ amount off' }, { value: 'text', label: 'Custom text' }]}
          />
          {v.discountType === 'text' ? (
            <Input label="Discount label" {...form.bind('discountText')} placeholder="Free shipping" />
          ) : (
            <Input label={v.discountType === 'percent' ? 'Percent' : 'Amount ($)'} type="number" min="0" {...form.bind('discountValue')} />
          )}
          <Input label="Sort order" type="number" {...form.bind('sortOrder')} hint="Lower shows first" />
        </div>
        <Field label="Title" counter={<button type="button" className="abtn abtn-sm abtn-ghost" onClick={autoTitle}>Suggest</button>}>
          <input className="input" {...form.bind('title')} placeholder="20% off sitewide" />
        </Field>
        <Textarea label="Description" rows={2} {...form.bind('description')} />
        <div className="frow" style={{ '--c': 3 }}>
          <Input label="Minimum order" {...form.bind('minOrder')} placeholder="None published" />
          <Input label="Combinable" {...form.bind('combinable')} placeholder="No" />
          <Input label="Open to" {...form.bind('openTo')} placeholder="All customers" />
        </div>
        <div className="frow" style={{ '--c': 3 }}>
          <Input label="Last verified" type="date" {...form.bind('verifiedAt')} />
          <Input label="Expires" type="date" {...form.bind('expiresAt')} hint="Optional" />
          <Input label="Landing URL" {...form.bind('url')} hint="Optional, overrides brand link" />
        </div>
        <Textarea label="Terms / fine print" rows={2} {...form.bind('terms')} />
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <Toggle label="Active" checked={v.active} onChange={(x) => form.set('active', x)} />
          <Toggle label="Headline code for this brand" checked={v.isPrimary} onChange={(x) => form.set('isPrimary', x)} />
          <Toggle label="Exclusive" checked={v.exclusive} onChange={(x) => form.set('exclusive', x)} />
        </div>
      </div>
    </Modal>
  );
}
