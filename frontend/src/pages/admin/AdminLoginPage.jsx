import { Globe, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminLoginPage() {
  const { user, login } = useAuth();
  const { t, toggleLang } = useLanguage();
  const navigate = useNavigate();
  // Demo credentials are only pre-filled while running `npm run dev`, never in a production build.
  const [email, setEmail] = useState(import.meta.env.DEV ? 'admin@avero-eg.com' : '');
  const [password, setPassword] = useState(import.meta.env.DEV ? 'password123' : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-sand p-7 sm:p-9 shadow-sm relative">
        <button
          type="button"
          onClick={toggleLang}
          className="absolute top-5 end-5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-sand text-xs font-bold text-espresso hover:border-terracotta"
        >
          <Globe className="w-3.5 h-3.5 text-terracotta" />
          {t('langSwitchLabel')}
        </button>

        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-terracotta text-white mx-auto flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-espresso">{t('adminLoginTitle')}</h1>
          <p className="text-sm text-cocoa mt-1">{t('adminLoginSub')}</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              {t('adminEmailLbl')}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cocoa mb-1.5">
              {t('passwordLbl')}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold text-sm hover:bg-terracotta-dark disabled:opacity-50 transition"
          >
            {loading ? t('signingIn') : t('adminSignInBtn')}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 p-3.5 rounded-xl bg-cream border border-sand text-xs text-cocoa">
            <strong className="text-espresso">{t('demoAdminCreds')}</strong>
            <div className="mt-1 font-mono" dir="ltr">
              admin@avero-eg.com / password123
            </div>
          </div>
        )}

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs font-semibold text-terracotta hover:underline">
            &larr; {t('backToStore')}
          </Link>
        </div>
      </div>
    </div>
  );
}
