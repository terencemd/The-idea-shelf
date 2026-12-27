import { useEffect, useState } from 'react';
import { ShieldCheck, Star, Trash2 } from 'lucide-react';
import {
  ADMIN_EMAIL,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  setDoc,
  where,
  type User,
} from '../lib/firebase';
import type { ProductEntitlement, ProductReview } from '../lib/types';

interface ProductReviewsSectionProps {
  productId: 'shiftcraft' | 'rentfolio';
  productName: string;
  user: User | null;
  onSignIn: () => void;
}

export function ProductReviewsSection({ productId, productName, user, onSignIn }: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLicense, setHasLicense] = useState(false);

  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'productReviews'), where('productId', '==', productId), limit(50));
      const snap = await getDocs(q);
      const rows: ProductReview[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProductReview, 'id'>),
      }));
      rows.sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
      setReviews(rows);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [productId]);

  useEffect(() => {
    if (!user) {
      setHasLicense(false);
      return;
    }
    setAuthorName((prev) => prev || user.displayName || '');
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${productId}`))
      .then((snap) => {
        const data = snap.exists() ? (snap.data() as ProductEntitlement) : null;
        setHasLicense(Boolean(data && data.status === 'active'));
      })
      .catch(() => setHasLicense(false));
  }, [user, productId]);

  // Pre-fill existing review if the user already reviewed this product
  useEffect(() => {
    if (!user) return;
    const mine = reviews.find((r) => r.userId === user.uid);
    if (mine) {
      setRating(mine.rating);
      setAuthorName(mine.authorName);
      setAuthorRole(mine.authorRole || '');
      setTitle(mine.title || '');
      setComment(mine.comment);
    }
  }, [user, reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    if (!user) {
      setErrorMsg('Please sign in with Google to submit a review.');
      return;
    }
    if (!user.emailVerified) {
      setErrorMsg('A verified email address is required to post a review.');
      return;
    }
    const cleanName = authorName.trim().slice(0, 100);
    const cleanComment = comment.trim().slice(0, 2000);
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanComment.length < 10) {
      setErrorMsg('Please share a few words about your experience (at least 10 characters).');
      return;
    }

    setBusy(true);
    const reviewId = `${productId}_${user.uid}`;
    const existing = reviews.find((r) => r.id === reviewId);
    const now = new Date().toISOString();

    try {
      const payload: Record<string, unknown> = {
        productId,
        userId: user.uid,
        authorName: cleanName,
        rating,
        comment: cleanComment,
        verifiedBuyer: hasLicense,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      if (authorRole.trim()) payload.authorRole = authorRole.trim().slice(0, 100);
      if (title.trim()) payload.title = title.trim().slice(0, 120);

      await setDoc(doc(db, 'productReviews', reviewId), payload);
      setStatusMsg(existing ? 'Your review has been updated.' : 'Thank you! Your review has been published.');
      await loadReviews();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `productReviews/${reviewId}`);
      } catch {
        setErrorMsg('Could not save your review right now. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await deleteDoc(doc(db, 'productReviews', reviewId));
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setStatusMsg('Review deleted.');
    } catch {
      setErrorMsg('Could not delete review.');
    }
  };

  const averageRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
    : null;

  return (
    <section className="mt-12 border-t border-[#E4DAC7] dark:border-slate-800 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white">
            Customer Reviews
          </h2>
          <p className="mt-1 text-xs text-[#5F6878] dark:text-slate-400">
            Real feedback from people using {productName}. Verified buyers are automatically badged based on active licenses.
          </p>
        </div>
        {averageRating && (
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#17243B] dark:text-white">
            <Star className="h-4 w-4 fill-[#E9A84A] text-[#E9A84A]" />
            <span className="font-mono tabular-nums">{averageRating}</span>
            <span className="text-xs font-normal text-[#5F6878]">({reviews.length} review{reviews.length === 1 ? '' : 's'})</span>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Review Form */}
        <div className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">Leave a Review</h3>
          {!user ? (
            <div className="mt-3 space-y-3">
              <p className="text-xs leading-relaxed text-[#5F6878] dark:text-slate-400">
                Sign in with Google to rate and review {productName}. Each account can post and update one review per product.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white"
              >
                Sign in to Review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              <div>
                <p className="mb-1 text-[11px] font-medium text-[#5F6878]">Your Rating</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Star
                        className={`h-5 w-5 ${n <= rating ? 'fill-[#E9A84A] text-[#E9A84A]' : 'text-[#C8BDA8] dark:text-slate-600'}`}
                      />
                    </button>
                  ))}
                  {hasLicense && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#147D78]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Buyer
                    </span>
                  )}
                </div>
              </div>
              <input
                required
                maxLength={100}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name *"
                className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-xs"
              />
              <input
                maxLength={100}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="Role or business (optional, e.g. Clinic Manager)"
                className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-xs"
              />
              <input
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short headline (optional)"
                className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={`Share how you use ${productName} and what could be improved…`}
                className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-xs"
              />
              {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>}
              {statusMsg && <p className="text-xs text-[#147D78]">{statusMsg}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
              >
                {busy ? 'Publishing…' : reviews.some((r) => r.userId === user.uid) ? 'Update My Review' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <p className="text-xs text-[#5F6878]">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8CCB7] dark:border-slate-700 bg-[#FCF8EF]/50 dark:bg-[#131C2D]/50 p-6 text-sm text-[#5F6878] dark:text-slate-400">
              No reviews yet for {productName}. Be the first to share your honest experience after trying or using it.
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${n <= rev.rating ? 'fill-[#E9A84A] text-[#E9A84A]' : 'text-[#E4DAC7] dark:text-slate-700'}`}
                      />
                    ))}
                    {rev.verifiedBuyer && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#147D78]">
                        <ShieldCheck className="h-3 w-3" />
                        Verified Buyer
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#5F6878]">
                      {rev.updatedAt ? new Date(rev.updatedAt).toLocaleDateString() : ''}
                    </span>
                    {(isAdmin || (user && user.uid === rev.userId)) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        aria-label="Delete review"
                        className="rounded p-1 text-[#5F6878] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {rev.title && <h4 className="mt-2 text-sm font-semibold text-[#17243B] dark:text-white">{rev.title}</h4>}
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#475467] dark:text-slate-300">
                  {rev.comment}
                </p>
                <p className="mt-3 text-xs font-medium text-[#17243B] dark:text-white">
                  {rev.authorName}
                  {rev.authorRole && <span className="font-normal text-[#5F6878]"> · {rev.authorRole}</span>}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
