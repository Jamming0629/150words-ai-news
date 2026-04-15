export async function fetchOgImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AINewsBot/1.0)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;

    const html = await res.text();

    // og:image を抽出
    const match =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);

    if (!match) return null;

    const imageUrl = match[1];
    // 相対URLを絶対URLに変換
    if (imageUrl.startsWith("http")) return imageUrl;
    const base = new URL(url);
    return new URL(imageUrl, base.origin).toString();
  } catch {
    return null;
  }
}
