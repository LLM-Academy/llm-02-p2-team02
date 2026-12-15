// 생활지원사 화면 ↔ 메모 처리
// - 기본: lib/mockMemo.ts 의 예시 결과 + 데모 저장소 (1차 시연, 키 없이 돌아가요)
// - NEXT_PUBLIC_CAREGIVER_LIVE=true (.env.local): 재훈 음성 에이전트 서버 기능을 진짜로 불러요
//     어르신 목록 /api/elders · 말하기→글자 /api/transcribe (Deepgram) · 태그 /api/tag (제미나이) · 저장 /api/records (D1 또는 records/ 폴더)
//   이 스위치는 생활지원사 화면만 바꿔요. 전담복지사 화면은 그대로 예시 데이터예요.
import { saveRecord } from "./api";
import { mockMemo } from "./mockMemo";
import type { TagResult } from "./tags.ts";
import type { CaregiverTodo, CheckRequest, Elder, Meal } from "./types";
import type { 기록, 메모결과, 메모보내기 } from "./memoTypes";
import { buildAsk, emptyResult, fromServerAsks, toScreen, toTagResult, urgentWords } from "./voiceLink";

export const LIVE = process.env.NEXT_PUBLIC_CAREGIVER_LIVE === "true";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** 오늘 날짜 2026-12-11 모양 (쓰는 사람 컴퓨터 기준) */
export const todayIso = () => new Date().toLocaleDateString("sv-SE");

type Posted<T> = { ok: true; data: T } | { ok: false; status: number; error: string };
async function post<T>(url: string, body: unknown): Promise<Posted<T>> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, data } : { ok: false, status: res.status, error: data.error || "서버에서 오류가 났어요." };
  } catch {
    return { ok: false, status: 0, error: "서버에 연결하지 못했어요. 인터넷을 확인해 주세요." };
  }
}

/** 확인 요청 (은혜 12/14 · 재훈 app/api/caregiver-requests): 열린 요청 목록 CheckRequest[] */
export async function listRequests(): Promise<CheckRequest[]> {
  const res = await fetch("/api/caregiver-requests", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "확인 요청을 불러오지 못했어요.");
  return data as CheckRequest[];
}
/** 방문 전 알림: 맡은 어르신들의 아직 안 끝난 "다음 방문 확인" 할 일 (GET /api/caregiver-todos · 은혜 12/14) */
export async function listTodos(): Promise<CaregiverTodo[]> {
  const res = await fetch("/api/caregiver-todos", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "방문 전 알림을 불러오지 못했어요.");
  return data as CaregiverTodo[];
}
/** 확인 요청에 답하기 → 남은 열린 요청 목록. 이미 답한 요청이면 409 "이미 답했거나 없는 요청이에요" */
export async function answerRequest(elderId: string, topic: string, text: string): Promise<CheckRequest[]> {
  const r = await post<CheckRequest[]>("/api/caregiver-requests", { elderId, topic, text });
  if (!r.ok) throw Object.assign(new Error(r.error), { status: r.status });
  return r.data;
}

/** 진짜 연결일 때 어르신 목록 (재훈 lib/elders.ts → 화면 모양, app/api/elders) */
export async function listElders(): Promise<Elder[]> {
  const res = await fetch("/api/elders");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "어르신 목록을 불러오지 못했어요.");
  return data;
}

/** 성공한 결과 + 사람에게 물어볼 긴급 낱말 + AI 답에서 뺀 것 */
export type 정리결과 = Extract<메모결과, { 성공: true }> & { 긴급_확인: string[]; 뺀것: string[] };
export type 정리실패 = Extract<메모결과, { 성공: false }>;

/** 메모 → 태그·이유 묻기·업무일지 초안 */
export async function analyze(body: 메모보내기, 기록자: string): Promise<정리결과 | 정리실패> {
  if (!LIVE) {
    await wait(1100);
    const r = mockMemo(body);
    if (!r.성공) return r;
    return { ...r, 긴급_확인: urgentWords(body.메모, r.기록.체크해야할점.flatMap((c) => c.긴급)), 뺀것: [] };
  }
  const res = await post<{ result: TagResult; issues: string[]; urgentHints: string[]; 되묻기?: Parameters<typeof fromServerAsks>[0] }>(
    "/api/tag", { elderId: body.사례번호, visitDate: body.일자, method: body.방식, memo: body.메모 });
  if (!res.ok) {
    const 종류 = res.status === 429 ? "한도 초과" : res.status === 400 && res.error.includes("메모") ? "메모 없음" : "AI 응답 오류";
    return { 성공: false, 오류: { 종류, 안내: `${res.error} 메모는 그대로 있어요.` } };
  }
  const { result, issues, urgentHints } = res.data;
  return {
    성공: true,
    기록: toScreen(result, { 사례번호: body.사례번호, 일자: body.일자, 방식: body.방식, 기록자, 메모: body.메모 }),
    // 재훈 /api/tag 가 되묻기 목록(같나요 포함)을 주면 그걸 쓰고, 없으면 화면에서 만들어요 (이유 줄만)
    되묻기: res.data.되묻기 !== undefined ? fromServerAsks(res.data.되묻기) : buildAsk(result),
    업무일지_초안: { 업무내용: result.업무내용 },
    긴급_확인: urgentHints,
    뺀것: issues,
  };
}

/** 같은 내용을 다시 저장하면 같은 번호를 써서 두 번 들어가지 않게 해요 (재훈 VoiceRecord 와 같은 방법) */
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
};
const last = { body: "", id: "" };
async function saveLive(elderId: string, visitDate: string, method: string, memo: string, result: TagResult | null, notUrgent: string[], fields: Record<string, unknown> = {}) {
  // result 가 없으면 [메모만 저장]: 재훈 /api/records 에 memoOnly: true 로 보내면 태그 없이 메모만 저장돼요 (12/14)
  const record = result ? { elderId, visitDate, method, memo, result, notUrgent, fields } : { elderId, visitDate, method, memo, memoOnly: true };
  const body = JSON.stringify(record);
  if (last.body !== body) Object.assign(last, { body, id: newId() });
  const res = await post<{ where: "DB" | "파일"; unsaved: string[] }>("/api/records", { ...record, id: last.id });
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

const MEALS: Meal[] = ["소량", "보통", "많음"];
export const md = (iso: string) => { const [, m, d] = iso.split("-"); return `${+m}/${+d}`; };
/** 진짜 저장 뒤 화면 목록에 붙일 어르신 (다시 불러오지 않고 한 줄만 더해요) */
const withRecord = (e: Elder, iso: string, meal: Meal | null, text: string): Elder => ({ ...e, records: [...e.records, { date: md(iso), meal, text }] });

export type 저장결과 = { elder: Elder; where: "DB" | "파일" | "데모"; unsaved: string[] };

/** 확인한 결과 저장. notUrgent: 사람이 "긴급 아니에요"라고 답한 종류
 *  물은항목: 이번에 이유를 물은(또는 "같나요"로 확인한) 항목들 — 데모에서는 첫 항목의 이유를 전담복지사 화면 "원인"으로 보내요 */
export async function save(e: Elder, r: 기록, 업무내용: string, 물은항목: string[], notUrgent: string[]): Promise<저장결과> {
  const 긴급 = r.체크해야할점.flatMap((c) => c.긴급)[0] ?? null;
  const meal = MEALS.includes(r.식사량.양.값 as Meal) ? (r.식사량.양.값 as Meal) : null;
  if (LIVE) {
    // 제13호 칸(발생·발견 시각, 발견자, 장소)은 생활지원사 화면에서 받지 않아요 → 전담복지사 화면에서 채워요 (12/11 은혜 결정)
    const out = await saveLive(e.id, r.일자, r.방식, r.메모.trim(), toTagResult(r, 업무내용), notUrgent);
    return { elder: withRecord(e, r.일자, meal, r.메모.trim()), ...out };
  }
  // 전담복지사 화면 "원인"은 한 줄이라, 식사량을 물었으면 식사량 이유를, 아니면 처음 물은 항목의 이유를 보내요
  const 고른항목 = 물은항목.includes("식사량") ? "식사량" : 물은항목[0];
  const 물은 = 고른항목 ? r.변화한점.find((v) => v.항목 === 고른항목) : null;
  const 이유 = 물은 && 물은.이유.length ? 물은.이유.map((x) => (x === "기타" && 물은.이유_원문 ? 물은.이유_원문 : x)).join(", ") : null;
  const out = await saveRecord({
    elderId: e.id,
    text: r.메모.trim(),
    reason: 이유 === "모름" ? "모르겠어요" : 이유,
    tags: {
      meal,
      state: Object.entries(r.상태).filter(([, v]) => v.값 !== "언급 없음").map(([k, v]) => `${k} ${v.값}`).join(", "),
      change: r.변화한점.map((v) => `${v.항목} ${v.방향}`).join(", "),
      check: r.체크해야할점.map((c) => c.할_일).join(" / "),
    },
    worklog: 업무내용,
    emergency: 긴급 ? { type: 긴급 } : null,
    // 방문 전 알림 (B 요구사항 버전 3 UI-8-2): 이번 기록의 "다음 방문 확인" 할 일 → 다음에 이 어르신을 고르면 보여 줘요
    todos: r.체크해야할점.filter((c) => c.누가 === "다음 방문 확인").map((c) => c.할_일),
    direct: r.체크해야할점.some((c) => c.직접_표시?.length),
    way: r.방식 === "전화" ? "전화" : "방문",
  });
  return { elder: out.elder, where: "데모", unsaved: [] };
}

/** [못 만났어요] — AI를 부르지 않고 저장해요. 통화 상대는 "연락 안 됨" */
export async function saveMissed(e: Elder, 일자: string, 방식: string, 결과: string): Promise<저장결과> {
  const text = `(못 만남 · ${방식}) ${결과}`;
  if (LIVE) {
    // [못 만났어요]: 메모와 태그 없이 안전확인 결과만 저장해요 (재훈 /api/records 의 missed). 시도할 때마다 새 기록이에요
    const res = await post<{ where: "DB" | "파일"; unsaved: string[] }>("/api/records", { elderId: e.id, visitDate: 일자, method: 방식, missed: 결과, id: newId() });
    if (!res.ok) throw new Error(res.error);
    return { elder: withRecord(e, 일자, null, text), ...res.data };
  }
  const out = await saveRecord({ elderId: e.id, text, reason: null, tags: { meal: null, state: "", change: "", check: "연락이 안 됨. 1시간 뒤 다시 연락" }, worklog: "", emergency: null, way: 방식 === "전화" ? "전화" : "방문" });
  return { elder: out.elder, where: "데모", unsaved: [] };
}

/** 메모만 저장 (AI가 실패했을 때) — 태그 없이 메모 원문만 */
export async function saveMemoOnly(e: Elder, 일자: string, 방식: string, 메모: string): Promise<저장결과> {
  if (LIVE) {
    const out = await saveLive(e.id, 일자, 방식, 메모.trim(), null, []);
    return { elder: withRecord(e, 일자, null, 메모.trim()), ...out };
  }
  const out = await saveRecord({ elderId: e.id, text: `${메모.trim()} (${방식} · AI 정리 전)`, reason: null, tags: { meal: null, state: "", change: "", check: "" }, worklog: "", emergency: null, way: 방식 === "전화" ? "전화" : "방문" });
  return { elder: out.elder, where: "데모", unsaved: [] };
}
