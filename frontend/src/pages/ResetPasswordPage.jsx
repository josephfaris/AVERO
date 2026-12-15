import { CheckCircle2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../lib/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: {
          email,
          token,
          password,
          password_confirmation: passwordConfirmation,
        },
        token: '',
      });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-sand p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta mx-auto flex items-center justify-center mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('resetPasswordTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-cocoa mt-1.5">{t('resetPasswordSub')}</p>
        </div>

        {!token || !email ? (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
              {t('invalidResetLink')}
            </div>
            <Link
              to="/forgot-password"
              className="inline-block px-5 py-2.5 rounded-xl bg-terracotta text-white text-xs font-semibold"
            >
              {t('sendResetLink')}
            </Link>
          </div>
        ) : done ? (
          <div className="text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-sage/15 text-sage mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-xl font-bold text-espresso">
              {t('resetSuccessTitle')}
            </h2>
            <Link
              to="/login"
              className="inline-block w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark transition"
            >
              {t('signInNow')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                {t('emailLbl')}
              </label>
              <input
                type="email"
                readOnly
                value={email}
                className="w-full rounded-xl border border-sand bg-sand/30 px-3.5 py-2.5 text-sm text-cocoa"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                {t('newPasswordLbl')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('passwordMinPh')}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                {t('confirmNewPasswordLbl')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark disabled:opacity-50 transition"
            >
              {submitting ? t('saving') : t('resetPasswordBtn')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
