// 전담복지사가 누르는 것 저장: 오늘의 목록 피드백 · 확인 요청 · [재개] · 연락 안 됨 줄 처리
import { UserError } from "@/lib/errors.ts";
import {
  addDaysIso, md, MISSED, NOTE_AFTER, NOTE_NO_CONTACT, nowIso, ownElder, q, sundayOf, SW_ID, text, todayIso,
} from "./sw.ts";

const KINDS = ["확인", "수정", "무시"];

/**
 * POST /api/feedback { elderId, feedback } — 누를 때마다 "피드백" 표에 한 줄 (같은 날 여러 번 돼요).
 * 날짜는 서버의 오늘(한국)로 넣어요. 화면이 보내는 date 는 예시 모드 가상 날짜라 쓰지 않아요.
 * feedback.alert: 사례 일정 알림에서 눌렀으면 그 알림 이름 (예: "돌봄군 전환") → "알림" 칸. 오늘의 목록에서 누르면 보내지 않아요 (NULL)
 * feedback = null (되돌리기): 그 어르신의 가장 최근 한 줄을 지워요. 더 앞의 줄은 이미 효력이 끝난 것이라 다시 살아나지 않아요
 *   알림 되돌리기는 { feedback: null, alert: "돌봄군 전환" } 로 와요 → 그 알림의 가장 최근 줄만, 아니면 오늘의 목록 줄(알림 NULL)만 지워요
 * 혜림 화면 checkAlert: { elderId, feedback: { kind: "확인"|"무시", date, alert }, alert }
 */
export async function saveFeedback(body: Record<string, unknown>) {
  const { 사례번호 } = await ownElder(body.elderId);
  const fb = body.feedback as Record<string, unknown> | null | undefined;
  const alert = text((fb && typeof fb === "object" ? fb.alert : undefined) ?? body.alert, 40) || null;
  if (fb === null) {
    await q(`DELETE FROM "피드백" WHERE "피드백번호" = (SELECT "피드백번호" FROM "피드백" WHERE "사례번호" = ?1 AND "알림" IS ?2
      ORDER BY "저장시각" DESC, "피드백번호" DESC LIMIT 1)`, [사례번호, alert]);
    return;
  }
  if (typeof fb !== "object" || fb === undefined || !KINDS.includes(fb.kind as string)) throw new UserError("피드백 종류가 맞지 않아요.", 400);
  const today = todayIso();
  if (alert && fb.kind === "수정") throw new UserError("피드백 종류가 맞지 않아요.", 400); // 알림은 확인함·해당 없음만
  // 누른 순간의 순위: 오늘 목록에 저장된 순위 (DB 한 줄만 읽어요) · 알림에서 누른 것은 순위·제외기한이 없어요
  const [row] = alert ? [] : await q<{ 순위: number }>(`SELECT "순위" FROM "오늘의목록" WHERE "날짜" = ?1 AND "사례번호" = ?2`, [today, 사례번호]);
  await q(`INSERT INTO "피드백" ("날짜", "사례번호", "종류", "순위", "이유", "메모", "제외기한", "알림") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`, [
    today, 사례번호, fb.kind as string, row?.순위 ?? null, text(fb.why, 60) || null, text(fb.note, 200) || null, fb.kind === "무시" && !alert ? sundayOf(today) : null,
    alert,
  ]);
}

/** POST /api/check-requests { elderId, topic, note, date } — 같은 어르신·같은 주제는 열린 요청 하나만 (409) */
export async function addCheckRequest(body: Record<string, unknown>) {
  const { 사례번호 } = await ownElder(body.elderId);
  const topic = text(body.topic, 30, false), note = text(body.note, 500);
  if ([NOTE_NO_CONTACT, NOTE_AFTER].includes(topic)) throw new UserError("이 주제로는 요청할 수 없어요.", 400);
  const done = await q(
    `INSERT INTO "확인요청" ("사례번호", "주제", "메모")
     SELECT ?1, ?2, ?3 WHERE NOT EXISTS (SELECT 1 FROM "확인요청" WHERE "사례번호" = ?1 AND "주제" = ?2 AND "상태" = '열림')
     RETURNING "요청번호"`, [사례번호, topic, note || null]);
  if (!done.length) throw new UserError("같은 어르신·같은 주제 요청이 이미 열려 있어요", 409);
}

/**
 * POST /api/elders/[id]/resume { after } — 서비스중으로 돌려요 (다음 계산 때 오늘의 목록에 다시 들어가요).
 * 중지 사유가 입원이면 "퇴원 후 상황" 한 줄을 확인요청 표에 닫힌 줄로 남겨요 (따로 칸이 없어서 · 비우면 "확인 필요")
 */
export async function resume(elderId: string, body: Record<string, unknown>) {
  const e = await ownElder(elderId);
  if (e.서비스상태 === "서비스중") return;
  const after = text(body.after, 300);
  if (e.서비스상태 === "처리 중(입원)" || /입원/.test(e.중지_사유 ?? "")) {
    await q(`INSERT INTO "확인요청" ("사례번호", "주제", "메모", "상태", "답변", "답변시각") VALUES (?1, ?2, ?3, '닫힘', ?4, ?5)`,
      [elderId, NOTE_AFTER, `전담복지사 ${SW_ID} [재개] 기록 (요청 아님)`, after || null, nowIso()]);
  }
  await q(`UPDATE "어르신" SET "서비스상태" = '서비스중', "중지_시작일" = NULL, "중지_예정기간" = NULL, "중지_사유" = NULL WHERE "사례번호" = ?1`, [elderId]);
}

/**
 * POST /api/no-contact/[id] { action, who } — 연락 안 됨 2회 줄 처리
 * - 간접 확인됨: 누구에게 확인했는지 확인요청 표에 닫힌 줄로 남겨요 (따로 칸이 없어서)
 * - 연락 두절: 긴급 칸에 "연락 두절" 카드를 올려요
 * - null (되돌리기): 오늘 남긴 간접 확인 줄과 아직 처리 안 한 오늘의 연락 두절 카드를 지워요
 */
export async function settleNoContact(elderId: string, body: Record<string, unknown>) {
  await ownElder(elderId);
  const action = body.action, now = nowIso(), today = todayIso();
  const dayStart = new Date(Date.parse(`${today}T00:00:00+09:00`)).toISOString();
  if (action === null) {
    await q(`DELETE FROM "확인요청" WHERE "요청번호" = (SELECT "요청번호" FROM "확인요청" WHERE "사례번호" = ?1 AND "주제" = ?2 AND "요청시각" >= ?3 ORDER BY "요청시각" DESC LIMIT 1)`, [elderId, NOTE_NO_CONTACT, dayStart]);
    await q(`DELETE FROM "긴급" WHERE "사례번호" = ?1 AND "종류" = '연락 두절' AND "처리결과" IS NULL AND "등록시각" >= ?2`, [elderId, dayStart]);
    return;
  }
  if (action === "간접 확인됨") {
    const who = text(body.who, 30, false);
    await q(`INSERT INTO "확인요청" ("사례번호", "주제", "메모", "상태", "답변", "답변시각") VALUES (?1, ?2, ?3, '닫힘', ?4, ?5)`,
      [elderId, NOTE_NO_CONTACT, `전담복지사 ${SW_ID} 간접 확인 기록 (요청 아님)`, who, now]);
    return;
  }
  if (action !== "연락 두절") throw new UserError("처리 종류가 맞지 않아요.", 400);
  const miss = await q<{ 기록번호: string; 일자: string; 시각: string }>(
    `SELECT "기록번호", "일자", coalesce("시작시간", strftime('%H:%M', "저장시각", '+9 hours')) AS "시각" FROM "방문기록"
     WHERE "사례번호" = ?1 AND "일자" >= ?2 AND "안전확인_결과" IN (SELECT value FROM json_each(?3)) ORDER BY "일자", "시각", "저장시각"`,
    [elderId, addDaysIso(today, -1), JSON.stringify(MISSED)]);
  const tries = miss.map((r) => `${md(r.일자)} ${r.시각}`);
  await q(`INSERT INTO "긴급" ("사례번호", "기록번호", "종류", "내용", "등록시각", "등록자") VALUES (?1, ?2, '연락 두절', ?3, ?4, ?5)`, [
    elderId, miss.at(-1)?.기록번호 ?? null, `연락 안 됨 ${tries.length}회${tries.length ? ` (${tries.join(", ")})` : ""} · 보호자·이웃 확인도 안 됨`, now, SW_ID,
  ]);
}
