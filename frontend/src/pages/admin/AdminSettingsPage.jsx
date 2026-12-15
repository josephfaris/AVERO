import { CheckCircle2, Mail, Save, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { apiRequest, cachedApiRequest, peekApiCache, setApiCache } from '../../lib/api';

const DEFAULT_SETTINGS = {
  store_name: 'Avero',
  admin_order_email: 'admin@avero.com',
  free_shipping_threshold: 2000,
  shipping_fee: 85,
  announcement_text: '',
  announcement_text_ar: '',
  whatsapp_number: '+201000000000',
};

export default function AdminSettingsPage() {
  const { refreshStore } = useStore();
  const { t } = useLanguage();
  const [form, setForm] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...(peekApiCache('/api/admin/settings') || {}),
  }));
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/settings'));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    cachedApiRequest('/api/admin/settings', { ttlMs: 60000 })
      .then((data) => {
        if (active) setForm((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: form,
      });
      setForm((prev) => ({ ...prev, ...updated }));
      setApiCache('/api/admin/settings', updated);
      await refreshStore(true);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      alert(err.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-cocoa py-10">Loading settings...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
          {t('settingsTitle')}
        </h1>
        <p className="text-sm text-cocoa mt-0.5">{t('settingsSub')}</p>
      </div>

      {/* Email Alert Info Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 flex items-start gap-3.5">
        <Mail className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-espresso space-y-1">
          <p className="font-bold">How Order Email Notifications Work</p>
          <p className="text-cocoa leading-relaxed">
            Every time a customer places an order, Avero sends an HTML order summary to the{' '}
            <strong>Admin Order Notification Email</strong> below. In local development (
            <code className="px-1 py-0.5 bg-white rounded border border-amber-200">MAIL_MAILER=log</code>
            ), emails are written to <code className="px-1 py-0.5 bg-white rounded">storage/logs/laravel.log</code>.
            For live Gmail / SMTP delivery, update <code className="px-1 py-0.5 bg-white rounded">MAIL_MAILER=smtp</code> in{' '}
            <code className="px-1 py-0.5 bg-white rounded">backend/.env</code> (see README).
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-sand p-6 sm:p-8 space-y-5 shadow-xs"
      >
        {savedNotice && (
          <div className="p-3.5 rounded-xl bg-sage/15 border border-sage/30 text-sage text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {t('settingsSaved')}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
            Admin Order Notification Email *
          </label>
          <input
            type="email"
            required
            value={form.admin_order_email}
            onChange={(e) => setForm({ ...form, admin_order_email: e.target.value })}
            placeholder="orders@yourdomain.com"
            className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
          <p className="text-xs text-cocoa mt-1">
            All new order alerts will be sent immediately to this address.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              Free Shipping Threshold (EGP) *
            </label>
            <input
              type="number"
              required
              min="0"
              value={form.free_shipping_threshold}
              onChange={(e) =>
                setForm({ ...form, free_shipping_threshold: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              Default Fallback Shipping Fee (EGP) *
            </label>
            <input
              type="number"
              required
              min="0"
              value={form.shipping_fee}
              onChange={(e) => setForm({ ...form, shipping_fee: Number(e.target.value) })}
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
            <p className="text-[11px] text-cocoa mt-1">{t('defaultFallbackFeeNote')}</p>
            <Link
              to="/admin/shipping"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline mt-1.5"
            >
              <Truck className="w-3.5 h-3.5" />
              {t('managePerGovRates')} &rarr;
            </Link>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
            Top Announcement Bar Text (English) *
          </label>
          <input
            type="text"
            required
            value={form.announcement_text}
            onChange={(e) => setForm({ ...form, announcement_text: e.target.value })}
            className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
            Top Announcement Bar Text (Arabic / بالعربية)
          </label>
          <input
            type="text"
            dir="rtl"
            value={form.announcement_text_ar || ''}
            onChange={(e) => setForm({ ...form, announcement_text_ar: e.target.value })}
            className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
            WhatsApp Support Number *
          </label>
          <input
            type="text"
            required
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50 transition"
          >
            <Save className="w-4 h-4" />
            {saving ? t('saving') : t('saveSettings')}
          </button>
        </div>
      </form>
    </div>
  );
}
