import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { findElder } from "@/lib/elders.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { fillFields, pickFields, type FieldConfig } from "@/lib/fields.ts";
import { writeFields } from "@/lib/gemini.ts";
import { isDate } from "@/lib/records.ts";
import { isComplete } from "@/lib/tags.ts";

const config = fieldsJson as FieldConfig;

export async function POST(request: Request) {
  try {
    const { elderId, visitDate, memo, result } = await request.json().catch(() => ({}));
    const elder = await findElder(elderId);
    const text = typeof memo === "string" ? memo.trim() : "";
    if (!elder || !isDate(visitDate) || !text || text.length > 1000 || !isComplete(result))
      throw new UserError("칸을 채울 내용이 빠졌어요. 태그를 먼저 나눠 주세요.", 400);

    const defs = pickFields(config, result.체크해야_할_점.some((c) => c.긴급?.length));
    const raw = await writeFields(config, defs, { memo: text, visitDate, result, none: tagsJson.비어있을때, known: elder.상담지 }, {
      key: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL,
      baseUrl: process.env.GEMINI_BASE_URL,
    });
    return Response.json(fillFields(defs, raw, { memo: text, strong: config.센말 }));
  } catch (e) {
    return errorResponse(e);
  }
}
