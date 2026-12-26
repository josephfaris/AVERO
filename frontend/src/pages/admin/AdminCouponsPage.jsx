import { Edit3, Plus, Tag, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';

const EMPTY_FORM = {
  code: '',
  description: '',
  type: 'percentage',
  value: '15',
  min_order_amount: '0',
  max_discount_amount: '',
  usage_limit: '',
  expires_at: '',
  is_active: true,
};

export default function AdminCouponsPage() {
  const { t, formatPrice } = useLanguage();
  const { refreshStore } = useStore();
  const [coupons, setCoupons] = useState(() => peekApiCache('/api/admin/coupons') || []);
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/coupons'));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadCoupons = useCallback(async (force = false) => {
    const cached = !force ? peekApiCache('/api/admin/coupons') : null;
    if (cached) {
      setCoupons(Array.isArray(cached) ? cached : []);
      setLoading(false);
    }
    try {
      const list = await cachedApiRequest('/api/admin/coupons', { ttlMs: 45000, force });
      setCoupons(Array.isArray(list) ? list : []);
    } catch {
      if (!cached) setCoupons([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (coupon) => {
    setEditing(coupon);
    setError('');
    setForm({
      code: coupon.code,
      description: coupon.description || '',
      type: coupon.type,
      value: String(coupon.value),
      min_order_amount: String(coupon.min_order_amount ?? 0),
      max_discount_amount: coupon.max_discount_amount != null ? String(coupon.max_discount_amount) : '',
      usage_limit: coupon.usage_limit != null ? String(coupon.usage_limit) : '',
      expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
      is_active: Boolean(coupon.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        max_discount_amount: form.max_discount_amount !== '' ? form.max_discount_amount : null,
        usage_limit: form.usage_limit !== '' ? form.usage_limit : null,
        expires_at: form.expires_at || null,
      };
      if (editing) {
        await apiRequest(`/api/admin/coupons/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiRequest('/api/admin/coupons', {
          method: 'POST',
          body: payload,
        });
      }
      invalidateApiCache('/api/admin/coupons');
      invalidateApiCache('/api/admin/dashboard');
      refreshStore(true);
      setModalOpen(false);
      await loadCoupons(true);
    } catch (err) {
      setError(err.message || 'Could not save promo code.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete promo code "${coupon.code}"?`)) return;
    try {
      await apiRequest(`/api/admin/coupons/${coupon.id}`, { method: 'DELETE' });
      const nextList = coupons.filter((c) => c.id !== coupon.id);
      setCoupons(nextList);
      setApiCache('/api/admin/coupons', nextList);
      invalidateApiCache('/api/admin/dashboard');
      refreshStore(true);
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('adminNavCoupons')}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">{t('couponsSub')}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
        >
          <Plus className="w-4 h-4" />
          {t('addCoupon')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-sand overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream text-xs uppercase text-cocoa">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Discount</th>
                <th className="px-4 py-3.5">Min Order</th>
                <th className="px-4 py-3.5">Usage</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-cocoa">
                    Loading promo codes...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-cocoa">
                    No promo codes yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-cream/40">
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-2 font-mono font-bold text-espresso">
                        <Tag className="w-3.5 h-3.5 text-terracotta" />
                        {c.code}
                      </div>
                      {c.description && (
                        <div className="text-xs text-cocoa mt-0.5 max-w-xs truncate">
                          {c.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-espresso">
                      {c.type === 'percentage' ? `${c.value}%` : formatPrice(c.value)}
                      {c.max_discount_amount ? (
                        <span className="text-xs font-normal text-cocoa block">
                          Max {formatPrice(c.max_discount_amount)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 text-cocoa">
                      {c.min_order_amount > 0 ? formatPrice(c.min_order_amount) : 'None'}
                    </td>
                    <td className="px-4 py-3.5 text-cocoa">
                      {c.used_count} / {c.usage_limit ?? '∞'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-2 rounded-lg text-cocoa hover:bg-sand/60 hover:text-espresso"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl border border-sand shadow-2xl z-10 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-espresso">
                {editing ? 'Edit Promo Code' : 'New Promo Code'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-cocoa hover:bg-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="WARM15"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Type *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (EGP)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Value *
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Min Order (EGP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.min_order_amount}
                    onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Max Discount
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.max_discount_amount}
                    onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Usage Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                    placeholder="Unlimited"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Expires At
                  </label>
                  <input
                    type="date"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="15% off winter warmers over 1,000 EGP"
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Active (shown in the top bar of the store)
              </label>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-sand text-sm font-semibold text-cocoa"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
