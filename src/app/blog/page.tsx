import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { ApiError, fetchBlogPosts } from "@/lib/api-client";
import { formatViDate } from "@/lib/formatters";
import type { BlogPostSummary } from "@/types/api";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { StatusBanner } from "@/components/ui/StatusBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog làm đẹp",
  description: "Góc chia sẻ mẹo trang điểm, chăm sóc sắc đẹp hằng ngày cùng LEMONADE.",
};

export default async function BlogListPage() {
  let posts: BlogPostSummary[] = [];
  let error: string | null = null;

  try {
    const res = await fetchBlogPosts(1, 20);
    posts = res.items;
  } catch (err) {
    error =
      err instanceof ApiError
        ? err.message
        : "Chưa thể tải bài viết blog từ máy chủ lúc này.";
  }

  const featured = posts[0];
  const rest = posts.slice(1);

  return (
    <div className="bg-[#FFF8EF] text-[#362720] py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="pb-8 border-b border-[#E8D9C8]">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5138] mb-2">
            Tạp chí làm đẹp
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#362720]">
            Blog LEMONADE.
          </h1>
          <p className="text-base text-[#5F4B41] mt-2 max-w-[56ch]">
            Bí quyết chọn màu son, giữ lớp nền ráo mịn và gợi ý trang điểm tự nhiên cho nhịp sống mỗi ngày.
          </p>
        </div>

        {error ? (
          <div className="mt-8">
            <StatusBanner tone="error" message={error} />
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-8">
            <StatusBanner tone="info" message="Hiện chưa có bài viết nào được xuất bản." />
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {featured ? (
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-hidden p-5 sm:p-8 shadow-[0_2px_8px_rgba(54,39,32,0.06)]">
                <Link
                  href={`/blog/${featured.slug}`}
                  className="lg:col-span-6 aspect-[16/10] rounded-xl overflow-hidden bg-[#FAF1E4] block"
                >
                  <EditorialImage
                    src={featured.coverImageUrl || "/images/blog/blog-1.png"}
                    alt={featured.title}
                    width={720}
                    height={450}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center gap-3 text-xs font-semibold text-[#9A5138]">
                    <span className="uppercase tracking-wider">{featured.category}</span>
                    <span aria-hidden="true">•</span>
                    <time dateTime={featured.publishedAt} className="text-[#5F4B41] font-normal">
                      {formatViDate(featured.publishedAt)}
                    </time>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]">
                    <Link
                      href={`/blog/${featured.slug}`}
                      className="hover:text-[#9A5138] transition-colors"
                    >
                      {featured.title}
                    </Link>
                  </h2>
                  <p className="text-sm sm:text-base text-[#5F4B41] leading-relaxed prose-measure">
                    {featured.excerpt}
                  </p>
                  <Link
                    href={`/blog/${featured.slug}`}
                    className="min-h-[44px] px-5 rounded-lg bg-[#362720] text-[#FFF8EF] hover:bg-[#4A362C] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Đọc bài viết</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ) : null}

            {rest.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {rest.map((post, idx) => (
                  <article
                    key={post.id}
                    className="rounded-2xl bg-[#FFFFFF] border border-[#E8D9C8] overflow-hidden flex flex-col hover-lift shadow-[0_2px_8px_rgba(54,39,32,0.06)]"
                  >
                    <Link
                      href={`/blog/${post.slug}`}
                      className="aspect-[4/3] w-full overflow-hidden bg-[#FAF1E4] block"
                    >
                      <EditorialImage
                        src={post.coverImageUrl || `/images/blog/blog-${((idx + 1) % 4) + 1}.png`}
                        alt={post.title}
                        width={600}
                        height={450}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#9A5138]">
                        <span className="uppercase tracking-wider">{post.category}</span>
                        <span aria-hidden="true">•</span>
                        <time dateTime={post.publishedAt} className="text-[#5F4B41] font-normal">
                          {formatViDate(post.publishedAt)}
                        </time>
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#362720] mt-2 line-clamp-2">
                        <Link
                          href={`/blog/${post.slug}`}
                          className="hover:text-[#9A5138] transition-colors"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-[#5F4B41] mt-2 line-clamp-3 leading-relaxed flex-1">
                        {post.excerpt}
                      </p>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138]"
                      >
                        <span>Đọc tiếp</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
