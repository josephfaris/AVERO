import { Check, EyeOff, Search, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  apiRequest,
  cachedApiRequest,
  invalidateApiCache,
  peekApiCache,
  setApiCache,
} from '../../lib/api';

function buildReviewsUrl(status, search) {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  const qs = params.toString();
  return qs ? `/api/admin/reviews?${qs}` : '/api/admin/reviews';
}

export default function AdminReviewsPage() {
  const { t, loc } = useLanguage();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const reviewsUrl = buildReviewsUrl(status, debouncedSearch);

  const [reviews, setReviews] = useState(() => peekApiCache(reviewsUrl)?.data || []);
  const [loading, setLoading] = useState(() => !peekApiCache(reviewsUrl));
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const cached = peekApiCache(reviewsUrl);
    if (cached) {
      setReviews(cached.data || []);
      setLoading(false);
    } else if (reviews.length === 0) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    cachedApiRequest(reviewsUrl, { ttlMs: 30000 })
      .then((res) => {
        if (active) setReviews(res.data || []);
      })
      .catch(() => {
        if (active && !cached) setReviews([]);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reviewsUrl]);

  const handleToggleApprove = async (review) => {
    try {
      const updated = await apiRequest(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        body: { is_approved: !review.is_approved },
      });
      const nextList =
        status !== 'all'
          ? reviews.filter((r) => r.id !== review.id)
          : reviews.map((r) => (r.id === review.id ? updated : r));
      setReviews(nextList);
      const prevCached = peekApiCache(reviewsUrl);
      invalidateApiCache('/api/admin/reviews');
      if (prevCached) {
        setApiCache(reviewsUrl, { ...prevCached, data: nextList });
      }
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/home');
    } catch (err) {
      alert(err.message || 'Could not update review.');
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm(`Delete review by "${review.author_name}"?`)) return;
    try {
      await apiRequest(`/api/admin/reviews/${review.id}`, { method: 'DELETE' });
      const nextList = reviews.filter((r) => r.id !== review.id);
      setReviews(nextList);
      const prevCached = peekApiCache(reviewsUrl);
      invalidateApiCache('/api/admin/reviews');
      if (prevCached) {
        setApiCache(reviewsUrl, { ...prevCached, data: nextList });
      }
      invalidateApiCache('/api/admin/dashboard');
      invalidateApiCache('/api/home');
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-espresso">
          {t('reviewsAdminTitle')}
        </h1>
        <p className="text-sm text-cocoa mt-0.5">{t('reviewsAdminSub')}</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {['all', 'approved', 'hidden'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatus(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                status === tab
                  ? 'bg-espresso text-cream border-espresso'
                  : 'bg-white text-cocoa border-sand hover:border-espresso/40'
              }`}
            >
              {tab === 'hidden' ? 'pending / hidden' : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-cocoa/60 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search author, product, comment..."
            className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-sand bg-white text-sm text-espresso"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-sand overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream text-xs uppercase text-cocoa">
              <tr>
                <th className="px-4 py-3.5">Author</th>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Rating &amp; Review</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-sand/70 transition-opacity ${refreshing ? 'opacity-60' : ''}`}>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-cocoa">
                    Loading reviews...
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-cocoa">
                    No matching reviews found.
                  </td>
                </tr>
              ) : (
                reviews.map((r) => (
                  <tr key={r.id} className="hover:bg-cream/40 align-top">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-espresso">{r.author_name}</div>
                      <div className="text-xs text-cocoa">{r.author_city || 'Egypt'}</div>
                      {r.is_verified_purchase && (
                        <span className="inline-block mt-1 text-[10px] font-semibold text-sage bg-sage/10 px-2 py-0.5 rounded-full">
                          Verified Purchase
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-espresso max-w-[180px]">
                      {r.product ? loc(r.product, 'name') : 'Deleted product'}
                    </td>
                    <td className="px-4 py-3.5 max-w-md">
                      <div className="flex items-center gap-0.5 text-amber-400 mb-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${s <= r.rating ? 'fill-current' : 'text-sand'}`}
                          />
                        ))}
                      </div>
                      {r.title && (
                        <div className="font-semibold text-xs text-espresso">{r.title}</div>
                      )}
                      <p className="text-xs text-cocoa leading-relaxed">{r.comment}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          r.is_approved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.is_approved ? 'Approved' : 'Pending / Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleApprove(r)}
                          className="p-2 rounded-lg text-cocoa hover:bg-sand/60 hover:text-espresso"
                          title={r.is_approved ? 'Hide review' : 'Approve review'}
                        >
                          {r.is_approved ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Check className="w-4 h-4 text-sage" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="p-2 rounded-lg text-cocoa hover:bg-red-50 hover:text-red-600"
                          title="Delete review"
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
    </div>
  );
}
