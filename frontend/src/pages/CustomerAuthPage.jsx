import { ArrowRight, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function CustomerAuthPage({ initialMode = 'login' }) {
  const { customer, login, register, loginWithGoogle } = useCustomerAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const redirectTo = location.state?.from || '/account';

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (customer) {
      navigate(redirectTo, { replace: true });
    }
  }, [customer, navigate, redirectTo]);

  const handleGoogleCredential = async (credential) => {
    setSubmitting(true);
    setError('');
    try {
      await loginWithGoogle(credential, mode);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Google authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          password_confirmation: form.password_confirmation,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-sand p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta mx-auto flex items-center justify-center mb-3">
            <User className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {mode === 'login' ? t('welcomeBack') : t('createAccount')}
          </h1>
          <p className="text-xs sm:text-sm text-cocoa mt-1">
            {mode === 'login' ? t('loginSub') : t('registerSub')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-cream border border-sand mb-5">
          <Link
            to="/login"
            state={location.state}
            className={`text-center py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'login' ? 'bg-espresso text-cream' : 'text-cocoa hover:text-espresso'
            }`}
          >
            {t('signInTab')}
          </Link>
          <Link
            to="/register"
            state={location.state}
            className={`text-center py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'register' ? 'bg-espresso text-cream' : 'text-cocoa hover:text-espresso'
            }`}
          >
            {t('registerTab')}
          </Link>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Google Sign In / Sign Up */}
        <GoogleAuthButton
          mode={mode}
          onCredential={handleGoogleCredential}
          disabled={submitting}
        />

        <div className="relative my-5 flex items-center">
          <div className="flex-1 border-t border-sand" />
          <span className="px-3 text-[11px] font-medium text-cocoa/75">
            {t('orContinueEmail')}
          </span>
          <div className="flex-1 border-t border-sand" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                  {t('fullNameLbl')}
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Mariam Tarek"
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                  {t('mobileLbl')}
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="01012345678"
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
              {t('emailLbl')}
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa">
                {t('passwordLbl')}
              </label>
              {mode === 'login' && (
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-terracotta hover:underline"
                >
                  {t('forgotPasswordLink')}
                </Link>
              )}
            </div>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t('passwordMinPh')}
              className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1">
                {t('confirmPasswordLbl')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm text-espresso"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark disabled:opacity-50 transition"
          >
            {submitting
              ? t('pleaseWait')
              : mode === 'login'
                ? t('signInTab')
                : t('registerTab')}
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </form>

        {import.meta.env.DEV && mode === 'login' && (
          <div className="mt-5 pt-4 border-t border-sand text-center text-[11px] text-cocoa">
            {t('demoCustomer')}: <span className="font-mono">customer@avero.com</span> /{' '}
            <span className="font-mono">password123</span>
          </div>
        )}
      </div>
    </div>
  );
}
