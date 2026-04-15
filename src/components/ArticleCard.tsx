"use client";

import Image from "next/image";
import { Article } from "@/generated/prisma";

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}秒前`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}分前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}時間前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}日前`;
  return new Intl.DateTimeFormat("ja-JP", { month: "short", day: "numeric" }).format(new Date(date));
}

const SOURCE_META: Record<string, { handle: string; color: string; initial: string }> = {
  "Google AI Blog":             { handle: "GoogleAI",    color: "bg-blue-500",   initial: "G" },
  "MIT Technology Review - AI": { handle: "MITTechRev",  color: "bg-red-500",    initial: "M" },
  "VentureBeat AI":             { handle: "VentureBeat", color: "bg-orange-500", initial: "V" },
  "The Verge - AI":             { handle: "TheVerge",    color: "bg-purple-500", initial: "V" },
  "TechCrunch AI":              { handle: "TechCrunch",  color: "bg-green-500",  initial: "T" },
};

export default function ArticleCard({ article }: { article: Article }) {
  const meta = SOURCE_META[article.source] ?? {
    handle: article.source.replace(/\s/g, ""),
    color: "bg-gray-500",
    initial: article.source[0],
  };

  return (
    <article className="px-4 py-3 border-b border-gray-800 hover:bg-white/[0.02] transition-colors">
      <div className="flex gap-3">
        {/* アバター */}
        <div className={`shrink-0 w-10 h-10 rounded-full ${meta.color} flex items-center justify-center text-white font-bold text-sm`}>
          {meta.initial}
        </div>

        <div className="flex-1 min-w-0">
          {/* ヘッダー行 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-sm text-gray-100">{article.source}</span>
            <span className="text-gray-500 text-sm">@{meta.handle}</span>
            <span className="text-gray-500 text-sm">·</span>
            <span className="text-gray-500 text-sm shrink-0">{timeAgo(article.publishedAt)}</span>
            {article.isNew && (
              <span className="ml-auto text-xs bg-sky-500/20 text-sky-400 border border-sky-500/30 px-1.5 py-0.5 rounded-full">
                NEW
              </span>
            )}
          </div>

          {/* 本文 (150字要約) */}
          <p className="mt-1 text-sm text-gray-100 leading-relaxed whitespace-pre-line">
            {article.summary}
          </p>

          {/* OGPカード */}
          {article.ogImage && (
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block rounded-2xl border border-gray-700 overflow-hidden hover:border-gray-500 transition-colors"
            >
              <div className="relative w-full aspect-[1.91/1] bg-gray-800">
                <Image
                  src={article.ogImage}
                  alt={article.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="px-3 py-2 bg-gray-900">
                <p className="text-xs text-gray-400 truncate">{new URL(article.url).hostname}</p>
                <p className="text-sm text-gray-200 font-medium leading-snug mt-0.5 line-clamp-2">
                  {article.title}
                </p>
              </div>
            </a>
          )}

          {/* OGPなし時のシンプルなリンク */}
          {!article.ogImage && (
            <div className="mt-2 flex items-center justify-between">
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sky-500 hover:text-sky-400 hover:underline truncate"
              >
                {article.title}
              </a>
              <span className="text-xs text-gray-600 shrink-0 ml-2">{article.summary.length}字</span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
