import { callService, UserError } from "./errors.ts";
import { buildFieldPrompt, buildFieldSchema, type FieldConfig, type FieldDef, type FieldInput } from "./fields.ts";
import { buildPrompt, buildSchema, type PromptInput } from "./prompt.ts";
import type { TagConfig } from "./tags.ts";

type Options = { key?: string; model?: string; baseUrl?: string };
type Step = { type?: string; content?: { type?: string; text?: string }[] };

/** 메모를 제미나이에게 보내 태그를 받아요. 답은 아직 검사 전이에요 (validate.ts에서 검사). */
export const tagMemo = (tags: TagConfig, input: PromptInput, options: Options) =>
  ask(buildPrompt(tags, input), buildSchema(tags), options);

/** 태그에 없는 칸에 들어갈 글을 받아요. 답은 아직 검사 전이에요 (fields.ts의 fillFields에서 검사). */
export const writeFields = (config: FieldConfig, defs: FieldDef[], input: FieldInput, options: Options) =>
  ask(buildFieldPrompt(config, defs, input), buildFieldSchema(defs), options);

async function ask({ system, user }: { system: string; user: string }, schema: object, { key, model, baseUrl }: Options): Promise<unknown> {
  if (!key) throw new UserError("제미나이 키가 없어요. .env.local에 GEMINI_API_KEY를 넣어 주세요.", 503);
  const body = JSON.stringify({
    model: model || "gemini-3.5-flash-lite",
    system_instruction: system,
    input: user,
    store: false,
    response_format: { type: "text", mime_type: "application/json", schema },
  });

  // 답이 JSON이 아니면 한 번만 다시 물어봐요
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await callService("제미나이", `${baseUrl ?? "https://generativelanguage.googleapis.com"}/v1beta/interactions`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json", "Api-Revision": "2026-05-20" },
      body,
    });
    const steps: Step[] = (await res.json())?.steps ?? [];
    const text = steps
      .filter((s) => s.type === "model_output")
      .flatMap((s) => s.content ?? [])
      .map((c) => c.text ?? "")
      .join("");
    try {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) return parsed;
    } catch {
      // 아래에서 다시 시도
    }
  }
  throw new UserError("AI 답을 읽지 못했어요. 다시 해 보세요.");
}
