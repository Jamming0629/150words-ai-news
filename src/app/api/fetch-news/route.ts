import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchRssFeed, RssItem } from "@/lib/fetch-rss";
import { summarizeToJapanese } from "@/lib/summarize";
import { RSS_SOURCES } from "@/lib/rss-sources";
import { fetchOgImage } from "@/lib/fetch-ogp";

const ITEMS_PER_SOURCE = 20;
const CONCURRENCY = 10;

// AI呼び出し前の簡易フィルタ（明らかに対象外のものを除外）
const SKIP_PATTERNS = [
  /\$\d+\s*[mb]illion/i,        // 資金調達金額
  /raises?\s+\$\d+/i,           // 資金調達
  /\bIPO\b/i,                    // IPO
  /acqui(?:res?|sition)/i,       // 買収
  /laid?\s*off|layoff/i,         // レイオフ
  /interview\s+with/i,           // インタビュー
  /\bCEO\b.{0,20}\bsays?\b/i,   // CEO発言
  /opinion:/i,                   // 意見記事
];

function shouldSkipByTitle(title: string): boolean {
  return SKIP_PATTERNS.some((re) => re.test(title));
}

// OGPを非同期でDB更新（fire-and-forget）
function updateOgImageAsync(url: string): void {
  fetchOgImage(url)
    .then((ogImage) => {
      if (ogImage) {
        return prisma.article.update({
          where: { url },
          data: { ogImage },
        });
      }
    })
    .catch(() => {});
}

async function processItem(
  item: RssItem,
  results: { added: number; filtered: number; errors: number; errorMessage: string }
): Promise<void> {
  // 事前フィルタ
  if (shouldSkipByTitle(item.title)) {
    results.filtered++;
    return;
  }

  try {
    const summary = await summarizeToJapanese(item.title, item.content);

    if (summary === null) {
      results.filtered++;
      return;
    }

    // OGPを待たずに記事を保存
    await prisma.article.upsert({
      where: { url: item.url },
      update: {},
      create: {
        title: item.title,
        url: item.url,
        source: item.source,
        summary,
        publishedAt: item.publishedAt,
      },
    });
    results.added++;

    // OGPはバックグラウンドで取得・更新
    updateOgImageAsync(item.url);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`Failed: ${item.title}`, msg);
    results.errors++;
    if (msg.includes("401") || msg.includes("Incorrect API key") || msg.includes("authentication_error")) {
      results.errorMessage = "OPENAI_API_KEY が無効です。.env を確認してください。";
      throw new Error("AUTH_ERROR");
    }
  }
}

async function runConcurrent<T>(
  items: T[],
  fn: (item: T) => Promise<void>,
  concurrency: number
): Promise<void> {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const item = items[idx++];
      await fn(item);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
}

export async function POST(_req: NextRequest) {
  const results = { added: 0, filtered: 0, errors: 0, errorMessage: "" };

  // 全ソースから並列でRSS取得
  const feedResults = await Promise.all(
    RSS_SOURCES.map((s) => fetchRssFeed(s.url, s.name))
  );
  const allItems = feedResults.flat();

  // 既存URLをメモリで重複チェック
  const existingUrls = new Set(
    (await prisma.article.findMany({ select: { url: true } })).map((a) => a.url)
  );

  const newItems = allItems
    .filter((item) => !existingUrls.has(item.url))
    .slice(0, ITEMS_PER_SOURCE * RSS_SOURCES.length);

  try {
    await runConcurrent(newItems, (item) => processItem(item, results), CONCURRENCY);
  } catch (e) {
    if (e instanceof Error && e.message === "AUTH_ERROR") {
      return NextResponse.json({ ok: false, results }, { status: 500 });
    }
  }

  console.log(`fetch-news: added=${results.added}, filtered=${results.filtered}, errors=${results.errors}`);
  return NextResponse.json({ ok: true, results });
}

export async function GET() {
  const count = await prisma.article.count();
  return NextResponse.json({ articleCount: count });
}
