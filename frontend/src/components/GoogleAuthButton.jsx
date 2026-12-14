import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function GoogleAuthButton({ mode = 'login', onCredential, disabled = false }) {
  const { config } = useStore();
  const { lang, t } = useLanguage();
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;

  const googleClientId =
    config?.google_client_id || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  const [showSetupHint, setShowSetupHint] = useState(false);
  const [gisReady, setGisReady] = useState(false);

  useEffect(() => {
    if (!googleClientId || !containerRef.current) {
      setGisReady(false);
      return;
    }

    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !containerRef.current) return;
        containerRef.current.innerHTML = '';
        google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current?.(response.credential);
            }
          },
        });
        const width = Math.min(360, containerRef.current.offsetWidth || 340);
        google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          width,
          text: mode === 'register' ? 'signup_with' : 'signin_with',
          locale: lang,
        });
        setGisReady(true);
      })
      .catch(() => {
        if (!cancelled) setGisReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [googleClientId, mode, lang]);

  const label = mode === 'register' ? t('signUpGoogle') : t('signInGoogle');

  if (googleClientId) {
    return (
      <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
        <div ref={containerRef} className="w-full flex justify-center min-h-[42px]" />
        {!gisReady && (
          <div className="w-full py-2.5 px-4 rounded-xl border border-sand bg-cream text-center text-xs text-cocoa">
            {label}...
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setShowSetupHint((prev) => !prev)}
        className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-sand bg-white text-espresso text-sm font-semibold hover:bg-cream transition shadow-2xs disabled:opacity-50"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{label}</span>
      </button>

      {showSetupHint && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-espresso space-y-1 text-start">
          <div className="font-bold">{t('googleSetupHintTitle')}</div>
          <p className="text-cocoa leading-relaxed">{t('googleSetupHintBody')}</p>
        </div>
      )}
    </div>
  );
}
