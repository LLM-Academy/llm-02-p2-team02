import { callService, UserError } from "./errors.ts";

type Options = { key?: string; terms?: string[]; baseUrl?: string };
type Word = { word?: string; punctuated_word?: string; confidence?: number };

/** 녹음을 글로 바꿔요. unsure 는 잘 안 들린 낱말이에요. */
export async function transcribe(audio: ArrayBuffer, contentType: string, { key, terms = [], baseUrl }: Options) {
  if (!key) throw new UserError("Deepgram 키가 없어요. .env.local에 DEEPGRAM_API_KEY를 넣어 주세요.", 503);
  if (!audio.byteLength) throw new UserError("녹음된 소리가 없어요. 다시 녹음해 주세요.", 400);

  const query = new URLSearchParams({ model: "nova-3", language: "ko", smart_format: "true" });
  for (const t of terms) query.append("keyterm", t);

  const res = await callService("Deepgram", `${baseUrl ?? "https://api.deepgram.com"}/v1/listen?${query}`, {
    method: "POST",
    headers: { Authorization: `Token ${key}`, "Content-Type": contentType },
    body: audio,
  });
  const best = (await res.json())?.results?.channels?.[0]?.alternatives?.[0];
  const text = String(best?.transcript ?? "").trim();
  if (!text) throw new UserError("말소리를 알아듣지 못했어요. 다시 녹음하거나 글로 적어 주세요.", 422);

  const words: Word[] = Array.isArray(best?.words) ? best.words : [];
  const unsure = words.filter((w) => (w.confidence ?? 1) < 0.6).map((w) => w.punctuated_word ?? w.word ?? "");
  return { text, unsure: [...new Set(unsure.filter(Boolean))] };
}
