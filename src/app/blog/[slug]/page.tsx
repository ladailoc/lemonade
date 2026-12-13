import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ApiError, fetchBlogBySlug } from "@/lib/api-client";
import { formatViDate } from "@/lib/formatters";
import type { BlogPostDetail } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { StatusBanner } from "@/components/ui/StatusBanner";

export const dynamic = "force-dynamic";

function extractPost(res: { post: BlogPostDetail } | BlogPostDetail): BlogPostDetail {
  return "post" in res ? res.post : res;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetchBlogBySlug(slug);
    const post = extractPost(res);
    return {
      title: post.title,
      description: post.excerpt,
    };
  } catch {
    return { title: "Bài viết Blog" };
  }
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let post: BlogPostDetail;
  try {
    const res = await fetchBlogBySlug(slug);
    post = extractPost(res);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <StatusBanner
          tone="error"
          message={
            err instanceof ApiError
              ? err.message
              : "Không thể tải bài viết lúc này. Vui lòng thử lại sau."
          }
        />
      </div>
    );
  }

  return (
    <article className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5F4B41] hover:text-[#9A5138] mb-6"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Quay lại Blog làm đẹp</span>
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#9A5138]">
            <span className="uppercase tracking-wider">{post.category}</span>
            <span aria-hidden="true">•</span>
            <time dateTime={post.publishedAt} className="text-[#5F4B41] font-normal">
              {formatViDate(post.publishedAt)}
            </time>
            {post.authorName ? (
              <>
                <span aria-hidden="true">•</span>
                <span className="text-[#5F4B41] font-normal">{post.authorName}</span>
              </>
            ) : null}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#362720] leading-tight">
            {post.title}
          </h1>

          <p className="text-base sm:text-lg text-[#5F4B41] leading-relaxed prose-measure">
            {post.excerpt}
          </p>
        </header>

        <div className="mt-8 aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8]">
          <EditorialImage
            src={post.coverImageUrl || "/images/blog/blog-1.png"}
            alt={post.title}
            loading="eager"
            width={900}
            height={675}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="mt-8 prose-measure space-y-5 text-base text-[#362720] leading-[1.75] whitespace-pre-line">
          {post.content}
        </div>

        <div className="mt-12 pt-8 border-t border-[#E8D9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            href="/blog"
            className="text-sm font-semibold text-[#362720] hover:text-[#9A5138] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Xem thêm bài viết khác</span>
          </Link>
          <Link
            href="/products"
            className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <span>Khám phá sản phẩm LEMONADE.</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
