"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface FetchButtonProps {
  initialCount: number;
}

export default function FetchButton({ initialCount }: FetchButtonProps) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // 記事がない場合はページ表示時に自動取得
  useEffect(() => {
    if (initialCount === 0) {
      handleFetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFetch() {
    setLoading(true);
    setAdded(null);
    setError(null);
    try {
      const res = await fetch("/api/fetch-news", { method: "POST" });
      const data = await res.json();
      if (!res.ok && data.results?.errorMessage) {
        setError(data.results.errorMessage);
      } else if (data.results) {
        setAdded(data.results.added);
        if (data.results.added > 0) router.refresh();
      }
    } catch {
      setError("通信エラーが発生しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3">
        {added !== null && added > 0 && (
          <span className="text-xs text-sky-400">+{added}件</span>
        )}
        <button
          onClick={handleFetch}
          disabled={loading}
          className="flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-bold px-4 py-1.5 rounded-full transition-colors"
        >
          {loading ? (
            <>
              <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              取得中
            </>
          ) : (
            "更新"
          )}
        </button>
      </div>
      {error && (
        <p className="text-xs text-red-400 max-w-[200px] text-right">{error}</p>
      )}
    </div>
  );
}
