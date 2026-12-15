import { CheckCircle2, Plus, Save, Search, Trash2, Truck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';

const EMPTY_ZONE = {
  governorate: '',
  name_ar: '',
  shipping_fee: 85,
  estimated_days: '2–4 days',
  estimated_days_ar: '2–4 أيام',
  is_active: true,
};

export default function AdminShippingPage() {
  const { refreshStore } = useStore();
  const { lang, t } = useLanguage();
  const [zones, setZones] = useState(() => peekApiCache('/api/admin/shipping-zones') || []);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/shipping-zones'));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newZone, setNewZone] = useState(EMPTY_ZONE);
  const [modalError, setModalError] = useState('');

  const loadZones = useCallback(async (force = false) => {
    const cached = !force ? peekApiCache('/api/admin/shipping-zones') : null;
    if (cached) {
      setZones(Array.isArray(cached) ? cached : []);
      setLoading(false);
    }
    try {
      const list = await cachedApiRequest('/api/admin/shipping-zones', { ttlMs: 60000, force });
      setZones(Array.isArray(list) ? list : []);
    } catch {
      if (!cached) setZones([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter(
      (z) =>
        z.governorate.toLowerCase().includes(q) ||
        String(z.name_ar || '').toLowerCase().includes(q)
    );
  }, [zones, search]);

  const updateRow = (id, field, value) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, [field]: value } : z)));
  };

  const handleBulkSave = async () => {
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await apiRequest('/api/admin/shipping-zones/bulk', {
        method: 'PUT',
        body: {
          zones: zones.map((z) => ({
            id: z.id,
            shipping_fee: Number(z.shipping_fee || 0),
            estimated_days: z.estimated_days,
            estimated_days_ar: z.estimated_days_ar,
            is_active: Boolean(z.is_active),
          })),
        },
      });
      const nextZones = Array.isArray(updated) ? updated : zones;
      setZones(nextZones);
      setApiCache('/api/admin/shipping-zones', nextZones);
      await refreshStore(true);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      alert(err.message || 'Could not save shipping rates.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateZone = async (e) => {
    e.preventDefault();
    setModalError('');
    try {
      await apiRequest('/api/admin/shipping-zones', {
        method: 'POST',
        body: newZone,
      });
      invalidateApiCache('/api/admin/shipping-zones');
      setModalOpen(false);
      setNewZone(EMPTY_ZONE);
      await loadZones(true);
      await refreshStore(true);
    } catch (err) {
      setModalError(err.message || 'Could not create shipping zone.');
    }
  };

  const handleDeleteZone = async (zone) => {
    if (!window.confirm(`Delete shipping zone "${zone.governorate}"?`)) return;
    try {
      await apiRequest(`/api/admin/shipping-zones/${zone.id}`, { method: 'DELETE' });
      const nextZones = zones.filter((z) => z.id !== zone.id);
      setZones(nextZones);
      setApiCache('/api/admin/shipping-zones', nextZones);
      await refreshStore(true);
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso flex items-center gap-2.5">
            <Truck className="w-7 h-7 text-terracotta" />
            {t('shippingRatesTitle')}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">{t('shippingRatesSub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setModalError('');
              setNewZone(EMPTY_ZONE);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sand bg-white text-espresso text-xs sm:text-sm font-semibold hover:border-espresso/40 transition"
          >
            <Plus className="w-4 h-4" />
            {t('addZone')}
          </button>

          <button
            type="button"
            disabled={saving || zones.length === 0}
            onClick={handleBulkSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-terracotta text-white text-xs sm:text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50 transition shadow-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? t('saving') : t('saveAllRates')}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-sage/15 border border-sage/30 text-sage text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {t('ratesSaved')}
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-cocoa/60 absolute start-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchGovPh')}
          className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-sand bg-white text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
        />
      </div>

      <div className="bg-white rounded-2xl border border-sand overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream text-xs uppercase text-cocoa">
              <tr>
                <th className="px-4 py-3.5">{t('governorateLbl').replace(' *', '')}</th>
                <th className="px-4 py-3.5 w-36">{t('shippingLbl')} ({t('egp')})</th>
                <th className="px-4 py-3.5">{t('estDelivery')} (EN)</th>
                <th className="px-4 py-3.5">{t('estDelivery')} (AR)</th>
                <th className="px-4 py-3.5 text-center">{t('zoneActive')}</th>
                <th className="px-4 py-3.5 text-end"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-cocoa">
                    {t('loadingDots')}
                  </td>
                </tr>
              ) : (
                filteredZones.map((zone) => (
                  <tr key={zone.id} className="hover:bg-cream/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-espresso">
                        {lang === 'ar' ? zone.name_ar : zone.governorate}
                      </div>
                      <div className="text-xs text-cocoa">
                        {lang === 'ar' ? zone.governorate : zone.name_ar}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={zone.shipping_fee}
                        onChange={(e) => updateRow(zone.id, 'shipping_fee', e.target.value)}
                        className="w-28 rounded-xl border border-sand bg-cream px-3 py-1.5 text-sm font-bold text-espresso"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={zone.estimated_days || ''}
                        onChange={(e) => updateRow(zone.id, 'estimated_days', e.target.value)}
                        className="w-32 rounded-xl border border-sand bg-cream px-3 py-1.5 text-xs text-espresso"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        dir="rtl"
                        value={zone.estimated_days_ar || ''}
                        onChange={(e) => updateRow(zone.id, 'estimated_days_ar', e.target.value)}
                        className="w-32 rounded-xl border border-sand bg-cream px-3 py-1.5 text-xs text-espresso"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(zone.is_active)}
                          onChange={(e) => updateRow(zone.id, 'is_active', e.target.checked)}
                        />
                        <span className={zone.is_active ? 'text-sage' : 'text-cocoa/60'}>
                          {zone.is_active ? t('zoneActive') : t('zonePaused')}
                        </span>
                      </label>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => handleDeleteZone(zone)}
                        className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-sand shadow-2xl z-10">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-espresso">{t('addZone')}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-cocoa hover:bg-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateZone} className="p-6 space-y-4">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Governorate (EN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newZone.governorate}
                    onChange={(e) => setNewZone({ ...newZone, governorate: e.target.value })}
                    placeholder="New Cairo"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    اسم المحافظة / المنطقة (AR) *
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={newZone.name_ar}
                    onChange={(e) => setNewZone({ ...newZone, name_ar: e.target.value })}
                    placeholder="القاهرة الجديدة"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                  Shipping Fee (EGP) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={newZone.shipping_fee}
                  onChange={(e) => setNewZone({ ...newZone, shipping_fee: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Est. Days (EN)
                  </label>
                  <input
                    type="text"
                    value={newZone.estimated_days}
                    onChange={(e) => setNewZone({ ...newZone, estimated_days: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    المدة (AR)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={newZone.estimated_days_ar}
                    onChange={(e) => setNewZone({ ...newZone, estimated_days_ar: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-sand text-sm font-semibold text-cocoa"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark"
                >
                  {t('addZone')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
