import fieldsJson from "@/config/fields.json";
import tagsJson from "@/config/tags.json";
import { findElder } from "@/lib/elders.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { cleanFields, type FieldConfig } from "@/lib/fields.ts";
import { isDate, isMethod, saveRecord, toMemoOnlyRecord, toMissedRecord, toRecord, toRow, triedToday, unsavedKeys } from "@/lib/records.ts";
import { isMissedFor, safetyResult } from "@/lib/worklog.ts";
import { isComplete } from "@/lib/tags.ts";

export async function POST(request: Request) {
  try {
    const { id, elderId, visitDate, method, memo, result, notUrgent, fields, missed, memoOnly } = await request.json().catch(() => ({}));
    const elder = await findElder(elderId);
    if (!elder || !isMethod(method) || !isDate(visitDate) || typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id))
      throw new UserError("저장할 내용이 빠졌어요.", 400);
    const base = { 기록번호: id, 사례번호: elder.사례번호, 방문일: visitDate, 생활지원사: elder.생활지원사, 태그_버전: tagsJson.버전, 방식: method };
    // [못 만났어요]: missed 에 "전화 안 받음" 같은 값만 보내면 메모와 태그 없이 저장해요. 시도할 때마다 새 id 를 보내요
    // 방문에는 "전화 안 받음"을, 전화에는 "방문했는데 안 계심"을 고를 수 없어요
    // [메모만 저장]: AI 정리가 실패했을 때 memoOnly: true 와 메모만 보내요. result 는 보내도 읽지 않아요
    const onlyMemo = missed === undefined && memoOnly === true;
    if (missed !== undefined ? !isMissedFor(method, missed) : typeof memo !== "string" || !memo.trim() || (!onlyMemo && !isComplete(result)))
      throw new UserError("저장할 내용이 빠졌어요.", 400);
    const 결과 = missed ?? (onlyMemo ? "연결됨" : safetyResult(method, result.통화_상대));
    const retry = 결과 === "전화 안 받음" && await triedToday(elder.사례번호, visitDate);
    const record = missed !== undefined ? toMissedRecord(base, missed, retry)
      : onlyMemo ? toMemoOnlyRecord(base, memo.trim(), cleanFields(fields, fieldsJson as FieldConfig))
      : toRecord(base, memo.trim(), result, Array.isArray(notUrgent) ? notUrgent : [], cleanFields(fields, fieldsJson as FieldConfig), retry);
    const where = await saveRecord(record);
    // 저장한 업무내용(시작말 포함)을 돌려줘서 화면이 같은 글을 보여 주고 복사해요
    return Response.json({ where, unsaved: where === "DB" ? unsavedKeys(toRow(record)) : [], 업무내용: record.업무내용 });
  } catch (e) {
    return errorResponse(e);
  }
}
