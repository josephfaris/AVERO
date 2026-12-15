import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../lib/api';

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSentMessage('');
    setDevResetUrl('');
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
        token: '',
      });
      setSentMessage(res.message || 'If an account exists, a reset link has been sent.');
      if (res.dev_reset_url) {
        setDevResetUrl(res.dev_reset_url);
      }
    } catch (err) {
      setError(err.message || 'Could not process your request.');
    } finally {
      setSubmitting(false);
    }
  };

  let devRelativeLink = '';
  if (devResetUrl) {
    try {
      const parsed = new URL(devResetUrl);
      devRelativeLink = `${parsed.pathname}${parsed.search}`;
    } catch {
      devRelativeLink = devResetUrl;
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-sand p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta mx-auto flex items-center justify-center mb-3">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('forgotPasswordTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-cocoa mt-1.5">{t('forgotPasswordSub')}</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {sentMessage ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-sage/10 border border-sage/30 text-sm text-espresso flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
              <span>{sentMessage}</span>
            </div>

            {devRelativeLink && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-espresso space-y-2">
                <p className="font-semibold">{t('devResetHint')}</p>
                <Link
                  to={devRelativeLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-espresso text-cream font-semibold hover:bg-terracotta transition"
                >
                  {t('openResetPage')}
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            )}

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs font-semibold text-terracotta hover:underline">
                {t('backToSignIn')}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                {t('emailLbl')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark disabled:opacity-50 transition"
            >
              {submitting ? t('sending') : t('sendResetLink')}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs font-semibold text-cocoa hover:text-terracotta">
                {t('backToSignIn')}
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
