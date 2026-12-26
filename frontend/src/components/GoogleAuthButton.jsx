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

  const [gisReady, setGisReady] = useState(false);
  const [failed, setFailed] = useState(false);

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
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [googleClientId, mode, lang]);

  const label = mode === 'register' ? t('signUpGoogle') : t('signInGoogle');

  // Until Google sign-in is set up for the store, customers only see the email form
  if (!googleClientId || failed) return null;

  return (
    <>
      <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
        <div ref={containerRef} className="w-full flex justify-center min-h-[42px]" />
        {!gisReady && (
          <div className="w-full py-2.5 px-4 rounded-xl border border-sand bg-cream text-center text-xs text-cocoa">
            {label}...
          </div>
        )}
      </div>

      <div className="relative my-5 flex items-center">
        <div className="flex-1 border-t border-sand" />
        <span className="px-3 text-[11px] font-medium text-cocoa/75">{t('orContinueEmail')}</span>
        <div className="flex-1 border-t border-sand" />
      </div>
    </>
  );
}
