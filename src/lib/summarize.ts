import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * 記事を判定・要約する。
 * 「新機能発表」「Tips/使い方」以外は null を返す。
 */
export async function summarizeToJapanese(
  title: string,
  content: string
): Promise<string | null> {
  const text = content.replace(/<[^>]*>/g, "").slice(0, 2000);

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 256,
    messages: [
      {
        role: "system",
        content: `あなたはAIニュースのキュレーターです。
記事が以下のどちらかに該当する場合のみ日本語150字以内で要約してください。
- 新機能・新モデル・新サービスの発表・リリース
- AIツールの使い方・Tips・活用方法・ベストプラクティス

該当しない場合（意見記事・インタビュー・投資報道・企業買収など）は「SKIP」とだけ返してください。
要約する場合は前置きなしで本文のみ出力してください。`,
      },
      {
        role: "user",
        content: `タイトル: ${title}\n\n本文:\n${text}`,
      },
    ],
  });

  const output = response.choices[0]?.message?.content?.trim() ?? "";
  if (output === "SKIP" || output.startsWith("SKIP")) return null;
  return output.slice(0, 150);
}
