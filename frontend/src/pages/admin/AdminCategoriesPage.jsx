import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';

const EMPTY_CATEGORY = {
  parent_id: '',
  name: '',
  name_ar: '',
  description: '',
  description_ar: '',
  image: '/images/women-warmers.jpg',
  sort_order: 0,
};

export default function AdminCategoriesPage() {
  const { t, loc } = useLanguage();
  const [categories, setCategories] = useState(() => peekApiCache('/api/admin/categories') || []);
  const [loading, setLoading] = useState(() => !peekApiCache('/api/admin/categories'));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CATEGORY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async (force = false) => {
    const cached = !force ? peekApiCache('/api/admin/categories') : null;
    if (cached) {
      setCategories(cached);
      setLoading(false);
    } else if (!cached) {
      setLoading((prev) => prev);
    }
    try {
      const res = await cachedApiRequest('/api/admin/categories', { ttlMs: 60000, force });
      setCategories(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_CATEGORY);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      parent_id: cat.parent_id ? String(cat.parent_id) : '',
      name: cat.name,
      name_ar: cat.name_ar || '',
      description: cat.description || '',
      description_ar: cat.description_ar || '',
      image: cat.image || '/images/women-warmers.jpg',
      sort_order: cat.sort_order ?? 0,
    });
    setError('');
    setModalOpen(true);
  };

  const mainCategories = categories.filter((c) => !c.parent_id);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      };
      if (editing) {
        await apiRequest(`/api/admin/categories/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiRequest('/api/admin/categories', {
          method: 'POST',
          body: payload,
        });
      }
      invalidateApiCache('/api/admin/categories');
      invalidateApiCache('/api/admin/products');
      invalidateApiCache('/api/home');
      setModalOpen(false);
      await loadCategories(true);
    } catch (err) {
      setError(err.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      const nextList = categories.filter((c) => c.id !== cat.id);
      setCategories(nextList);
      invalidateApiCache('/api/admin/categories');
      setApiCache('/api/admin/categories', nextList);
      invalidateApiCache('/api/admin/products');
      invalidateApiCache('/api/home');
    } catch (err) {
      alert(err.message || 'Could not delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
            {t('adminNavCategories')}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">{t('categoriesSub')}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark transition"
        >
          <Plus className="w-4 h-4" />
          {t('addCategory')}
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-cocoa">Loading categories...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-sand overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div className="flex items-center gap-4 p-4">
                <img
                  src={cat.image || '/images/women-warmers.jpg'}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  className="w-16 h-16 rounded-xl object-cover object-top bg-cream border border-sand shrink-0"
                />
                <div className="min-w-0 flex-1">
                  {cat.parent && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sand/70 text-espresso mb-1">
                      {loc(cat.parent, 'name')}
                    </span>
                  )}
                  <h3 className="font-serif text-lg font-bold text-espresso truncate">
                    {loc(cat, 'name')}
                  </h3>
                  <p className="text-xs text-cocoa line-clamp-2 mt-0.5">
                    {loc(cat, 'description')}
                  </p>
                  <span className="inline-block text-[11px] font-semibold text-terracotta mt-1">
                    {cat.products_count ?? 0} products
                    {cat.children_count ? ` • ${cat.children_count} sub` : ''}
                  </span>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-cream/60 border-t border-sand flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-espresso hover:bg-sand/60"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-sand shadow-2xl z-10">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-espresso">
                {editing ? 'Edit Category' : 'New Category'}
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

              <div>
                <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                  {t('parentCategoryLbl')}
                </label>
                <select
                  value={form.parent_id}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                >
                  <option value="">{t('mainCategoryOpt')}</option>
                  {mainCategories
                    .filter((c) => !editing || c.id !== editing.id)
                    .map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {loc(c, 'name')}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Category Name (EN) *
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
                    اسم القسم (AR)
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

              <div>
                <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                  Description (EN)
                </label>
                <textarea
                  rows={2}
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
                  rows={2}
                  dir="rtl"
                  value={form.description_ar}
                  onChange={(e) => setForm({ ...form, description_ar: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Image Path
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-cocoa mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sand bg-cream px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-sand text-sm font-semibold text-cocoa"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
