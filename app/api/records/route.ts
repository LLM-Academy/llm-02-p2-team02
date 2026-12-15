import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { findElder } from "@/lib/elders.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { cleanFields, type FieldConfig } from "@/lib/fields.ts";
import { isDate, isMethod, saveRecord, toRecord, toRow, unsavedKeys } from "@/lib/records.ts";
import { isComplete } from "@/lib/tags.ts";

export async function POST(request: Request) {
  try {
    const { id, elderId, visitDate, method, memo, result, notUrgent, fields } = await request.json().catch(() => ({}));
    const elder = await findElder(elderId);
    if (!elder || !isMethod(method) || !isDate(visitDate) || typeof memo !== "string" || !memo.trim() || !isComplete(result) || typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id))
      throw new UserError("저장할 내용이 빠졌어요.", 400);
    const base = { 기록번호: id, 사례번호: elder.사례번호, 방문일: visitDate, 생활지원사: elder.생활지원사, 태그_버전: tagsJson.버전, 방식: method };
    const record = toRecord(base, memo.trim(), result, Array.isArray(notUrgent) ? notUrgent : [], cleanFields(fields, fieldsJson as FieldConfig));
    const where = await saveRecord(record);
    return Response.json({ where, unsaved: where === "DB" ? unsavedKeys(toRow(record)) : [] });
  } catch (e) {
    return errorResponse(e);
  }
}
