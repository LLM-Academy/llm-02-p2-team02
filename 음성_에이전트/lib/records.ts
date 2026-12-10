import tagsConfig from "../config/tags.json" with { type: "json" };
import dbConfig from "../config/db.json" with { type: "json" };
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Elder } from "./elders.ts";
import { hasDatabase, runSql } from "./d1.ts";
import { UserError } from "./errors.ts";
import { asText, type Fields } from "./fields.ts";
import type { History } from "./prompt.ts";
import type { TagResult } from "./tags.ts";

// .env.local에 Cloudflare D1 설정이 있으면 DB에, 없으면 내 컴퓨터의 records/ 폴더에 저장해요.
// DB 표와 칸 이름은 config/db.json에만 적어요.

export const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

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

type SavedRecord = ReturnType<typeof toRecord>;

/** 기록 하나를 DB 표의 한 줄로 펼쳐요. 말하지 않은 것은 비워 둬요(null). */
export function toRow(r: SavedRecord) {
  const { 서비스명, 시작시간, 종료시간, 소요시간, ...rest } = r.칸;
  const services = Array.isArray(서비스명?.값) ? 서비스명.값 : [];
  const said = (v: string) => (v && v !== tagsConfig.비어있을때 ? v : null);
  const 양 = r.식사량.양?.값 ?? "";
  return {
    기록번호: r.기록번호,
    사례번호: r.사례번호,
    기록자: r.생활지원사,
    방식: services.includes("방문 안부확인") ? "방문" : services.includes("전화 안부확인") ? "전화" : null,
    긴급: r.체크해야_할_점.some((c) => c.긴급.length) ? "예" : null,
    일자: r.방문일,
    서비스명: services.join(";") || null,
    시작시간: asText(시작시간) || null,
    종료시간: asText(종료시간) || null,
    소요분: parseInt(asText(소요시간)) || null,
    메모: r.메모,
    업무내용_초안: r.업무내용,
    식사량: said(양),
    식사량_자세히: r.식사량,
    상태: r.상태,
    변화한점: r.변화한_점,
    체크해야할점: r.체크해야_할_점,
    추가칸: Object.fromEntries(Object.entries(rest).filter(([, v]) => asText(v)).map(([k, v]) => [k, v.값])),
    확인필요: Object.entries(r.칸).filter(([, v]) => v.확인필요).map(([k]) => k),
    긴급_아님_확인: r.긴급_아님_확인,
    태그_버전: r.태그_버전,
    저장시각: r.저장시각,
  };
}

type Base = { 기록번호: string; 사례번호: string; 방문일: string; 생활지원사: string; 태그_버전: string };

/** 저장할 모양으로 바꿔요 (태그 구조 임시본 7절). 추가칸은 소분류 바로 아래로 펼쳐요. */
export function toRecord(base: Base, memo: string, result: TagResult, notUrgent: string[], fields: Fields = {}) {
  const 상태 = Object.fromEntries(
    Object.entries(result.상태).map(([name, { 추가칸, ...value }]) => [name, { ...value, ...추가칸 }]),
  );
  const { 식사량, 변화한_점, 체크해야_할_점, 업무내용 } = result;
  return {
    ...base, 저장시각: new Date().toISOString(), 메모: memo,
    식사량, 상태, 변화한_점, 체크해야_할_점, 업무내용, 긴급_아님_확인: notUrgent, 칸: fields,
  };
}

/** 이 어르신의 저장한 기록을 저장한 순서대로 읽어요. */
async function savedRecords(elder: Elder, before: string, count: number) {
  if (!hasDatabase()) return fileRecords(elder);
  try {
    const name = Object.fromEntries(columns().map(([key, column]) => [key, quote(column)]));
    const keys = (["일자", "메모", "식사량_자세히", "변화한점"] as const).filter((k) => name[k]);
    const rows = await runSql<{ 일자: string; 메모: string; 식사량_자세히?: string | null; 변화한점?: string | null }>(
      `SELECT ${keys.map((k) => `${name[k]} AS ${quote(k)}`).join(", ")} FROM ${quote(dbConfig.표)}
       WHERE ${name.사례번호} = ?1 AND ${name.일자} < ?2 ORDER BY ${name.일자} DESC LIMIT ${Math.trunc(count)}`,
      [elder.사례번호, before],
    );
    return rows.reverse().map((r) => ({
      방문일: r.일자, 메모: r.메모,
      식사량: JSON.parse(r.식사량_자세히 || "{}") as TagResult["식사량"], 변화한_점: JSON.parse(r.변화한점 || "[]") as TagResult["변화한_점"],
    }));
  } catch (e) {
    console.error("DB에서 지난 기록을 읽지 못했어요.", e);
    return [];
  }
}

/** 깨진 파일은 건너뛰어요. */
async function fileRecords(elder: Elder) {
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

/** 방문일보다 앞선 기록 중 최근 2번. 저장한 기록이 있으면 같은 날의 견본 대신 써요. */
export async function recentHistory(elder: Elder, before: string, count = 2): Promise<History[]> {
  const byDate = new Map<string, History>(elder.견본_방문.map((v) => [v.방문일, { 방문일: v.방문일, 메모: v.메모 }]));
  for (const r of await savedRecords(elder, before, count))
    byDate.set(r.방문일, { 방문일: r.방문일, 메모: r.메모, 태그: { 식사량: r.식사량, 변화한_점: r.변화한_점 } });
  return [...byDate.values()].filter((h) => h.방문일 < before).sort((a, b) => a.방문일.localeCompare(b.방문일)).slice(-count);
}
