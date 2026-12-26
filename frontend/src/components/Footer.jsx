import { Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { config, categories } = useStore();
  const { t, loc } = useLanguage();

  return (
    <footer className="bg-espresso text-cream/90 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center font-serif font-bold text-lg">
                A
              </span>
              <span className="font-serif text-2xl font-bold text-white">
                {config.store_name || 'Avero'}
              </span>
            </div>
            <p className="text-sm text-cream/70 leading-relaxed">{t('footerDesc')}</p>
            <div className="inline-flex items-center gap-2 text-xs text-sand/90 bg-white/5 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-4 h-4 text-terracotta" />
              {t('footerCodBadge')}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              {t('footerShopWarmers')}
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/75">
              <li>
                <Link to="/shop" className="hover:text-terracotta transition">
                  {t('footerAllWarmers')}
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link to={`/category/${cat.slug}`} className="hover:text-terracotta transition">
                    {loc(cat, 'name')}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              {t('footerCustomerCare')}
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/75">
              <li>
                <Link to="/track-order" className="hover:text-terracotta transition">
                  {t('navTrackOrder')}
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-terracotta transition">
                  {t('navMyAccount')}
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-terracotta transition">
                  {t('footerCheckout')}
                </Link>
              </li>
              <li>
                <Link to="/shipping-returns" className="hover:text-terracotta transition">
                  {t('footerShippingPolicy') !== 'footerShippingPolicy'
                    ? t('footerShippingPolicy')
                    : 'Shipping & Returns'}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-terracotta transition">
                  {t('footerFaq') !== 'footerFaq' ? t('footerFaq') : 'FAQ'}
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-terracotta transition">
                  {t('footerPrivacy') !== 'footerPrivacy' ? t('footerPrivacy') : 'Privacy Policy'}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-terracotta transition">
                  {t('footerTerms') !== 'footerTerms' ? t('footerTerms') : 'Terms & Conditions'}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-terracotta transition">
                  {t('navAdminPanel')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              {t('footerNeedHelp')}
            </h3>
            <div className="space-y-3 text-sm text-cream/75">
              {config.whatsapp_number && (
                <a
                  href={`https://wa.me/${String(config.whatsapp_number).replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 hover:text-terracotta transition"
                >
                  <MessageCircle className="w-4 h-4 text-terracotta" />
                  <span dir="ltr">WhatsApp: {config.whatsapp_number}</span>
                </a>
              )}
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-terracotta" />
                <span>support@avero.store</span>
              </div>
              <p className="text-xs text-cream/55 pt-1">{t('footerDailySupport')}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/55">
          <span>
            &copy; {new Date().getFullYear()} {config.store_name || 'Avero'}. {t('footerRights')}
          </span>
          <span>{t('footerTagline')}</span>
        </div>
      </div>
    </footer>
  );
}
