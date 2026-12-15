import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';
import { EGYPT_GOVERNORATES, apiRequest } from '../lib/api';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
};

const EMPTY_ADDRESS = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  governorate: 'Cairo',
  address: '',
  is_default: false,
};

export default function AccountPage() {
  const { customer, checking, logout, updateProfile } = useCustomerAuth();
  const { wishlistProducts } = useWishlist();
  const { t, formatPrice, translateGov, translateStatus, translateColor, translateSize } =
    useLanguage();
  const [tab, setTab] = useState('orders');

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [savingAddr, setSavingAddr] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAccountData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordersRes, addrRes] = await Promise.all([
        apiRequest('/api/customer/orders'),
        apiRequest('/api/customer/addresses'),
      ]);
      setOrders(ordersRes.data || []);
      setAddresses(Array.isArray(addrRes) ? addrRes : []);
    } catch {
      // ignore
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (customer) {
      setProfileForm((p) => ({
        ...p,
        name: customer.name || '',
        phone: customer.phone || '',
      }));
      loadAccountData();
    }
  }, [customer, loadAccountData]);

  if (checking) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-cocoa">
        {t('loadingAccount')}
      </div>
    );
  }

  if (!customer) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />;
  }

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await apiRequest('/api/customer/addresses', {
        method: 'POST',
        body: addrForm,
      });
      setAddrForm({
        ...EMPTY_ADDRESS,
        recipient_name: customer.name || '',
        phone: customer.phone || '',
      });
      setShowAddrForm(false);
      await loadAccountData();
    } catch (err) {
      alert(err.message || 'Could not save address.');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (addr) => {
    try {
      await apiRequest(`/api/customer/addresses/${addr.id}`, {
        method: 'PUT',
        body: { ...addr, is_default: true },
      });
      await loadAccountData();
    } catch (err) {
      alert(err.message || 'Update failed.');
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Remove this saved address?')) return;
    try {
      await apiRequest(`/api/customer/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      await updateProfile(profileForm);
      setProfileForm((p) => ({
        ...p,
        current_password: '',
        password: '',
        password_confirmation: '',
      }));
      setProfileMsg(t('profileUpdatedMsg'));
    } catch (err) {
      setProfileErr(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-sand p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {customer.avatar ? (
            <img
              src={customer.avatar}
              alt={customer.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border border-sand shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-terracotta text-white flex items-center justify-center font-serif text-2xl font-bold shrink-0">
              {customer.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
          )}
          <div>
            <h1 className="font-serif text-2xl font-bold text-espresso">{customer.name}</h1>
            <p className="text-xs sm:text-sm text-cocoa">
              {customer.email} {customer.phone ? `• ${customer.phone}` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand text-xs font-semibold text-cocoa hover:text-red-600 hover:border-red-200 transition"
        >
          <LogOut className="w-4 h-4" />
          {t('signOut')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6">
        {[
          { id: 'orders', label: t('myOrdersTab'), icon: Package },
          { id: 'wishlist', label: `${t('navWishlist')} (${wishlistProducts.length})`, icon: Heart },
          { id: 'addresses', label: t('savedAddressesTab'), icon: MapPin },
          { id: 'profile', label: t('profileTab'), icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition ${
                tab === item.id
                  ? 'bg-espresso text-cream border-espresso'
                  : 'bg-white text-cocoa border-sand hover:border-espresso/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingData ? (
            <div className="p-10 text-center text-sm text-cocoa bg-white rounded-3xl border border-sand">
              {t('loadingDots')}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-sand p-10 text-center">
              <p className="font-serif text-xl font-bold text-espresso mb-2">{t('noOrdersYet')}</p>
              <p className="text-sm text-cocoa mb-5">{t('noOrdersDesc')}</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold"
              >
                {t('shopAvero')}
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-sand p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sand">
                  <div>
                    <div className="font-mono font-bold text-sm text-espresso">
                      {order.order_number}
                    </div>
                    <div className="text-xs text-cocoa">
                      {new Date(order.created_at).toLocaleDateString()} •{' '}
                      {translateGov(order.governorate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                        STATUS_BADGE[order.status] || 'bg-sand'
                      }`}
                    >
                      {translateStatus(order.status)}
                    </span>
                    <span className="font-bold text-terracotta">{formatPrice(order.total)}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="text-espresso">
                        <strong>{item.product_name}</strong> ({translateColor(item.color)} /{' '}
                        {translateSize(item.size)}) &times; {item.quantity}
                      </span>
                      <span className="font-semibold text-espresso">
                        {formatPrice(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-cocoa">
                  <span>
                    {Number(order.discount_amount) > 0
                      ? `${t('promoLbl')} ${order.coupon_code}: -${formatPrice(order.discount_amount)}`
                      : t('codLbl')}
                  </span>
                  <Link
                    to={`/track-order?order=${encodeURIComponent(order.order_number)}&phone=${encodeURIComponent(order.customer_phone)}`}
                    className="font-semibold text-terracotta hover:underline"
                  >
                    {t('trackShipment')} &rarr;
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-sand p-10 text-center">
              <Heart className="w-8 h-8 text-terracotta mx-auto mb-3" />
              <p className="font-serif text-xl font-bold text-espresso mb-2">
                {t('wishlistEmptyTitle')}
              </p>
              <p className="text-sm text-cocoa mb-5">{t('wishlistEmptyDesc')}</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold"
              >
                {t('browseWarmers')}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {wishlistProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setAddrForm({
                  ...EMPTY_ADDRESS,
                  recipient_name: customer.name || '',
                  phone: customer.phone || '',
                });
                setShowAddrForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta text-white text-xs sm:text-sm font-semibold hover:bg-terracotta-dark transition"
            >
              <Plus className="w-4 h-4" />
              {t('addNewAddress')}
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleCreateAddress}
              className="bg-white rounded-3xl border border-sand p-6 space-y-4"
            >
              <h2 className="font-serif text-lg font-bold text-espresso">{t('newDeliveryAddr')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  placeholder={t('addrLabelPh')}
                  className="rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrForm.recipient_name}
                  onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })}
                  placeholder={t('recipientNamePh')}
                  className="rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  required
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  placeholder={t('mobileLbl')}
                  className="rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={addrForm.governorate}
                  onChange={(e) => setAddrForm({ ...addrForm, governorate: e.target.value })}
                  className="rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                >
                  {EGYPT_GOVERNORATES.map((g) => (
                    <option key={g} value={g}>
                      {translateGov(g)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={addrForm.address}
                  onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })}
                  placeholder={t('addrStreetPh')}
                  className="sm:col-span-2 rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso">
                  <input
                    type="checkbox"
                    checked={addrForm.is_default}
                    onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                  />
                  {t('setAsDefault')}
                </label>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="px-5 py-2.5 rounded-xl bg-espresso text-cream text-xs font-semibold hover:bg-terracotta transition"
                >
                  {savingAddr ? t('saving') : t('saveAddressBtn')}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white rounded-3xl border border-sand p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-serif font-bold text-espresso">{addr.label}</span>
                    {addr.is_default && (
                      <span className="px-2.5 py-0.5 rounded-full bg-sage/15 text-sage text-[11px] font-semibold">
                        {t('defaultBadge')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-espresso">{addr.recipient_name}</p>
                  <p className="text-xs text-cocoa">{addr.phone}</p>
                  <p className="text-xs text-cocoa mt-1.5">
                    {translateGov(addr.governorate)} — {addr.address}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-sand/60">
                  {!addr.is_default ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAddress(addr)}
                      className="text-xs font-semibold text-terracotta hover:underline"
                    >
                      {t('setDefaultBtn')}
                    </button>
                  ) : (
                    <span className="text-xs text-cocoa/60">{t('primaryCheckoutAddr')}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="p-1.5 rounded-lg text-cocoa hover:text-red-600 hover:bg-red-50"
                    title="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form
          onSubmit={handleProfileSave}
          className="bg-white rounded-3xl border border-sand p-6 sm:p-8 max-w-xl space-y-4"
        >
          <h2 className="font-serif text-xl font-bold text-espresso">{t('accountDetails')}</h2>
          {profileErr && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="p-3 rounded-xl bg-sage/10 border border-sage/30 text-xs text-sage font-semibold">
              {profileMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
              {t('fullNameLbl')}
            </label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
              {t('mobileLbl')}
            </label>
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="pt-3 border-t border-sand space-y-3">
            <p className="text-xs font-semibold uppercase text-cocoa">{t('changePasswordOpt')}</p>
            <input
              type="password"
              value={profileForm.current_password}
              onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
              placeholder={t('currentPasswordPh')}
              className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                minLength={8}
                value={profileForm.password}
                onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                placeholder={t('newPasswordPh')}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                minLength={8}
                value={profileForm.password_confirmation}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, password_confirmation: e.target.value })
                }
                placeholder={t('confirmNewPasswordPh')}
                className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-3 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50"
          >
            {savingProfile ? t('saving') : t('saveProfile')}
          </button>
        </form>
      )}
    </div>
  );
}
