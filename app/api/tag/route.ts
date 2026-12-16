import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { compareWithPast, reasonsToAsk } from "@/lib/compare.ts";
import { fillFields, pickFields, type FieldConfig } from "@/lib/fields.ts";
import { tagMemo } from "@/lib/gemini.ts";
import { findElder } from "@/lib/elders.ts";
import { isDate, isMethod, recentHistory } from "@/lib/records.ts";
import type { TagConfig } from "@/lib/tags.ts";
import { validate } from "@/lib/validate.ts";

const tags = tagsJson as TagConfig;
const log = fieldsJson as FieldConfig;

export async function POST(request: Request) {
  try {
    const { elderId, visitDate, method, memo } = await request.json().catch(() => ({}));
    const elder = await findElder(elderId);
    const text = typeof memo === "string" ? memo.trim() : "";
    if (!elder) throw new UserError("어르신을 골라 주세요.", 400);
    if (!isMethod(method)) throw new UserError("방문인지 전화인지 골라 주세요.", 400);
    if (!isDate(visitDate)) throw new UserError("방문일을 골라 주세요.", 400);
    if (!text) throw new UserError("메모가 비어 있어요. 말하거나 글로 적어 주세요.", 400);
    if (text.length > 1000) throw new UserError("메모가 너무 길어요. 1000자 안으로 줄여 주세요.", 400);

    const { history, past } = await recentHistory(elder, visitDate);
    const raw = await tagMemo(tags, { memo: text, usual: elder.평소, history, visitDate, method }, {
      key: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL,
      baseUrl: process.env.GEMINI_BASE_URL,
    }, log);
    const checked = validate(raw, text, tags);
    const { fields, issues } = fillFields(pickFields(log), raw, { memo: text });
    const result = compareWithPast(checked.result, past, method, tags);
    const asks = reasonsToAsk(result, tags);
    return Response.json({ ...checked, result, issues: [...checked.issues, ...issues], fields, 되묻기: asks.length ? asks : null });
  } catch (e) {
    return errorResponse(e);
  }
}
