import { prisma } from "@/lib/prisma";
import Feed from "@/components/Feed";
import { Article } from "@/generated/prisma";

export const revalidate = 0;

const PAGE_SIZE = 20;

async function getInitialArticles(): Promise<{ articles: Article[]; hasMore: boolean }> {
  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      orderBy: { publishedAt: "desc" },
      take: PAGE_SIZE,
    }),
    prisma.article.count(),
  ]);
  return { articles, hasMore: total > PAGE_SIZE };
}

export default async function Home() {
  const { articles, hasMore } = await getInitialArticles();

  return (
    <div className="min-h-screen bg-black text-gray-100">
      <div className="max-w-[600px] mx-auto border-x border-gray-800 min-h-screen">
        <Feed initialArticles={articles} initialHasMore={hasMore} />
      </div>
    </div>
  );
}
