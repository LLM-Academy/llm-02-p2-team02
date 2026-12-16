// 업무일지 한 달 표 (신은혜 12/15) — 어르신 한 분의 한 달 치 서식 제10호 줄
// - 주소: GET /api/service-logs?elderId=E-009&month=2026-12 (app/api/service-logs/route.ts)
// - 재료는 DB의 "방문기록" 표예요. 저장할 때 이미 들어가는 칸(일자, 방식, 서비스명, 시작·종료시간, 소요분, 업무내용_초안, 메모)만 읽어요.
// - AI는 부르지 않아요. DB만 읽어요. 표도 바꾸지 않아요.
// - [못 만났어요] 기록도 그날 한 일이라 줄로 나와요 (업무내용이 "방문 안부 확인 시도. 부재." 같은 정해진 문장).
// DB를 부르는 함수(run)는 밖에서 받아요 → 시험에서는 가짜 DB를 끼워요 (tests/serviceLogs.test.ts)
import { UserError } from "../errors.ts";

type Param = string | number | null;
export type Run = <Row>(sql: string, params: Param[]) => Promise<Row[]>;
/** 서식 제10호의 한 줄. 연번은 화면에서 순서대로 붙여요 */
export type ServiceLogRow = {
  id: string; // 기록번호 (고쳐 저장할 때 어느 줄인지 알려 주는 값)
  date: string; // 일자 2026-12-02
  way: "방문" | "전화" | null; // 방식
  services: string[]; // 서비스명 (여러 개일 수 있어요)
  start: string; // 시작시간 09:20 (없으면 빈 글)
  end: string; // 종료시간
  minutes: number | null; // 소요시간(분)
  text: string; // 업무내용 (없으면 빈 글)
  memo: string; // 생활지원사가 남긴 메모 원문 (없으면 빈 글) — 업무내용 아래에 그대로 보여 줘요
  missed: boolean; // [못 만났어요]로 남긴 줄
};
export type ServiceLog = { elderId: string; month: string; rows: ServiceLogRow[] };
/** workerId: 보는 사람 번호. as: 그 사람이 생활지원사인지(기본) 전담복지사인지 — 전담복지사는 자기 담당 어르신을 보기만 해요 (고쳐 저장은 생활지원사만) */
export type LogDeps = { run: Run; workerId: string; as?: "생활지원사" | "전담복지사" };
const OWNER = { 생활지원사: "담당_생활지원사", 전담복지사: "담당_전담복지사" } as const; // 정해진 두 값만 SQL에 들어가요

const NOT_FOUND = "어르신을 찾지 못했어요.";
const MET = "연결됨";

/** "2026-12" → 그 달 첫날과 다음 달 첫날. 모양이 틀리면 400 */
export function monthRange(month: unknown): [string, string] {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new UserError("어느 달인지 알려 주세요. 예: 2026-12", 400);
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return [`${month}-01`, `${next}-01`];
}

/** 이 생활지원사(또는 전담복지사)가 맡은 어르신인지 확인해요. 아니면 404 (다른 생활지원사의 어르신은 있는지도 알려 주지 않아요) */
export async function ownElder(deps: LogDeps, elderId: unknown): Promise<string> {
  if (typeof elderId !== "string" || !/^[A-Za-z0-9-]{1,20}$/.test(elderId)) throw new UserError(NOT_FOUND, 404);
  const mine = await deps.run<{ ok: number }>(
    `SELECT 1 AS ok FROM "어르신" WHERE "사례번호" = ?1 AND "${OWNER[deps.as ?? "생활지원사"]}" = ?2`, [elderId, deps.workerId]);
  if (!mine.length) throw new UserError(NOT_FOUND, 404);
  return elderId;
}

type Row = { id: string; date: string; way: string | null; services: string | null; start: string | null; end: string | null; minutes: number | null; text: string | null; memo: string | null; safe: string | null };

/** 어르신 한 분의 한 달 치 줄. 날짜 순, 같은 날은 시작시간 순 (시작시간이 없으면 저장한 순서로 그날 맨 뒤) */
export async function monthLog(deps: LogDeps, elderId: unknown, month: unknown): Promise<ServiceLog> {
  const [from, to] = monthRange(month);
  const id = await ownElder(deps, elderId);
  const rows = await deps.run<Row>(
    `SELECT "기록번호" AS id, "일자" AS date, "방식" AS way, "서비스명" AS services, "시작시간" AS start, "종료시간" AS "end",
            "소요분" AS minutes, "업무내용_초안" AS text, "메모" AS memo, "안전확인_결과" AS safe
     FROM "방문기록" WHERE "사례번호" = ?1 AND "일자" >= ?2 AND "일자" < ?3
     ORDER BY "일자", coalesce(nullif("시작시간", ''), '99:99'), "저장시각", "기록번호"`, [id, from, to]);
  return {
    elderId: id,
    month: month as string,
    rows: rows.map((r) => ({
      id: r.id,
      date: r.date,
      way: r.way === "방문" || r.way === "전화" ? r.way : null,
      services: (r.services ?? "").split(";").map((s) => s.trim()).filter(Boolean),
      start: r.start ?? "",
      end: r.end ?? "",
      minutes: typeof r.minutes === "number" ? r.minutes : null,
      text: r.text ?? "",
      memo: r.memo ?? "",
      missed: !!r.safe && r.safe !== MET,
    })),
  };
}

// ---------- 고쳐 저장하기 (신은혜 12/15) ----------
// - 주소: PATCH /api/service-logs  { id, text?, start?, end? }
// - 생활지원사가 제공지 화면에서 고친 업무내용·시작시간·종료시간을 그 기록 줄에 덮어써요 (AI가 쓴 글을 따로 남기지 않아요 · 은혜 결정).
// - 보낸 칸만 바꿔요. 소요시간은 받지 않고 시작·종료로 다시 계산해요.
// - 자기가 맡은 어르신의 기록만 고칠 수 있어요. 아니면 404.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_TEXT = 1000;
const NO_RECORD = "기록을 찾지 못했어요.";
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export type LogPatch = { text?: unknown; start?: unknown; end?: unknown };
export type LogSaved = { id: string; start: string; end: string; minutes: number | null; text: string };

/** 시각 칸: 빈 글(지우기)이거나 24시간 HH:MM. 아니면 400 */
function timeOf(v: unknown, name: string): string {
  if (typeof v !== "string" || (v !== "" && !TIME.test(v))) throw new UserError(`${name}은 09:30처럼 적어 주세요.`, 400);
  return v;
}

export async function updateLog(deps: LogDeps, id: unknown, patch: LogPatch): Promise<LogSaved> {
  if (deps.as === "전담복지사") throw new UserError("전담복지사 화면에서는 고칠 수 없어요.", 403);
  if (typeof id !== "string" || !/^[\p{L}\p{N}-]{1,64}$/u.test(id)) throw new UserError(NO_RECORD, 404);
  const [now] = await deps.run<{ start: string | null; end: string | null; text: string | null }>(
    `SELECT r."시작시간" AS start, r."종료시간" AS "end", r."업무내용_초안" AS text
     FROM "방문기록" r JOIN "어르신" e ON e."사례번호" = r."사례번호"
     WHERE r."기록번호" = ?1 AND e."담당_생활지원사" = ?2`, [id, deps.workerId]);
  if (!now) throw new UserError(NO_RECORD, 404);
  if (patch.text === undefined && patch.start === undefined && patch.end === undefined) throw new UserError("고친 내용이 없어요.", 400);

  let text = now.text ?? "";
  if (patch.text !== undefined) {
    if (typeof patch.text !== "string" || !patch.text.trim()) throw new UserError("업무내용이 비어 있어요.", 400);
    if (patch.text.trim().length > MAX_TEXT) throw new UserError(`업무내용이 너무 길어요. ${MAX_TEXT}자 안으로 줄여 주세요.`, 400);
    text = patch.text.trim();
  }
  const start = patch.start === undefined ? now.start ?? "" : timeOf(patch.start, "시작시간");
  const end = patch.end === undefined ? now.end ?? "" : timeOf(patch.end, "종료시간");
  const both = TIME.test(start) && TIME.test(end);
  if (both && toMin(end) <= toMin(start)) throw new UserError("종료시간이 시작시간보다 늦어야 해요.", 400);
  const minutes = both ? toMin(end) - toMin(start) : null;

  await deps.run(
    `UPDATE "방문기록" SET "시작시간" = ?2, "종료시간" = ?3, "소요분" = ?4, "업무내용_초안" = ?5 WHERE "기록번호" = ?1`,
    [id, start || null, end || null, minutes, text || null]);
  return { id, start, end, minutes, text };
}
