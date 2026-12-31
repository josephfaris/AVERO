import { Bell, Edit3, MessageCircle, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';
import { buildWhatsAppUrl } from '../../lib/whatsapp';

const EMPTY_FORM = {
  category_id: '',
  name: '',
  name_ar: '',
  subtitle: '',
  subtitle_ar: '',
  description: '',
  description_ar: '',
  fabric_care: '',
  fabric_care_ar: '',
  price: '',
  compare_at_price: '',
  stock: 20,
  image_url: '/images/women-warmers.jpg',
  sizes_text: 'One Size',
  colors_text: 'Terracotta:#C45D3E, Oatmeal Cream:#E5DDD0',
  is_featured: false,
  is_bestseller: false,
  is_active: true,
};

function parseColorsText(text) {
  return String(text || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, hex] = part.split(':').map((s) => s.trim());
      return { name: name || 'Terracotta', hex: hex || '#C45D3E' };
    });
}

function formatColorsText(colors) {
  if (!Array.isArray(colors) || colors.length === 0) return 'Terracotta:#C45D3E';
  return colors.map((c) => `${c.name}:${c.hex || '#C45D3E'}`).join(', ');
}

// A product with sizes/colors is sold from its variants, so its total is always their sum.
function sumVariantStock(list) {
  return list
    .filter((v) => v.is_active !== false)
    .reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);
}

// Split a total over the active variants as evenly as possible (10 over 4 => 3, 3, 2, 2).
function spreadStock(list, total) {
  const count = list.filter((v) => v.is_active !== false).length;
  if (count === 0) return list;
  const units = Math.max(0, Math.floor(Number(total) || 0));
  const each = Math.floor(units / count);
  let extra = units % count;
  return list.map((v) => {
    if (v.is_active === false) return v;
    const stock = each + (extra > 0 ? 1 : 0);
    extra -= 1;
    return { ...v, stock };
  });
}

export default function AdminProductsPage() {
  const { lang, t, loc, formatPrice } = useLanguage();
  const [products, setProducts] = useState(() => peekApiCache('/api/admin/products') || []);
  const [categories, setCategories] = useState(() => peekApiCache('/api/admin/categories') || []);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/products'));
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [colorImageFiles, setColorImageFiles] = useState({});
  const [variants, setVariants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [alertsCount, setAlertsCount] = useState(0);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/restock-alerts');
      setAlerts(res.data || []);
      setAlertsCount(res.count || 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleBulkStock = async (stockValue) => {
    if (products.length === 0) return;
    const label =
      stockValue === 0
        ? `Mark all ${products.length} shown product(s) as Out of Stock (0)?`
        : `Set stock to ${stockValue} per variant for all ${products.length} shown product(s)?`;
    if (!window.confirm(label)) return;
    setBulkBusy(true);
    try {
      await apiRequest('/api/admin/products/bulk-stock', {
        method: 'PATCH',
        body: {
          product_ids: products.map((p) => p.id),
          stock_per_variant: stockValue,
        },
      });
      invalidateApiCache('/api/admin/products');
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/home');
      invalidateApiCache('/api/products');
      await loadProducts(true);
    } catch (err) {
      alert(err.message || 'Bulk stock update failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      await apiRequest(`/api/admin/restock-alerts/${alertId}`, { method: 'DELETE' });
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
      setAlertsCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    cachedApiRequest('/api/admin/categories', { ttlMs: 60000 })
      .then((cats) => {
        if (active && Array.isArray(cats)) setCategories(cats);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const productsUrl = debouncedSearch
    ? `/api/admin/products?search=${encodeURIComponent(debouncedSearch)}`
    : '/api/admin/products';

  const loadProducts = useCallback(
    async (force = false) => {
      const cached = !force ? peekApiCache(productsUrl) : null;
      if (cached) {
        setProducts(cached);
        setLoading(false);
      } else {
        setLoading((prev) => prev && products.length === 0);
        setRefreshing(true);
      }

      try {
        const prods = await cachedApiRequest(productsUrl, { ttlMs: 45000, force });
        setProducts(Array.isArray(prods) ? prods : []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [productsUrl, products.length]
  );

  useEffect(() => {
    let active = true;
    const cached = peekApiCache(productsUrl);
    if (cached) {
      setProducts(cached);
      setLoading(false);
    } else if (products.length === 0) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    cachedApiRequest(productsUrl, { ttlMs: 45000 })
      .then((prods) => {
        if (active) setProducts(Array.isArray(prods) ? prods : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [productsUrl]);

  const openCreateModal = () => {
    setEditing(null);
    setImageFile(null);
    setColorImageFiles({});
    setError('');
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : '',
    });
    setVariants([]);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditing(product);
    setImageFile(null);
    setColorImageFiles({});
    setError('');
    setForm({
      category_id: String(product.category_id),
      name: product.name,
      name_ar: product.name_ar || '',
      subtitle: product.subtitle || '',
      subtitle_ar: product.subtitle_ar || '',
      description: product.description || '',
      description_ar: product.description_ar || '',
      fabric_care: product.fabric_care || '',
      fabric_care_ar: product.fabric_care_ar || '',
      price: String(product.price),
      compare_at_price: product.compare_at_price ? String(product.compare_at_price) : '',
      stock: product.stock,
      image_url: product.images?.[0] || '/images/women-warmers.jpg',
      sizes_text: Array.isArray(product.sizes) ? product.sizes.join(', ') : 'One Size',
      colors_text: formatColorsText(product.colors),
      is_featured: Boolean(product.is_featured),
      is_bestseller: Boolean(product.is_bestseller),
      is_active: Boolean(product.is_active),
    });
    setVariants(
      Array.isArray(product.variants)
        ? product.variants.map((v) => ({
            id: v.id,
            color: v.color,
            color_hex: v.color_hex || '#C45D3E',
            image_url: v.image_url || '',
            size: v.size,
            sku: v.sku || '',
            stock: v.stock ?? 0,
            price_override: v.price_override != null ? String(v.price_override) : '',
            is_active: v.is_active !== false,
          }))
        : []
    );
    setModalOpen(true);
  };

  const generateVariantsMatrix = () => {
    const parsedColors = parseColorsText(form.colors_text);
    const parsedSizes = form.sizes_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colorsList = parsedColors.length ? parsedColors : [{ name: 'Default', hex: '#C45D3E' }];
    const sizesList = parsedSizes.length ? parsedSizes : ['One Size'];

    const existingMap = new Map(variants.map((v) => [`${v.color}::${v.size}`, v]));
    const next = [];
    for (const c of colorsList) {
      for (const s of sizesList) {
        const key = `${c.name}::${s}`;
        const prev = existingMap.get(key);
        next.push(
          prev
            ? { ...prev, color_hex: c.hex || prev.color_hex }
            : {
                color: c.name,
                color_hex: c.hex || '#C45D3E',
                image_url: '',
                size: s,
                sku: '',
                stock: 10,
                price_override: '',
                is_active: true,
              }
        );
      }
    }
    setVariants(next);
    setForm((prev) => ({ ...prev, stock: sumVariantStock(next) }));
  };

  const handleTotalStockChange = (value) => {
    setForm((prev) => ({ ...prev, stock: value }));
    if (value !== '') setVariants((prev) => spreadStock(prev, value));
  };

  const handleVariantStockChange = (idx, value) => {
    const next = variants.map((row, i) => (i === idx ? { ...row, stock: value } : row));
    setVariants(next);
    setForm((prev) => ({ ...prev, stock: sumVariantStock(next) }));
  };

  const handleColorImageUrlChange = (colorName, url) => {
    setVariants((prev) =>
      prev.map((row) => (row.color === colorName ? { ...row, image_url: url } : row))
    );
  };

  const uniqueVariantColors = Array.from(
    variants.reduce((map, v) => {
      if (v.color && !map.has(v.color)) {
        map.set(v.color, {
          name: v.color,
          hex: v.color_hex || '#C45D3E',
          image_url: v.image_url || '',
        });
      } else if (v.color && v.image_url && !map.get(v.color).image_url) {
        map.get(v.color).image_url = v.image_url;
      }
      return map;
    }, new Map()).values()
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('category_id', form.category_id);
      fd.append('name', form.name);
      fd.append('name_ar', form.name_ar);
      fd.append('subtitle', form.subtitle);
      fd.append('subtitle_ar', form.subtitle_ar);
      fd.append('description', form.description);
      fd.append('description_ar', form.description_ar);
      fd.append('fabric_care', form.fabric_care);
      fd.append('fabric_care_ar', form.fabric_care_ar);
      fd.append('price', form.price);
      if (form.compare_at_price !== '') {
        fd.append('compare_at_price', form.compare_at_price);
      }
      fd.append('stock', String(form.stock));
      fd.append('images', JSON.stringify(form.image_url ? [form.image_url.trim()] : []));
      if (imageFile) {
        fd.append('image_file', imageFile);
      }
      fd.append(
        'sizes',
        JSON.stringify(
          form.sizes_text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      fd.append('colors', JSON.stringify(parseColorsText(form.colors_text)));
      if (variants.length > 0) {
        fd.append(
          'variants',
          JSON.stringify(
            variants.map((v) => ({
              id: v.id || undefined,
              color: v.color,
              color_hex: v.color_hex,
              image_url: v.image_url ? v.image_url.trim() : null,
              size: v.size,
              sku: v.sku || undefined,
              stock: Number(v.stock || 0),
              price_override: v.price_override !== '' ? v.price_override : null,
              is_active: v.is_active !== false,
            }))
          )
        );
      }
      Object.entries(colorImageFiles).forEach(([colorName, file], idx) => {
        if (file) {
          fd.append(`color_image_keys[${idx}]`, colorName);
          fd.append(`color_image_files[${idx}]`, file);
        }
      });
      fd.append('is_featured', form.is_featured ? '1' : '0');
      fd.append('is_bestseller', form.is_bestseller ? '1' : '0');
      fd.append('is_active', form.is_active ? '1' : '0');

      const endpoint = editing ? `/api/admin/products/${editing.id}` : '/api/admin/products';
      await apiRequest(endpoint, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });

      invalidateApiCache('/api/admin/products');
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/home');
      invalidateApiCache('/api/products');
      setModalOpen(false);
      await loadProducts(true);
    } catch (err) {
      setError(err.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      const nextList = products.filter((p) => p.id !== product.id);
      setProducts(nextList);
      invalidateApiCache('/api/admin/products');
      setApiCache(productsUrl, nextList);
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/home');
      invalidateApiCache('/api/products');
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('adminNavProducts')}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">{t('productsSub')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              loadAlerts();
              setAlertsOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand bg-white text-espresso text-sm font-semibold hover:border-terracotta transition"
          >
            <Bell className="w-4 h-4 text-terracotta" />
            Restock Alerts ({alertsCount})
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
          >
            <Plus className="w-4 h-4" />
            {t('addProduct')}
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="w-4 h-4 text-cocoa/60 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchProductsPh')}
            className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-sand bg-white text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bulkBusy || products.length === 0}
            onClick={() => handleBulkStock(0)}
            className="px-3.5 py-2 rounded-xl border border-sand bg-white text-xs font-semibold text-espresso hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-40 transition"
          >
            Set All Out of Stock (0)
          </button>
          <button
            type="button"
            disabled={bulkBusy || products.length === 0}
            onClick={() => handleBulkStock(10)}
            className="px-3.5 py-2 rounded-xl border border-sand bg-white text-xs font-semibold text-espresso hover:bg-sage/10 hover:text-sage hover:border-sage/30 disabled:opacity-40 transition"
          >
            Set All In Stock (10/size)
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-sand overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream text-xs uppercase text-cocoa">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-sand/70 transition-opacity ${refreshing ? 'opacity-60' : ''}`}>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-cocoa">
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-cream/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images?.[0] || '/images/women-warmers.jpg'}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-12 h-12 rounded-xl object-cover object-top bg-cream border border-sand shrink-0"
                        />
                        <div>
                          <div className="font-semibold text-espresso">{loc(product, 'name')}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {product.is_bestseller && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-espresso text-cream font-semibold">
                                {t('bestseller')}
                              </span>
                            )}
                            {product.is_featured && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-terracotta/15 text-terracotta font-semibold">
                                Featured
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-cocoa">
                      {product.category
                        ? product.category.parent
                          ? `${loc(product.category.parent, 'name')} → ${loc(product.category, 'name')}`
                          : loc(product.category, 'name')
                        : ''}
                    </td>
                    <td className="px-4 py-3 font-semibold text-espresso">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          product.stock <= 5
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sage/15 text-sage'
                        }`}
                      >
                        {product.stock}
                      </span>
                      {Array.isArray(product.variants) && product.variants.length > 0 && (
                        <span className="block text-[11px] text-cocoa mt-0.5">
                          {product.variants.length} SKU(s)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          product.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {product.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="p-2 rounded-lg text-cocoa hover:bg-sand/60 hover:text-espresso"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restock Alerts Modal */}
      {alertsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-xs"
            onClick={() => setAlertsOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-sand shadow-2xl z-10 max-h-[85vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-serif text-xl font-bold text-espresso flex items-center gap-2">
                <Bell className="w-5 h-5 text-terracotta" />
                Restock Alerts ({alertsCount})
              </h2>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                className="p-2 rounded-lg text-cocoa hover:bg-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {alerts.length === 0 ? (
                <div className="text-center py-10 text-sm text-cocoa">
                  No customers waiting for restock alerts yet.
                </div>
              ) : (
                <div className="divide-y divide-sand">
                  {alerts.map((a) => {
                    const waLink =
                      a.channel === 'phone'
                        ? buildWhatsAppUrl(
                            a.contact,
                            `Hi ${a.customer_name || ''}! Good news from Avero — ${a.product?.name || 'your item'} is back in stock!`
                          )
                        : '';
                    return (
                      <div key={a.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <div className="font-semibold text-espresso truncate">
                            {a.product ? loc(a.product, 'name') : 'Deleted product'}
                          </div>
                          <div className="text-xs text-cocoa">
                            {a.customer_name ? `${a.customer_name} • ` : ''}
                            <strong>{a.contact}</strong>
                            {a.size ? ` • Size: ${a.size}` : ''}
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                              title="Notify on WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteAlert(a.id)}
                            className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                            title="Remove alert"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-sand shadow-2xl z-10 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-serif text-xl font-bold text-espresso">
                {editing ? 'Edit Product' : 'Add New Warmer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-cocoa hover:bg-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Product Name (EN) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    اسم المنتج (AR)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={form.name_ar}
                    onChange={(e) => setForm({ ...form, name_ar: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.parent
                          ? `${loc(c.parent, 'name')} → ${loc(c, 'name')}`
                          : loc(c, 'name')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Subtitle (EN)
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    العنوان الفرعي (AR)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={form.subtitle_ar}
                    onChange={(e) => setForm({ ...form, subtitle_ar: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Price (EGP) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Compare-At Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compare_at_price}
                    onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Stock *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.stock}
                    onChange={(e) => handleTotalStockChange(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                  {variants.length > 1 && (
                    <p className="text-[11px] text-cocoa/80 mt-1">
                      {lang === 'ar'
                        ? `بيتوزع بالتساوي على ${variants.length} مقاسات/ألوان. لتحديد كمية كل مقاس، عدّل الجدول تحت.`
                        : `Split evenly over ${variants.length} sizes/colors. Set each one in the table below.`}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Image URL
                  </label>
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="/images/women-warmers.jpg"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Or Upload Image File
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-sand bg-cream px-3.5 py-2 text-xs text-cocoa cursor-pointer hover:border-terracotta">
                    <Upload className="w-4 h-4 text-terracotta" />
                    <span className="truncate">{imageFile ? imageFile.name : 'Choose JPG/PNG'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Sizes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.sizes_text}
                    onChange={(e) => setForm({ ...form, sizes_text: e.target.value })}
                    placeholder="S, M, L, XL"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Colors (Name:#HEX, ...)
                  </label>
                  <input
                    type="text"
                    value={form.colors_text}
                    onChange={(e) => setForm({ ...form, colors_text: e.target.value })}
                    placeholder="Terracotta:#C45D3E, Cream:#E5DDD0"
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Description (EN) *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    الوصف (AR)
                  </label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={form.description_ar}
                    onChange={(e) => setForm({ ...form, description_ar: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Fabric &amp; Care (EN)
                  </label>
                  <input
                    type="text"
                    value={form.fabric_care}
                    onChange={(e) => setForm({ ...form, fabric_care: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    الخامة والعناية (AR)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={form.fabric_care_ar}
                    onChange={(e) => setForm({ ...form, fabric_care_ar: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Per-Color Images */}
              {uniqueVariantColors.length > 1 && (
                <div className="pt-2 border-t border-sand space-y-2.5">
                  <div>
                    <div className="text-xs font-semibold uppercase text-cocoa">
                      {lang === 'ar' ? 'صور كل لون' : 'Color Images'}
                    </div>
                    <p className="text-[11px] text-cocoa/80">
                      {lang === 'ar'
                        ? 'حدّد صورة لكل لون علشان تتغيّر تلقائياً لما العميل يختار اللون.'
                        : 'Set a photo per color so the product image switches automatically when customers pick a color.'}
                    </p>
                  </div>
                  <div className="space-y-2 max-h-52 overflow-y-auto pe-1">
                    {uniqueVariantColors.map((c) => (
                      <div
                        key={c.name}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2 rounded-xl border border-sand bg-cream/60"
                      >
                        <img
                          src={c.image_url || form.image_url || '/images/women-warmers.jpg'}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover object-top border border-sand shrink-0 bg-white"
                        />
                        <div className="inline-flex items-center gap-1.5 min-w-[110px] shrink-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-espresso/20 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span className="text-xs font-semibold text-espresso truncate max-w-[100px]">
                            {c.name}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={c.image_url}
                          onChange={(e) => handleColorImageUrlChange(c.name, e.target.value)}
                          placeholder="/images/..."
                          className="flex-1 min-w-[140px] rounded-lg border border-sand bg-white px-2.5 py-1.5 text-xs text-espresso"
                        />
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-sand bg-white text-[11px] text-cocoa cursor-pointer hover:border-terracotta shrink-0">
                          <Upload className="w-3.5 h-3.5 text-terracotta" />
                          <span className="max-w-[80px] truncate">
                            {colorImageFiles[c.name]?.name || (lang === 'ar' ? 'رفع' : 'Upload')}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              setColorImageFiles((prev) => ({
                                ...prev,
                                [c.name]: e.target.files?.[0] || null,
                              }))
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Variant SKUs & Per-Option Inventory */}
              <div className="pt-2 border-t border-sand space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase text-cocoa">
                      Variant Inventory &amp; SKUs
                    </div>
                    <p className="text-[11px] text-cocoa/80">
                      Track stock per color &amp; size (syncs total stock automatically).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={generateVariantsMatrix}
                    className="px-3 py-1.5 rounded-lg bg-sand/70 text-espresso text-xs font-semibold hover:bg-sand transition shrink-0"
                  >
                    Generate from Colors &amp; Sizes
                  </button>
                </div>

                {variants.length > 0 && (
                  <div className="border border-sand rounded-xl overflow-x-auto max-h-56 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-cream text-[11px] uppercase text-cocoa">
                        <tr>
                          <th className="px-2.5 py-2">Color / Size</th>
                          <th className="px-2.5 py-2">SKU</th>
                          <th className="px-2.5 py-2 w-20">Stock</th>
                          <th className="px-2.5 py-2 w-24">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand/60">
                        {variants.map((v, idx) => (
                          <tr key={`${v.color}-${v.size}-${idx}`}>
                            <td className="px-2.5 py-1.5 font-medium text-espresso whitespace-nowrap">
                              {v.color} / {v.size}
                            </td>
                            <td className="px-2.5 py-1.5">
                              <input
                                type="text"
                                value={v.sku}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, sku: e.target.value.toUpperCase() } : row
                                    )
                                  )
                                }
                                placeholder="Auto SKU"
                                className="w-full rounded-lg border border-sand bg-cream px-2 py-1 font-mono text-[11px]"
                              />
                            </td>
                            <td className="px-2.5 py-1.5">
                              <input
                                type="number"
                                min="0"
                                value={v.stock}
                                onChange={(e) => handleVariantStockChange(idx, e.target.value)}
                                className="w-full rounded-lg border border-sand bg-cream px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="px-2.5 py-1.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={v.price_override}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, price_override: e.target.value } : row
                                    )
                                  )
                                }
                                placeholder="Base"
                                className="w-full rounded-lg border border-sand bg-cream px-2 py-1 text-xs"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="rounded text-terracotta"
                  />
                  Active on Store
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                    className="rounded text-terracotta"
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_bestseller}
                    onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
                    className="rounded text-terracotta"
                  />
                  Bestseller
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-sand text-sm font-semibold text-cocoa hover:bg-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
