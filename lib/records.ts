import tagsConfig from "../config/tags.json" with { type: "json" };
import dbConfig from "../config/db.json" with { type: "json" };
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hasDatabase, runSql } from "./d1.ts";
import type { Elder } from "./elders.ts";
import { UserError } from "./errors.ts";
import { asText, type Fields } from "./fields.ts";
import type { Past } from "./compare.ts";
import type { History } from "./prompt.ts";
import type { TagResult } from "./tags.ts";
import { MISSED, missedLine, safetyResult, workLog } from "./worklog.ts";

// .env.local에 Cloudflare D1 설정이 있으면 DB에, 없으면 내 컴퓨터의 records/ 폴더에 저장해요.
// DB 표와 칸 이름은 config/db.json에만 적어요.

export const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

export const isMethod = (v: unknown): v is "방문" | "전화" => v === "방문" || v === "전화";

/** [못 만났어요]에서 고르는 값 (방식마다 다른 것은 worklog.ts). 메모를 남기면 "연결됨"이에요 */
export const isMissed = (v: unknown): v is string => typeof v === "string" && Object.values(MISSED).flat().includes(v);

const folder = () => process.env.RECORDS_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "records");

/** 저장하고, 저장한 곳을 알려 줘요. */
export async function saveRecord(record: { 사례번호: string; 방문일: string } & Record<string, unknown>): Promise<"DB" | "파일"> {
  if (hasDatabase()) {
    const row = toRow(record as SavedRecord);
    const cols = columns();
    // 한 줄을 JSON 글 하나로 보내고 DB에서 칸으로 나눠요. 다시 눌러도 같은 기록번호는 한 번만 들어가요
    await runSql(
      `INSERT INTO ${quote(dbConfig.표)} (${cols.map(([, column]) => quote(column)).join(", ")})
       SELECT ${cols.map(([key]) => `json_extract(?1, '$."${key}"')`).join(", ")} WHERE true
       ON CONFLICT DO NOTHING`,
      [JSON.stringify(row)],
    );
    return "DB";
  }
  if (process.env.VERCEL) throw new UserError("시험용 주소에서는 저장할 수 없어요. ‘업무내용 복사하기’로 옮겨 주세요.", 501);
  await mkdir(folder(), { recursive: true });
  const name = `${record.사례번호}_${record.방문일}_${Date.now()}.json`;
  await writeFile(path.join(folder(), name), JSON.stringify(record, null, 2), { encoding: "utf8", flag: "wx" });
  return "파일";
}

/** SQL에 쓰는 표·칸 이름 */
const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** 내용은 있는데 DB에 넣을 칸이 없어서 저장되지 않는 것 */
export function unsavedKeys(row: ReturnType<typeof toRow>, map: Record<string, string | null> = dbConfig.칸) {
  const isEmpty = (v: unknown) => v === null || v === "" || (typeof v === "object" && !Object.keys(v).length);
  return Object.entries(row).filter(([key, v]) => !isEmpty(v) && !map[key]).map(([key]) => key);
}

type RowKey = keyof ReturnType<typeof toRow>;
/** [앱이 만드는 값, DB 칸 이름]. DB에 없다고 적은(null) 칸은 빼요. */
const columns = () => Object.entries(dbConfig.칸 as Record<string, string | null>).filter(([, column]) => column) as [RowKey, string][];

type SavedRecord = Omit<ReturnType<typeof toRecord>, "안전확인_결과"> & { 안전확인_결과: string | null };

/** 소요시간을 안 보냈어도 시작·종료시간이 둘 다 있으면 계산해 넣어요 */
export function minutesOf(start: string, end: string) {
  const ok = (t: string) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(t), min = (t: string) => Number(t.split(":")[0]) * 60 + Number(t.split(":")[1]);
  return ok(start) && ok(end) && min(end) > min(start) ? min(end) - min(start) : null;
}
/** "30분", "1시간 30분" → 분 */
export function minutesIn(text: string) {
  const hour = Number(/(\d+)\s*시간/.exec(text)?.[1] ?? 0);
  return hour ? hour * 60 + Number(/(\d+)\s*분/.exec(text)?.[1] ?? 0) : parseInt(text) || null;
}

/** 기록 하나를 DB 표의 한 줄로 펼쳐요. 말하지 않은 것은 비워 둬요(null). */
export function toRow(r: SavedRecord) {
  const { 서비스명, 시작시간, 종료시간, 소요시간, ...rest } = r.칸;
  const services = Array.isArray(서비스명?.값) ? 서비스명.값 : [];
  const tagged = Object.keys(r.상태).length > 0; // [못 만났어요]로 저장한 기록에는 태그가 없어요
  const said = (v: string) => (v && v !== tagsConfig.비어있을때 ? v : null);
  return {
    기록번호: r.기록번호,
    사례번호: r.사례번호,
    기록자: r.생활지원사,
    방식: r.방식 ?? (services.includes("방문 안부확인") ? "방문" : services.includes("전화 안부확인") ? "전화" : null),
    통화_상대: r.통화_상대 || null, // [메모만 저장]한 기록은 누구와 통화했는지 몰라서 비워요
    안전확인_결과: r.안전확인_결과,
    긴급: r.체크해야_할_점.some((c) => c.긴급.length) ? "예" : null,
    일자: r.방문일,
    서비스명: services.join(";") || null,
    시작시간: asText(시작시간) || null,
    종료시간: asText(종료시간) || null,
    소요분: minutesIn(asText(소요시간)) ?? minutesOf(asText(시작시간), asText(종료시간)),
    메모: r.메모,
    업무내용_초안: r.업무내용 || null,
    식사량: said(r.식사량.양?.값 ?? ""),
    끼니: said(r.식사량.끼니?.값 ?? ""),
    식사량_자세히: tagged ? r.식사량 : null,
    상태: tagged ? r.상태 : null,
    변화한점: tagged ? r.변화한_점 : null,
    체크해야할점: tagged ? r.체크해야_할_점 : null,
    추가칸: Object.fromEntries(Object.entries(rest).filter(([, v]) => asText(v)).map(([k, v]) => [k, v.값])),
    확인필요: Object.entries(r.칸).filter(([, v]) => v.확인필요).map(([k]) => k),
    긴급_아님_확인: r.긴급_아님_확인,
    태그_버전: r.태그_버전,
    저장시각: r.저장시각,
  };
}

type Base = { 기록번호: string; 사례번호: string; 방문일: string; 생활지원사: string; 태그_버전: string; 방식?: "방문" | "전화" };

/** 저장할 모양으로 바꿔요 (태그 구조 7절). 추가칸은 소분류 바로 아래로 펼쳐요.
 *  업무내용 앞에는 시작말을 붙여요. retry: 같은 날 앞서 전화를 안 받으신 기록이 있음 */
export function toRecord(base: Base, memo: string, result: TagResult, notUrgent: string[], fields: Fields = {}, retry = false) {
  const 상태 = Object.fromEntries(
    Object.entries(result.상태).map(([name, { 추가칸, ...value }]) => [name, { ...value, ...추가칸 }]),
  );
  const { 통화_상대, 식사량 } = result;
  const method = base.방식 ?? "방문";
  // 직접_표시는 사람이 태그 화면에서 고른 긴급이에요. 긴급에서 빠진 것은 남기지 않아요
  const 체크해야_할_점 = result.체크해야_할_점.map((c) => ({ ...c, 직접_표시: (c.직접_표시 ?? []).filter((u) => c.긴급.includes(u)) }));
  const 안전확인_결과: string | null = safetyResult(method, 통화_상대);
  const 업무내용 = memo ? workLog(method, { ...result, 체크해야_할_점 }, retry) : result.업무내용;
  const 변화한_점 = result.변화한_점.map(({ 지난: _, 이유_이어씀: _x, 이유_확인: _y, ...c }) => c); // 화면에서만 쓰는 칸은 저장하지 않아요
  return {
    ...base, 저장시각: new Date().toISOString(), 통화_상대, 안전확인_결과, 메모: memo,
    식사량, 상태, 변화한_점, 체크해야_할_점, 업무내용, 긴급_아님_확인: notUrgent, 칸: fields,
  };
}

/** [못 만났어요]: 메모와 태그 없이 안전확인 결과와 정해진 업무내용만 남겨요. AI를 부르지 않아요 */
export function toMissedRecord(base: Base, 안전확인_결과: string, retry = false): SavedRecord {
  const none: TagResult = { 통화_상대: tagsConfig.통화_상대.연락_안됨, 식사량: {}, 상태: {}, 변화한_점: [], 체크해야_할_점: [], 업무내용: missedLine(안전확인_결과, retry) };
  return { ...toRecord(base, "", none, []), 안전확인_결과 };
}

/** [메모만 저장] (AI 정리가 실패했을 때): 메모 원문만 남기고 태그·통화 상대·업무내용은 비워요.
 *  만나서 남긴 메모라 안전확인 결과는 "연결됨"이에요. 태그가 없어서 전담복지사 목록 계산과 다음 비교에서는 빠져요 */
export function toMemoOnlyRecord(base: Base, memo: string, fields: Fields = {}): SavedRecord {
  const none: TagResult = { 통화_상대: "", 식사량: {}, 상태: {}, 변화한_점: [], 체크해야_할_점: [], 업무내용: "" };
  return { ...toRecord(base, "", none, [], fields), 메모: memo };
}

/** 같은 날 앞서 전화를 안 받으신 기록이 있나요? 있으면 업무내용이 "재시도"가 돼요. 못 읽으면 첫 시도로 봐요 */
export async function triedToday(사례번호: string, 일자: string): Promise<boolean> {
  try {
    if (!hasDatabase()) {
      const files = (await readdir(folder()).catch(() => [] as string[])).filter((f) => f.startsWith(`${사례번호}_${일자}_`));
      for (const f of files) if (JSON.parse(await readFile(path.join(folder(), f), "utf8")).안전확인_결과 === MISSED.전화[0]) return true;
      return false;
    }
    const name = Object.fromEntries(columns().map(([key, column]) => [key, quote(column)]));
    if (!name.안전확인_결과) return false;
    const rows = await runSql(`SELECT 1 FROM ${quote(dbConfig.표)} WHERE ${name.사례번호} = ?1 AND ${name.일자} = ?2 AND ${name.안전확인_결과} = ?3 LIMIT 1`, [사례번호, 일자, MISSED.전화[0]]);
    return rows.length > 0;
  } catch (e) {
    console.error("같은 날 기록을 읽지 못했어요.", e);
    return false;
  }
}

type Stored = Past & { 메모: string };
const parse = <T,>(text: string | null | undefined, none: T): T => { try { return (JSON.parse(text || "null") as T) ?? none; } catch { return none; } };

/** 이 어르신의 앞 기록을 오래된 것부터 읽어요. 못 읽어도 태그 나누기는 멈추지 않아요. */
async function savedRecords(elder: Elder, before: string): Promise<Stored[]> {
  try {
    if (!hasDatabase()) return (await fileRecords(elder)).filter((r) => r.메모 && r.방문일 < before).sort((a, b) => a.방문일.localeCompare(b.방문일));
    const name = Object.fromEntries(columns().map(([key, column]) => [key, quote(column)]));
    const keys = (["일자", "방식", "메모", "식사량_자세히", "상태", "변화한점", "체크해야할점"] as const).filter((k) => name[k]);
    const rows = await runSql<Partial<Record<(typeof keys)[number], string | null>>>(
      `SELECT ${keys.map((k) => `${name[k]} AS ${quote(k)}`).join(", ")} FROM ${quote(dbConfig.표)}
       WHERE ${name.사례번호} = ?1 AND ${name.일자} < ?2 AND ${name.메모} <> '' ORDER BY ${name.일자} DESC, ${name.저장시각} DESC LIMIT 100`,
      [elder.사례번호, before],
    );
    return rows.reverse().map((r) => ({
      방문일: r.일자!, 방식: r.방식 ?? null, 메모: r.메모!,
      식사량: parse(r.식사량_자세히, {}), 상태: parse(r.상태, {}), 변화한_점: parse(r.변화한점, []), 체크해야_할_점: parse(r.체크해야할점, []),
    }));
  } catch (e) {
    console.error("지난 기록을 읽지 못했어요.", e);
    return [];
  }
}

/** 깨진 파일은 건너뛰어요. */
async function fileRecords(elder: Elder): Promise<Stored[]> {
  const records = [];
  const files = (await readdir(folder()).catch(() => [] as string[]))
    .filter((f) => f.startsWith(`${elder.사례번호}_`) && f.endsWith(".json"))
    .sort();
  for (const f of files) {
    try {
      records.push(JSON.parse(await readFile(path.join(folder(), f), "utf8")));
    } catch {
      console.error(`기록 파일을 읽지 못했어요: ${f}`);
    }
  }
  return records;
}

/** 방문일보다 앞선 기록. history: AI에게 보여 줄 최근 몇 번, past: 지난 기록과 비교할 태그 전부.
 *  저장한 기록이 있으면 같은 날의 견본 대신 써요. */
export async function recentHistory(elder: Elder, before: string, count = 6): Promise<{ history: History[]; past: Past[] }> {
  const saved = await savedRecords(elder, before);
  const days = new Set(saved.map((r) => r.방문일));
  const samples = elder.견본_방문.filter((v) => v.방문일 < before && !days.has(v.방문일)).map(({ 방문일, 메모 }) => ({ 방문일, 메모 }));
  const tagged: History[] = saved.map(({ 방문일, 방식, 메모, 식사량, 변화한_점 }) =>
    ({ 방문일, 방식, 메모, ...(Object.keys(식사량 ?? {}).length && { 태그: { 식사량, 변화한_점 } }) }));
  const history = [...samples, ...tagged].sort((a, b) => a.방문일.localeCompare(b.방문일)).slice(-count);
  const past = [...samples, ...saved].sort((a, b) => a.방문일.localeCompare(b.방문일)) as Past[];
  return { history, past };
}
