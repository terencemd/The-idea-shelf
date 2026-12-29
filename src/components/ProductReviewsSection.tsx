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
import type { LicensedProductId, ProductEntitlement, ProductReview } from '../lib/types';

interface ProductReviewsSectionProps {
  productId: LicensedProductId;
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
    <section className="mt-12 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111827] dark:text-[#FAFAFA]">
            Reviews
          </h2>
          <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
            Feedback from people using {productName}. Verified buyers are badged from active licenses.
          </p>
        </div>
        {averageRating && (
          <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            <Star className="h-4 w-4 fill-[#111827] text-[#111827] dark:fill-[#FAFAFA] dark:text-[#FAFAFA]" />
            <span className="font-mono tabular-nums">{averageRating}</span>
            <span className="text-[12px] font-normal text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
              ({reviews.length} review{reviews.length === 1 ? '' : 's'})
            </span>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Review Form */}
        <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 lg:col-span-5 dark:border-[#27272A] dark:bg-[#18181B]">
          <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">Leave a review</h3>
          {!user ? (
            <div className="mt-3 space-y-3">
              <p className="text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                Sign in with Google to rate and review {productName}. One editable review per account.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="h-10 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                Sign in to Review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              <div>
                <p className="mb-1 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Your rating</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="rounded-[4px] p-1 hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                    >
                      <Star
                        className={`h-5 w-5 ${n <= rating ? 'fill-[#111827] text-[#111827] dark:fill-[#FAFAFA] dark:text-[#FAFAFA]' : 'text-[#E5E7EB] dark:text-[#27272A]'}`}
                      />
                    </button>
                  ))}
                  {hasLicense && (
                    <span className="ml-auto inline-flex items-center gap-1 rounded-[4px] bg-[#EAF9F1] px-2 py-0.5 text-[11px] font-semibold text-[#1A6A49] dark:bg-[#1E312A] dark:text-[#A9EBC9]">
                      <ShieldCheck className="h-3 w-3" />
                      Verified buyer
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
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
              />
              <input
                maxLength={100}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="Role or business (optional)"
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
              />
              <input
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short headline (optional)"
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
              />
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={`Share how you use ${productName}…`}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
              />
              {errorMsg && <p className="text-[12px] text-[#B03931] dark:text-[#FFA39D]">{errorMsg}</p>}
              {statusMsg && <p className="text-[12px] text-accent-ink dark:text-[#FAFAFA]">{statusMsg}</p>}
              <button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                {busy ? 'Publishing…' : reviews.some((r) => r.userId === user.uid) ? 'Update My Review' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <p className="text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#E5E7EB] p-8 text-center text-[13px] text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]">
              No reviews yet for {productName}.
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${n <= rev.rating ? 'fill-[#111827] text-[#111827] dark:fill-[#FAFAFA] dark:text-[#FAFAFA]' : 'text-[#E5E7EB] dark:text-[#27272A]'}`}
                      />
                    ))}
                    {rev.verifiedBuyer && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-[4px] bg-[#EAF9F1] px-2 py-0.5 text-[11px] font-semibold text-[#1A6A49] dark:bg-[#1E312A] dark:text-[#A9EBC9]">
                        <ShieldCheck className="h-3 w-3" />
                        Verified buyer
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                      {rev.updatedAt ? new Date(rev.updatedAt).toLocaleDateString() : ''}
                    </span>
                    {(isAdmin || (user && user.uid === rev.userId)) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        aria-label="Delete review"
                        className="rounded-[4px] p-1 text-[#6B7280] hover:text-[#B03931] dark:text-[#A1A1AA]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {rev.title && <h4 className="mt-2 text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{rev.title}</h4>}
                <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-[1.6] text-[#6B7280] dark:text-[#A1A1AA]">
                  {rev.comment}
                </p>
                <p className="mt-3 text-[12px] font-medium text-[#111827] dark:text-[#FAFAFA]">
                  {rev.authorName}
                  {rev.authorRole && <span className="font-normal text-[#6B7280] dark:text-[#A1A1AA]"> · {rev.authorRole}</span>}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
