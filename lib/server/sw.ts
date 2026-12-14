// 전담복지사 화면 서버에서 같이 쓰는 것: 설정값, 날짜 계산, DB 부르기, 어르신 범위 확인
// 서버에서만 써요. 화면("use client") 파일에서 부르지 않아요.
import { hasDatabase, runSql } from "@/lib/d1.ts";
import { UserError } from "@/lib/errors.ts";

/** 이 화면을 쓰는 전담복지사. 로그인이 생기기 전까지는 한 분이에요 (더미데이터 240명 모두 S-01) */
export const SW_ID = "S-01";
export const TOP_N = 8; // 첫 화면 인원 (lib/mock.ts 와 같은 값)
export const UP_STEPS = 3; // "↑ 방금 올라옴"을 붙이는 계단 수 (lib/mock.ts 와 같은 값)
export const WEEK_MUL = [0, 1, 3, 4, 5]; // 채은 2단계 무게: 이어진 주 배수
export const MEAL_BASE = 3; // 식사량 기본 무게
export const MEALS = ["소량", "보통", "많음"] as const;
export const EMERGENCY_TYPES = ["사망", "사고(부상·입원)", "학대 의심", "연락 두절", "급격한 건강악화", "종사자 안전 위협", "자살 관련 표현", "자살 시도", "서비스 거부", "실종", "재난"];
export const STATUSES = ["입원·사고 처리함", "종결", "서비스 중지", "계속+관찰 강화", "오분류"];
export const MISSED = ["전화 안 받음", "방문했는데 안 계심", "장기부재"]; // 방문기록 "안전확인_결과" 중 못 만난 것
// 확인요청 표를 빌려 쓰는 주제 (요청이 아니라 전담복지사가 남긴 기록이에요. 처음부터 "닫힘"으로 넣어요)
export const NOTE_NO_CONTACT = "연락 안 됨"; // [간접 확인됨] 누구에게 확인했는지
export const NOTE_AFTER = "퇴원 후 상황"; // 입원 뒤 [재개] 때 적은 한 줄
export const NOTE_TOPICS = [NOTE_NO_CONTACT, NOTE_AFTER];

/* ---------- 날짜 (DB 시각은 세계 표준시라 한국 시각으로 9시간을 더해요) ---------- */
const KST = 9 * 3_600_000;
const kst = (ms: number) => new Date(ms + KST).toISOString();
/** 지금 한국 날짜 2026-12-14 */
export const todayIso = () => kst(Date.now()).slice(0, 10);
export const nowIso = () => new Date().toISOString();
/** DB 시각(세계 표준시) → 한국 "10:42" */
export const hmOf = (iso: string | null | undefined) => (iso ? kst(Date.parse(iso)).slice(11, 16) : "");
/** DB 시각(세계 표준시) → 한국 날짜 2026-12-14 */
export const dayOf = (iso: string | null | undefined) => (iso ? kst(Date.parse(iso)).slice(0, 10) : "");
/** 2026-12-03 → "12/3" (화면 날짜 모양) */
export const md = (day: string | null | undefined) => { if (!day) return ""; const [, m, d] = day.slice(0, 10).split("-"); return `${+m}/${+d}`; };
/** 날짜에 며칠 더하기 (2026-12-14, -7 → 2026-12-07) */
export const addDaysIso = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const MON0 = Date.parse("2026-01-05T00:00:00Z"); // 2026-01-05 월요일
/** 달력 주 번호 (월~일) */
export const weekNo = (day: string) => Math.floor((Date.parse(`${day}T00:00:00Z`) - MON0) / 604_800_000);
/** 그 주 일요일 ("이번 주 제외"가 풀리는 날) */
export const sundayOf = (day: string) => addDaysIso(day, 6 - ((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
/** 그 주 월요일 */
export const mondayOf = (day: string) => addDaysIso(sundayOf(day), -6);

/* ---------- DB ---------- */
type Param = string | number | null;
/** SQL 한 번 실행. 값은 ?1, ?2 자리에 넣어요 (SQL에 이어 붙이지 않아요) */
export async function q<Row>(sql: string, params: Param[] = []): Promise<Row[]> {
  if (!hasDatabase()) throw new UserError("DB가 연결돼 있지 않아요. 예시 모드(NEXT_PUBLIC_USE_MOCK)로 보거나 DB 설정을 넣어 주세요.", 503);
  return runSql<Row>(sql, params as string[]); // d1.ts 가 string[] 이든 unknown[] 이든 그대로 넘겨요 (null·숫자도 D1이 받아요)
}

/** 이 전담복지사 담당 어르신인지 확인하고 서비스 상태를 돌려줘요. 아니면 404 */
export async function ownElder(id: unknown) {
  if (typeof id !== "string" || !/^[A-Za-z0-9-]{1,20}$/.test(id)) throw new UserError("어르신을 찾지 못했어요.", 404);
  const [row] = await q<{ 사례번호: string; 서비스상태: string; 중지_사유: string | null }>(
    `SELECT "사례번호", "서비스상태", "중지_사유" FROM "어르신" WHERE "사례번호" = ?1 AND "담당_전담복지사" = ?2`, [id, SW_ID]);
  if (!row) throw new UserError("어르신을 찾지 못했어요.", 404);
  return row;
}

/** 이 전담복지사 담당 어르신의 긴급 카드. 아니면 404 */
export async function ownEmergency(id: unknown) {
  if (typeof id !== "string" || !id || id.length > 120) throw new UserError("긴급 카드를 찾지 못했어요.", 404);
  const [row] = await q<EmergencyRow>(
    `SELECT g.* FROM "긴급" g JOIN "어르신" e ON e."사례번호" = g."사례번호" WHERE g."긴급번호" = ?1 AND e."담당_전담복지사" = ?2`, [id, SW_ID]);
  if (!row) throw new UserError("긴급 카드를 찾지 못했어요.", 404);
  return row;
}

export type EmergencyRow = {
  긴급번호: string; 사례번호: string; 기록번호: string | null; 종류: string; 내용: string; 등록시각: string; 등록자: string | null;
  처리결과: string | null; 처리시각: string | null; 신고자: string | null; 신고시각: string | null; 서식13호: string | null; 서식13호_확인: number;
  발생일시: string | null; 발견일시: string | null; 발생장소: string | null; 최초발견자: string | null;
};

/** 요청 본문(JSON). 못 읽으면 빈 객체 */
export const bodyOf = async (request: Request): Promise<Record<string, unknown>> => {
  const v: unknown = await request.json().catch(() => null);
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
};
/** 짧은 글 칸 확인. 비어도 되면 optional */
export const text = (v: unknown, max: number, optional = true) => {
  if (v === undefined || v === null || v === "") { if (optional) return ""; throw new UserError("빠진 칸이 있어요.", 400); }
  if (typeof v !== "string" || v.length > max) throw new UserError("글이 너무 길거나 모양이 맞지 않아요.", 400);
  return v.trim();
};
export const ok = () => Response.json({ ok: true });
