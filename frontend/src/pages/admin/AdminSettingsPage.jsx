import { CheckCircle2, LogOut, Mail, MessageCircle, QrCode, RefreshCw, Save, Send, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { apiRequest, cachedApiRequest, peekApiCache, setApiCache } from '../../lib/api';

const DEFAULT_SETTINGS = {
  store_name: 'Avero',
  admin_order_email: '',
  free_shipping_threshold: 2000,
  shipping_fee: 60,
  announcement_text: '',
  announcement_text_ar: '',
  whatsapp_number: '',
  whatsapp_auto_confirm: false,
  whatsapp_notify_admin: true,
  whatsapp_message_lang: 'both',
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

  const [waStatus, setWaStatus] = useState(null);
  const [waLoading, setWaLoading] = useState(false);
  const [waQr, setWaQr] = useState(null);
  const [waError, setWaError] = useState('');
  const [waTestPhone, setWaTestPhone] = useState('');
  const [waTestResult, setWaTestResult] = useState('');

  const fetchWhatsAppStatus = async () => {
    setWaLoading(true);
    setWaError('');
    try {
      const data = await apiRequest('/api/admin/whatsapp/status');
      setWaStatus(data);
    } catch (err) {
      setWaError(err.message || 'Could not check WhatsApp status.');
    } finally {
      setWaLoading(false);
    }
  };

  const handleWhatsAppConnect = async () => {
    setWaLoading(true);
    setWaError('');
    setWaQr(null);
    try {
      const data = await apiRequest('/api/admin/whatsapp/connect', { method: 'POST' });
      setWaQr(data.base64 || null);
      if (!data.base64 && !data.code) {
        setWaError('No QR code returned — instance may already be connected.');
      }
      await fetchWhatsAppStatus();
    } catch (err) {
      setWaError(err.message || 'Could not fetch QR code.');
    } finally {
      setWaLoading(false);
    }
  };

  const handleWhatsAppLogout = async () => {
    if (!window.confirm('Disconnect the linked WhatsApp number?')) return;
    setWaLoading(true);
    setWaError('');
    try {
      await apiRequest('/api/admin/whatsapp/logout', { method: 'POST' });
      setWaQr(null);
      await fetchWhatsAppStatus();
    } catch (err) {
      setWaError(err.message || 'Could not disconnect.');
    } finally {
      setWaLoading(false);
    }
  };

  const handleWhatsAppTest = async () => {
    const phone = waTestPhone.trim() || form.whatsapp_number;
    if (!phone) return;
    setWaLoading(true);
    setWaError('');
    setWaTestResult('');
    try {
      await apiRequest('/api/admin/whatsapp/test', {
        method: 'POST',
        body: { phone },
      });
      setWaTestResult(`Test message sent to ${phone}.`);
    } catch (err) {
      setWaError(err.message || 'Test message failed.');
    } finally {
      setWaLoading(false);
    }
  };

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
    fetchWhatsAppStatus();
    return () => {
      active = false;
    };
  }, []);

  // While a QR code is on screen: WhatsApp replaces it every few seconds, so keep it
  // current, and close it as soon as the phone is linked.
  const qrVisible = Boolean(waQr);
  useEffect(() => {
    if (!qrVisible) return undefined;
    let active = true;
    let busy = false;
    let ticks = 0;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      ticks += 1;
      try {
        const status = await apiRequest('/api/admin/whatsapp/status');
        if (!active) return;
        setWaStatus(status);
        if (status.state === 'open') {
          setWaQr(null);
        } else if (ticks % 3 === 0) {
          const data = await apiRequest('/api/admin/whatsapp/connect', { method: 'POST' });
          if (active && data.base64) setWaQr(data.base64);
        }
      } catch {
        // Keep the current code; the next tick tries again.
      } finally {
        busy = false;
      }
    }, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [qrVisible]);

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
            WhatsApp Support / Admin Alert Number
          </label>
          <input
            type="text"
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            placeholder="01012345678"
            className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
          <p className="text-xs text-cocoa mt-1">
            Optional. While it is empty, customers don&apos;t see any WhatsApp buttons.
          </p>
        </div>

        {/* Evolution API Automation Settings */}
        <div className="pt-4 border-t border-sand space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-bold text-espresso flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                Evolution API — WhatsApp Automation
              </h2>
              <p className="text-xs text-cocoa mt-0.5">
                Automatically send order confirmation messages via your linked WhatsApp number (no Meta commercial registration needed).
              </p>
            </div>
            {waStatus && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  waStatus.state === 'open'
                    ? 'bg-emerald-100 text-emerald-800'
                    : waStatus.state === 'not_configured'
                      ? 'bg-sand text-cocoa'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {waStatus.state === 'open'
                  ? 'Connected'
                  : waStatus.state === 'not_configured'
                    ? 'Not Configured (.env)'
                    : waStatus.state}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-cream rounded-2xl border border-sand p-4">
            <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.whatsapp_auto_confirm)}
                onChange={(e) => setForm({ ...form, whatsapp_auto_confirm: e.target.checked })}
              />
              <span>Auto-send on new order</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.whatsapp_notify_admin)}
                onChange={(e) => setForm({ ...form, whatsapp_notify_admin: e.target.checked })}
              />
              <span>Alert admin WhatsApp</span>
            </label>
            <div>
              <select
                value={form.whatsapp_message_lang || 'both'}
                onChange={(e) => setForm({ ...form, whatsapp_message_lang: e.target.value })}
                className="w-full rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-espresso"
              >
                <option value="both">Message Language: EN + AR</option>
                <option value="ar">Message Language: Arabic</option>
                <option value="en">Message Language: English</option>
              </select>
            </div>
          </div>

          {waError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {waError}
            </div>
          )}
          {waTestResult && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
              {waTestResult}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={waLoading}
              onClick={fetchWhatsAppStatus}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sand bg-white text-xs font-semibold text-espresso hover:bg-cream disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${waLoading ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
            <button
              type="button"
              disabled={waLoading}
              onClick={handleWhatsAppConnect}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              <QrCode className="w-3.5 h-3.5" />
              Show QR Code
            </button>
            {waStatus?.state === 'open' && (
              <button
                type="button"
                disabled={waLoading}
                onClick={handleWhatsAppLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect
              </button>
            )}
          </div>

          {waQr && (
            <div className="p-4 rounded-2xl bg-white border border-sand inline-block text-center">
              <p className="text-xs font-semibold text-espresso mb-2">
                Scan with WhatsApp → Linked Devices
              </p>
              <img
                src={waQr.startsWith('data:') ? waQr : `data:image/png;base64,${waQr}`}
                alt="WhatsApp Evolution QR Code"
                className="w-56 h-56 mx-auto rounded-xl border border-sand"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={waTestPhone}
              onChange={(e) => setWaTestPhone(e.target.value)}
              placeholder={form.whatsapp_number ? `Test phone (default: ${form.whatsapp_number})` : 'Test phone'}
              className="flex-1 rounded-xl border border-sand bg-cream px-3.5 py-2 text-xs text-espresso"
            />
            <button
              type="button"
              disabled={waLoading}
              onClick={handleWhatsAppTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-espresso text-cream text-xs font-semibold hover:bg-terracotta disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Send Test Message
            </button>
          </div>
          <p className="text-[11px] text-cocoa/80">
            Configure <code className="px-1 bg-cream rounded">EVOLUTION_API_URL</code>,{' '}
            <code className="px-1 bg-cream rounded">EVOLUTION_API_KEY</code>, and{' '}
            <code className="px-1 bg-cream rounded">EVOLUTION_API_INSTANCE</code> in{' '}
            <code className="px-1 bg-cream rounded">backend/.env</code> (API key stays secret on the server).
          </p>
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
