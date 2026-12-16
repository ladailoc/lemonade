"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Edit3, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  ApiError,
  deleteProductReview,
  fetchProductReviews,
  submitProductReview,
  updateProductReview,
} from "@/lib/api-client";
import { formatViDate } from "@/lib/formatters";
import type { ProductReviewItem, ProductReviewSummary } from "@/types/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function ProductReviewsSection({
  productSlug,
  initialSummary,
}: {
  productSlug: string;
  initialSummary?: ProductReviewSummary;
}) {
  const { user } = useAuth();
  const [summary, setSummary] = useState<ProductReviewSummary>(
    initialSummary ?? { avgRating: 0, totalReviews: 0 }
  );
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [editingOwn, setEditingOwn] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchProductReviews(productSlug, {
        rating: ratingFilter,
        pageSize: 12,
      });
      setReviews(res.items ?? []);
      if (res.summary) setSummary(res.summary);
    } catch {
      // Keep graceful UI
    } finally {
      setLoading(false);
    }
  }, [productSlug, ratingFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const ownReview = user ? reviews.find((r) => r.userId === user.id) : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormMsg(null);
    if (comment.trim().length < 5) {
      setFormMsg({ tone: "error", text: "Vui lòng nhập nội dung đánh giá tối thiểu 5 ký tự." });
      return;
    }
    setSubmitting(true);
    try {
      const res = editingOwn
        ? await updateProductReview(productSlug, {
            rating,
            title: title.trim() || undefined,
            comment: comment.trim(),
          })
        : await submitProductReview(productSlug, {
            rating,
            title: title.trim() || undefined,
            comment: comment.trim(),
          });
      setSummary(res.summary);
      setEditingOwn(false);
      setTitle("");
      setComment("");
      setFormMsg({
        tone: "success",
        text: editingOwn ? "Đã cập nhật đánh giá của bạn." : "Cảm ơn bạn đã gửi đánh giá xác thực!",
      });
      await loadReviews();
    } catch (err) {
      setFormMsg({
        tone: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Không thể gửi đánh giá lúc này.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOwn = async () => {
    setSubmitting(true);
    setFormMsg(null);
    try {
      const res = await deleteProductReview(productSlug);
      setSummary(res.summary);
      setEditingOwn(false);
      setFormMsg({ tone: "info", text: "Đã xóa đánh giá của bạn." });
      await loadReviews();
    } catch (err) {
      setFormMsg({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Không thể xóa đánh giá.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="product-reviews"
      aria-labelledby="reviews-heading"
      className="mt-14 pt-10 border-t border-[#E8D9C8] space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138]">
            Đánh giá từ khách hàng đã mua
          </p>
          <h2 id="reviews-heading" className="font-display text-3xl font-semibold text-[#362720] mt-1">
            Nhận xét sản phẩm ({summary.totalReviews})
          </h2>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-[#FAF1E4] border border-[#E8D9C8] px-4 py-2.5">
          <div className="flex items-center gap-1 text-[#C98064]">
            <Star className="w-5 h-5 fill-current" aria-hidden="true" />
            <span className="text-xl font-bold text-[#362720] tabular-nums">
              {summary.totalReviews > 0 ? summary.avgRating.toFixed(1) : "—"}
            </span>
          </div>
          <span className="text-xs text-[#5F4B41]">/ 5.0 sao</span>
        </div>
      </div>

      {/* Star Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {[undefined, 5, 4, 3, 2, 1].map((starVal) => {
          const active = ratingFilter === starVal;
          return (
            <button
              key={String(starVal ?? "all")}
              type="button"
              onClick={() => setRatingFilter(starVal)}
              className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold cursor-pointer ${
                active
                  ? "bg-[#362720] text-[#FFF8EF] border-[#362720]"
                  : "bg-[#FFFFFF] text-[#362720] border-[#E8D9C8] hover:bg-[#FAF1E4]"
              }`}
            >
              {starVal ? `${starVal} sao` : "Tất cả"}
            </button>
          );
        })}
      </div>

      {/* Review Form (Authenticated Users) */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 sm:p-6 space-y-4">
        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#5F4B41]">
              Chỉ thành viên đã mua và hoàn thành đơn hàng chứa sản phẩm này mới có thể viết đánh giá xác thực.
            </p>
            <Link
              href={`/login?redirect=${encodeURIComponent(`/products/${productSlug}`)}`}
              className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center shrink-0"
            >
              Đăng nhập để đánh giá
            </Link>
          </div>
        ) : ownReview && !editingOwn ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#362720]">
                Bạn đã gửi đánh giá {ownReview.rating} sao cho sản phẩm này.
              </p>
              <p className="text-xs text-[#5F4B41] mt-0.5 line-clamp-1">{ownReview.comment}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRating(ownReview.rating);
                  setTitle(ownReview.title ?? "");
                  setComment(ownReview.comment);
                  setEditingOwn(true);
                }}
                className="min-h-[40px] px-3.5 rounded-lg border border-[#362720] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chỉnh sửa</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteOwn}
                className="min-h-[40px] px-3.5 rounded-lg border border-[#A62B2B] text-[#A62B2B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Xóa</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#362720]">
                {editingOwn ? "Cập nhật đánh giá của bạn" : "Viết đánh giá sản phẩm"}
              </h3>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Chọn số sao">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} sao`}
                    aria-checked={rating === star}
                    role="radio"
                    className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#FAF1E4] cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? "text-[#C98064] fill-[#C98064]" : "text-[#D8C3AE]"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề ngắn (tùy chọn)"
              maxLength={120}
              className="w-full h-11 rounded-lg px-3.5 text-sm border border-[#D8C3AE] bg-[#FFF8EF]"
            />

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ trải nghiệm thực tế của bạn về chất lượng, độ bám màu, kết cấu sản phẩm..."
              maxLength={1000}
              className="w-full rounded-lg px-3.5 py-2.5 text-sm border border-[#D8C3AE] bg-[#FFF8EF]"
            />

            {formMsg ? <StatusBanner tone={formMsg.tone} message={formMsg.text} /> : null}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] disabled:opacity-50 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {submitting
                  ? "Đang gửi..."
                  : editingOwn
                    ? "Lưu cập nhật"
                    : "Gửi đánh giá xác thực"}
              </button>
              {editingOwn ? (
                <button
                  type="button"
                  onClick={() => setEditingOwn(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-[#D8C3AE] text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
              ) : null}
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#F3E6D6] animate-pulse" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF1E4] border border-[#E8D9C8] p-8 text-center">
          <p className="text-sm text-[#5F4B41]">
            Chưa có đánh giá thực tế nào cho sản phẩm này{ratingFilter ? ` ở mức ${ratingFilter} sao` : ""}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[#C98064]">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${
                        idx < rev.rating ? "fill-[#C98064] text-[#C98064]" : "text-[#E8D9C8]"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                {rev.isVerifiedPurchase ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EE] text-[#1E6B47] border border-[#A9D7BF] px-2.5 py-0.5 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>Đã mua hàng</span>
                  </span>
                ) : null}
              </div>

              {rev.title ? (
                <h4 className="font-semibold text-sm text-[#362720]">{rev.title}</h4>
              ) : null}
              <p className="text-sm text-[#5F4B41] leading-relaxed whitespace-pre-line">
                {rev.comment}
              </p>
              <p className="text-xs text-[#9A5138] pt-1">
                <strong className="text-[#362720]">{rev.authorName}</strong> •{" "}
                {formatViDate(rev.createdAt)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
