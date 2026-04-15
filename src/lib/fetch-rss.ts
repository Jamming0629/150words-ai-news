import Parser from "rss-parser";

export type RssItem = {
  title: string;
  url: string;
  source: string;
  publishedAt: Date;
  content: string;
};

const parser = new Parser({
  customFields: {
    item: ["content:encoded", "description"],
  },
});

export async function fetchRssFeed(
  feedUrl: string,
  sourceName: string
): Promise<RssItem[]> {
  try {
    const feed = await parser.parseURL(feedUrl);
    return feed.items
      .filter((item) => item.title && item.link)
      .map((item) => ({
        title: item.title!,
        url: item.link!,
        source: sourceName,
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        content:
          (item["content:encoded"] as string) ||
          item.content ||
          item.contentSnippet ||
          item.summary ||
          item.title ||
          "",
      }));
  } catch (error) {
    console.error(`Failed to fetch RSS from ${feedUrl}:`, error);
    return [];
  }
}
