import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BlogPostSummary } from "@/types/api";
import { formatViDate } from "@/lib/formatters";
import { RevealSection } from "@/components/ui/RevealSection";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { StatusBanner } from "@/components/ui/StatusBanner";

function getBlogImageFallback(post: BlogPostSummary, index: number): string {
  if (post.coverImageUrl) return post.coverImageUrl;
  return `/images/blog/blog-${(index % 4) + 1}.png`;
}

export function BeautyJournalSection({
  posts,
  error,
}: {
  posts: BlogPostSummary[];
  error?: string | null;
}) {
  const lead = posts[0];
  const secondary = posts.slice(1, 3);

  return (
    <RevealSection
      id="sec-beauty-journal"
      aria-labelledby="journal-heading"
      className="bg-[#FFFFFF] text-[#362720] py-12 sm:py-16 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5138] mb-2">
              Tạp chí làm đẹp
            </p>
            <h2
              id="journal-heading"
              className="font-display text-3xl sm:text-4xl font-semibold text-[#362720]"
            >
              Góc chia sẻ cùng LEMONADE.
            </h2>
          </div>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#362720] hover:text-[#9A5138] transition-colors whitespace-nowrap"
          >
            <span>Xem tất cả bài viết</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <StatusBanner tone="warning" message={error} />
        ) : posts.length === 0 ? (
          <StatusBanner tone="info" message="Chưa có bài viết blog nào được xuất bản." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Lead Article */}
            {lead ? (
              <article className="lg:col-span-7 group flex flex-col">
                <Link
                  href={`/blog/${lead.slug}`}
                  className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] block"
                >
                  <EditorialImage
                    src={getBlogImageFallback(lead, 0)}
                    alt={lead.title}
                    width={800}
                    height={500}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="mt-4 flex items-center gap-3 text-xs font-semibold text-[#9A5138]">
                  <span className="uppercase tracking-wider">{lead.category}</span>
                  <span aria-hidden="true">•</span>
                  <time dateTime={lead.publishedAt} className="text-[#5F4B41] font-normal">
                    {formatViDate(lead.publishedAt)}
                  </time>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#362720] mt-2">
                  <Link href={`/blog/${lead.slug}`} className="hover:text-[#9A5138] transition-colors">
                    {lead.title}
                  </Link>
                </h3>
                <p className="text-sm sm:text-base text-[#5F4B41] mt-2 line-clamp-3 leading-relaxed prose-measure">
                  {lead.excerpt}
                </p>
              </article>
            ) : null}

            {/* Right 2 Compact Horizontal Articles */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {secondary.map((post, idx) => (
                <article
                  key={post.id}
                  className="group flex gap-4 pb-6 border-b border-[#E8D9C8] last:border-b-0 last:pb-0"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-[#FAF1E4] border border-[#E8D9C8] shrink-0 block"
                  >
                    <EditorialImage
                      src={getBlogImageFallback(post, idx + 1)}
                      alt={post.title}
                      width={160}
                      height={160}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#9A5138]">
                      {post.category}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#362720] mt-1 line-clamp-2">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-[#9A5138] transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#5F4B41] mt-1.5 line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </RevealSection>
  );
}
