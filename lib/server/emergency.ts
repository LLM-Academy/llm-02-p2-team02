// 긴급 카드 저장: 처리 결과 · 제13호 초안 · 학대 의심 [신고함] · [긴급 직접 등록]
// 제13호 초안은 AI 없이 DB에서 아는 칸만 채워요 (form13.ts 의 fillForm13(c, null)). 제미나이는 부르지 않아요.
import type { Form13, RegisterInput } from "@/lib/types";
import { UserError } from "@/lib/errors.ts";
import { collectCase, draftKinds, fillForm13, type SavedForm13 } from "./form13.ts";
import { dayOf, EMERGENCY_TYPES, hmOf, nowIso, ownElder, ownEmergency, q, STATUSES, SW_ID, text, todayIso, type EmergencyRow } from "./sw.ts";

const FORM_KEYS = ["sido", "sigungu", "org", "name", "birth", "sex", "addr", "recv", "start", "grp", "special", "env", "contact",
  "place", "placeEtc", "at", "cause", "found", "finder", "detail", "action", "note"] as const;

/** DB "서식13호" JSON → 화면 Form13 (초안정보는 빼요) */
export function fromSaved(json: string): Form13 | null {
  try {
    const { 초안정보: _, ...form } = JSON.parse(json) as SavedForm13;
    return form;
  } catch { return null; }
}

/** 화면에서 온 Form13 이 맞는 모양인지 확인 */
function checkForm(v: unknown): Form13 {
  const f = v as Record<string, unknown>;
  if (typeof v !== "object" || v === null || !FORM_KEYS.every((k) => typeof f[k] === "string" && (f[k] as string).length <= 4000)
    || !Array.isArray(f.types) || !f.types.every((t) => typeof t === "string" && t.length <= 40))
    throw new UserError("제13호 모양이 맞지 않아요.", 400);
  return Object.fromEntries([...FORM_KEYS.map((k) => [k, f[k]]), ["types", f.types]]) as Form13;
}

/** 전담복지사가 직접 적은 발생·발견 정보가 있으면 그것을 먼저 써요 */
function withScene(form: Form13, em: EmergencyRow): Form13 {
  return {
    ...form,
    ...(em.발생일시 ? { at: em.발생일시 } : {}),
    ...(em.발견일시 ? { found: em.발견일시 } : {}),
    ...(em.발생장소 === "집 안" ? { place: "댁내", placeEtc: "" } : em.발생장소 === "집 밖" ? { place: "댁외" } : {}),
    ...(em.최초발견자 ? { finder: em.최초발견자 } : {}),
  };
}

/** 조치현황의 "전담복지사 처리: …" 줄을 지금 처리 결과로 바꿔요 (사람이 고친 다른 줄은 그대로) */
const setAction = (action: string, status: string) =>
  /전담복지사 처리: .*/.test(action) ? action.replace(/전담복지사 처리: .*/, `전담복지사 처리: ${status}`) : [action, `전담복지사 처리: ${status}`].filter(Boolean).join("\n");

/** 이 단추로 멈춘 분만 알아보게 남기는 중지 사유 (원래 중지였던 분은 사유가 달라서 되돌릴 때 안 건드려요). 입원 중이었으면 [재개] 때 "퇴원 후 상황"을 묻게 "입원"을 남겨요 */
const STOP_WHY = "긴급 처리", STOP_WHY_HOSPITAL = "입원(긴급 처리)";

/** POST /api/emergencies/[id]/status { status } — null 이면 되돌리기 */
export async function setStatus(id: string, status: unknown) {
  if (status !== null && !STATUSES.includes(status as string)) throw new UserError("처리 결과가 맞지 않아요.", 400);
  const em = await ownEmergency(id);
  const st = status as string | null;
  await q(`UPDATE "긴급" SET "처리결과" = ?2, "처리시각" = ?3${st ? "" : `, "서식13호_확인" = 0`} WHERE "긴급번호" = ?1`, [id, st, st ? nowIso() : null]);

  // 제13호: 사고(부상·입원)·급격한 건강악화만, 오분류면 만들지 않아요. 이미 있으면 사람이 고친 것을 덮지 않고 처리 줄만 바꿔요
  if (st && st !== "오분류" && draftKinds(em.종류).length) {
    if (!em.서식13호) {
      const c = await collectCase({ ...em, 처리결과: st }, { runSql: (sql, params) => q<Record<string, unknown>>(sql, params) });
      const { form, ...info } = fillForm13(c, null);
      const saved: SavedForm13 = { ...withScene(form, em), 초안정보: info }; // AI_성공: false 로 남아요 (AI 없이 아는 칸만)
      await q(`UPDATE "긴급" SET "서식13호" = ?2 WHERE "긴급번호" = ?1 AND "서식13호" IS NULL`, [id, JSON.stringify(saved)]);
    } else {
      const old = JSON.parse(em.서식13호) as SavedForm13;
      await q(`UPDATE "긴급" SET "서식13호" = ?2 WHERE "긴급번호" = ?1`, [id, JSON.stringify({ ...old, action: setAction(old.action ?? "", st) })]);
    }
  }

  // [서비스 중지]를 되돌리거나 다른 결과로 바꾸면 이 긴급으로 멈춘 분만 서비스중으로 (같은 분의 다른 긴급도 [서비스 중지]면 그대로, 다른 입원 카드가 있으면 처리 중(입원)으로)
  if (em.처리결과 === "서비스 중지" && st !== "서비스 중지") {
    const [other] = await q<{ 처리시각: string | null }>(`SELECT "처리시각" FROM "긴급" WHERE "사례번호" = ?1 AND "긴급번호" <> ?2 AND "처리결과" = '입원·사고 처리함' ORDER BY "처리시각" LIMIT 1`, [em.사례번호, id]);
    await q(`UPDATE "어르신" SET "서비스상태" = ?3, "중지_시작일" = ?4, "중지_사유" = ?5
      WHERE "사례번호" = ?1 AND "서비스상태" = '중지' AND "중지_사유" IN (?6, ?7)
        AND NOT EXISTS (SELECT 1 FROM "긴급" WHERE "사례번호" = ?1 AND "긴급번호" <> ?2 AND "처리결과" = '서비스 중지')`,
      [em.사례번호, id, other ? "처리 중(입원)" : "서비스중", other ? dayOf(other.처리시각 ?? nowIso()) : null, other ? "입원" : null, STOP_WHY, STOP_WHY_HOSPITAL]);
  }

  // [입원·사고 처리함] → 서비스중이던 분은 "처리 중(입원)": 오늘의 목록에서 빠지고 소식 칸으로 가요 (업무매뉴얼 p.44)
  // 다른 결과로 바꾸거나 되돌리면 (다른 입원 카드가 없을 때) 서비스중으로 돌아가요
  if (st === "입원·사고 처리함") {
    await q(`UPDATE "어르신" SET "서비스상태" = '처리 중(입원)', "중지_시작일" = ?2, "중지_사유" = '입원' WHERE "사례번호" = ?1 AND "서비스상태" = '서비스중'`, [em.사례번호, todayIso()]);
  } else if (em.처리결과 === "입원·사고 처리함" && st !== "서비스 중지") {
    await q(`UPDATE "어르신" SET "서비스상태" = '서비스중', "중지_시작일" = NULL, "중지_사유" = NULL
      WHERE "사례번호" = ?1 AND "서비스상태" = '처리 중(입원)'
        AND NOT EXISTS (SELECT 1 FROM "긴급" WHERE "사례번호" = ?1 AND "긴급번호" <> ?2 AND "처리결과" = '입원·사고 처리함')`, [em.사례번호, id]);
  }

  // [서비스 중지] → 서비스중이거나 "처리 중(입원)"이던 분은 바로 "중지": 오늘의 목록에서 빠지고 중지 칸으로 가요. 돌아올 때는 [재개]를 눌러요 (채은 12/17)
  if (st === "서비스 중지") {
    await q(`UPDATE "어르신" SET "중지_사유" = CASE "서비스상태" WHEN '처리 중(입원)' THEN ?4 ELSE ?3 END, "서비스상태" = '중지', "중지_시작일" = ?2, "중지_예정기간" = NULL
      WHERE "사례번호" = ?1 AND "서비스상태" IN ('서비스중', '처리 중(입원)')`, [em.사례번호, todayIso(), STOP_WHY, STOP_WHY_HOSPITAL]);
  }
}

/** POST /api/emergencies/[id]/form13 { form, checked } — 사람이 고친 초안 저장 (제출은 사람이 직접 해요) */
export async function saveForm13(id: string, form: unknown, checked: unknown) {
  const f = checkForm(form);
  if (typeof checked !== "boolean") throw new UserError("확인 여부가 빠졌어요.", 400);
  const em = await ownEmergency(id);
  const old = em.서식13호 ? (JSON.parse(em.서식13호) as SavedForm13) : null;
  const saved: SavedForm13 = { ...f, ...(old?.초안정보 ? { 초안정보: old.초안정보 } : {}) };
  await q(`UPDATE "긴급" SET "서식13호" = ?2, "서식13호_확인" = ?3 WHERE "긴급번호" = ?1`, [id, JSON.stringify(saved), checked ? 1 : 0]);
}

/** POST /api/emergencies/[id]/report — 학대 의심 [신고함]: 누가·언제 남겨요. 다시 누르면 지워요 */
export async function toggleReport(id: string) {
  const em = await ownEmergency(id);
  if (em.신고시각) await q(`UPDATE "긴급" SET "신고자" = NULL, "신고시각" = NULL WHERE "긴급번호" = ?1`, [id]);
  else await q(`UPDATE "긴급" SET "신고자" = ?2, "신고시각" = ?3 WHERE "긴급번호" = ?1`, [id, SW_ID, nowIso()]);
}

/** POST /api/emergencies — [긴급 직접 등록]: 전화로 먼저 보고받은 긴급을 전담복지사가 카드로 만들어요 */
export async function registerEmergency(body: Record<string, unknown>) {
  const input = body as Partial<RegisterInput>;
  await ownElder(input.elderId);
  if (!EMERGENCY_TYPES.includes(input.type as string)) throw new UserError("긴급 종류를 골라 주세요.", 400);
  const time = (v: unknown) => { const t = text(v, 5); if (t && !/^\d{2}:\d{2}$/.test(t)) throw new UserError("시각 모양이 맞지 않아요.", 400); return t; };
  const now = nowIso(), day = todayIso(), hm = hmOf(now);
  // 날짜: 오늘까지만. 시각만 오면(예전 화면) 오늘로 봐요. 날짜만 알면 날짜만 남겨요
  const when = (d: unknown, t: unknown) => {
    const dd = text(d, 10), tt = time(t);
    if (dd && (!/^\d{4}-\d{2}-\d{2}$/.test(dd) || Number.isNaN(Date.parse(dd)))) throw new UserError("날짜 모양이 맞지 않아요.", 400);
    if (dd && dd > day) throw new UserError("오늘보다 뒤 날짜는 고를 수 없어요.", 400);
    return dd || tt ? `${dd || day} ${tt}`.trim() : null;
  };
  const at = when(input.atDay, input.at), found = when(input.foundDay, input.found), note = text(input.note, 1000), finder = text(input.finder, 60);
  const place = input.place === "집 안" || input.place === "집 밖" ? input.place : input.place ? null : "";
  if (place === null) throw new UserError("발생 장소가 맞지 않아요.", 400);
  const [row] = await q<{ 긴급번호: string }>(
    `INSERT INTO "긴급" ("사례번호", "종류", "내용", "등록시각", "등록자", "발생일시", "발견일시", "발생장소", "최초발견자")
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) RETURNING "긴급번호"`,
    [input.elderId as string, input.type as string, `전화 보고 (${hm})${note ? ` · ${note}` : ""}`, now, SW_ID,
      at, found, place || null, finder || null]);
  return row?.긴급번호;
}
