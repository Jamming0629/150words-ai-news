"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Article } from "@/generated/prisma";
import ArticleCard from "./ArticleCard";

const PAGE_SIZE = 20;
const PULL_THRESHOLD = 72; // px

interface FeedProps {
  initialArticles: Article[];
  initialHasMore: boolean;
}

export default function Feed({ initialArticles, initialHasMore }: FeedProps) {
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const isPulling = useRef(false);

  // 初期表示時に常にRSS取得を実行
  useEffect(() => {
    doRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 無限スクロール
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetch(`/api/articles?page=${nextPage}&limit=${PAGE_SIZE}`);
      const data = await res.json();
      setArticles((prev) => {
        const ids = new Set(prev.map((a) => a.id));
        const newOnes = (data.articles as Article[]).filter((a) => !ids.has(a.id));
        return [...prev, ...newOnes];
      });
      setPage(nextPage);
      setHasMore(nextPage < data.pagination.pages);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  async function doRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/fetch-news", { method: "POST" });
      const data = await res.json();
      if (!res.ok && data.results?.errorMessage) {
        setErrorMsg(data.results.errorMessage);
        return;
      }
      const latest = await fetch(`/api/articles?page=1&limit=${PAGE_SIZE}`);
      const latestData = await latest.json();
      setArticles(latestData.articles);
      setPage(1);
      setHasMore(latestData.pagination.pages > 1);
    } finally {
      setRefreshing(false);
    }
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartY.current = e.touches[0].clientY;
    isPulling.current = window.scrollY === 0;
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!isPulling.current || refreshing) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta > 0) {
      setPullDistance(Math.min(delta * 0.5, PULL_THRESHOLD + 20));
    }
  }

  function onTouchEnd() {
    if (pullDistance >= PULL_THRESHOLD) doRefresh();
    setPullDistance(0);
    isPulling.current = false;
  }

  const pullProgress = Math.min(pullDistance / PULL_THRESHOLD, 1);
  const showPullIndicator = pullDistance > 8 || refreshing;

  return (
    <>
      {/* ヘッダー */}
      <header className="sticky top-0 z-10 bg-black/80 backdrop-blur-md border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">
            150words <span className="text-sky-400">AI NEWS</span>
          </h1>
          <p className="text-xs text-gray-500">
            {refreshing ? "最新ニュースを取得中..." : "引っ張って更新 · スクロールで続きを読む"}
          </p>
        </div>
        {refreshing && (
          <span className="inline-block w-4 h-4 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
        )}
      </header>

      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Pull to Refresh インジケーター */}
        <div
          className="flex items-center justify-center overflow-hidden transition-all duration-200"
          style={{ height: refreshing && pullDistance === 0 ? 0 : pullDistance > 0 ? pullDistance : 0 }}
        >
          {showPullIndicator && pullDistance > 0 && (
            <div
              className="flex items-center gap-2 text-sky-400 text-sm"
              style={{ opacity: pullProgress }}
            >
              {pullProgress >= 1 ? (
                <><span>↑</span><span>離して更新</span></>
              ) : (
                <><span>↓</span><span>引っ張って更新</span></>
              )}
            </div>
          )}
        </div>

        {/* エラー表示 */}
        {errorMsg && (
          <div className="mx-4 my-2 px-3 py-2 bg-red-900/40 border border-red-700 rounded-lg text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* 記事リスト */}
        {articles.length === 0 ? (
          <div className="text-center py-24 text-gray-500 px-4">
            <p className="text-5xl mb-4">📡</p>
            <p className="font-bold text-gray-300">
              {refreshing ? "ニュースを取得しています..." : "記事がありません"}
            </p>
            {refreshing && <p className="text-sm mt-2">しばらくお待ちください</p>}
          </div>
        ) : (
          articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))
        )}

        {/* 無限スクロール センチネル */}
        <div ref={sentinelRef} className="h-1" />

        {loadingMore && (
          <div className="flex justify-center py-6">
            <span className="inline-block w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!hasMore && articles.length > 0 && (
          <div className="py-8 text-center text-xs text-gray-600 border-t border-gray-800">
            {articles.length}件すべて表示しました
          </div>
        )}
      </div>
    </>
  );
}
