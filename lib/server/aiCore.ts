// 채은 AI 기능 3개(상담 준비 · 오늘의 목록 AI 한 줄 · 연계 추천 카드 문장)가 같이 쓰는 것
// - DB·제미나이를 직접 부르지 않아요 (부르는 일은 aiDb.ts). 그래서 tests/ai.test.ts 에서 가짜 AI로 바로 시험해요.
// - 프롬프트(지시문)는 config/prompts/*.md 에 따로 있어요. 채은님 글을 그 파일에 그대로 넣으면 돼요.

/** 설정값 (모두 가정 · 바꿔도 돼요) */
export const AI_SET = {
  days: 28, // 최근 4주 기록을 읽어요 (채은 점수표 8절 "기간은 최근 4주로 고정")
  maxRecords: 20, // AI에게 보내는 기록 수 (가장 최근 것부터)
  consultMax: 3, // 상담 준비 질문 최대 개수
  questionMax: 120, // 질문 한 개 글자 수
  lineMax: 40, // AI 한 줄 글자 수. 넘으면 빈칸으로 저장 (채은 12/14 · 화면은 25자 안팎)
  lineBatch: 8, // AI 한 줄은 첫 화면 8명만 (채은 12/14 · sw.ts TOP_N 과 같은 값)
  goalMax: 100, // 연계 카드 서비스 목표 글자 수
  detailMax: 300, // 연계 카드 상세내용 글자 수
} as const;

/** 프롬프트 파일에 이 글자가 남아 있으면 아직 채은님 글이 안 들어온 거예요 → AI를 부르지 않아요 */
export const PROMPT_TODO = "채은님 프롬프트 자리";

/** md 파일 글 → 지시문. <!-- 설명 --> 은 빼요. 아직 비었거나 자리 표시만 있으면 null */
export function promptFrom(md: string | null | undefined): string | null {
  const t = (md ?? "").replace(/<!--[\s\S]*?-->/g, "").trim();
  return !t || t.includes(PROMPT_TODO) ? null : t;
}

/** AI에게 보낼 기록 한 건 (방문기록 + 그 기록에서 나온 태그 한 줄씩) */
export type AiRec = {
  기록번호: string; 일자: string; 방식: "방문" | "전화" | null; 메모: string; 저장시각: string;
  변화: { 항목: string; 글: string }[]; // 변화한점 "식사량 나빠짐: 내용" · 거동·낙상 휘청/넘어짐
  체크: string[]; // 체크할점 "항목: 할 일"
  민감?: string[]; // 이 기록에서 긴급이나 "자기방임 의심"이 붙은 체크할점 항목 (AI 한 줄 자료에서 빼요)
};
/** 근거 (실제 기록에 있는 글자) */
export type Basis = { 기록번호: string; 일자: string; 방식: "방문" | "전화" | null; 원문: string };

/** 달라진 기록 = 변화한점이나 체크할점이 하나라도 있는 기록 */
export const changed = (r: AiRec) => r.변화.length > 0 || r.체크.length > 0;

/** 최근 기록 maxRecords 건 (날짜·저장 순서) */
export const latest = (recs: AiRec[], n: number = AI_SET.maxRecords) =>
  [...recs].sort((a, b) => a.일자.localeCompare(b.일자) || a.저장시각.localeCompare(b.저장시각)).slice(-n);

/** AI에게 보내는 자료 글. <기록> 안은 자료일 뿐이라 지시로 읽지 않게 표시해요 */
export function recordsText(recs: AiRec[]) {
  if (!recs.length) return "<기록>\n(없음)\n</기록>";
  const one = (r: AiRec) => [
    `[기록번호 ${r.기록번호} · ${r.일자}${r.방식 ? ` · ${r.방식}` : ""}]`,
    `메모: ${r.메모}`,
    ...(r.변화.length ? [`달라진 점: ${r.변화.map((c) => c.글).join(" / ")}`] : []),
    ...(r.체크.length ? [`챙길 일: ${r.체크.join(" / ")}`] : []),
  ].join("\n");
  return `<기록>\n${recs.map(one).join("\n\n")}\n</기록>`;
}

/** AI 한 줄 자료 (채은 12/14): "달라진 점"만 보내요. 메모·챙길 일은 빼고, 긴급·자기방임 의심이 붙은 항목 줄도 빼요.
 *  보낼 줄이 하나도 없으면 null */
export function changesText(recs: AiRec[]) {
  const lines = recs.flatMap((r) => {
    const keep = r.변화.filter((c) => !(r.민감 ?? []).includes(c.항목));
    return keep.length ? [`[기록번호 ${r.기록번호} · ${r.일자}${r.방식 ? ` · ${r.방식}` : ""}]\n달라진 점: ${keep.map((c) => c.글).join(" / ")}`] : [];
  });
  return lines.length ? `<기록>\n${lines.join("\n\n")}\n</기록>` : null;
}

/** 쓰지 않는 낱말 (채은 12/14). "술"은 낱말로 따로 있을 때만 (수술 OK), "치매안심센터"는 기관 이름이라 OK */
export const BANNED = ["우울", "치매", "진단", "의심", "학대", "방임", "자살", "음주", "알코올", "위험", "심각", "시급"];
export function hasBanned(text: string) {
  const t = text.replaceAll("치매안심센터", "");
  return BANNED.some((w) => t.includes(w)) || /(^|[^가-힣])술/.test(t);
}

/** 글자 비교용: 띄어쓰기·따옴표·말줄임표를 빼요 */
const squash = (t: string) => t.replace(/[\s"'“”‘’…·.,]/g, "");

/** AI가 준 근거 원문이 정말 그 기록 메모에 있는 글자인지 서버에서 확인해요. 맞으면 근거, 아니면 null */
export function checkBasis(recs: AiRec[], id: unknown, quote: unknown): Basis | null {
  if (typeof id !== "string" || typeof quote !== "string") return null;
  const r = recs.find((x) => x.기록번호 === id.trim());
  const q = quote.trim().replace(/^["“'‘]+|["”'’]+$/g, "");
  if (!r || squash(q).length < 2 || !squash(r.메모).includes(squash(q))) return null;
  return { 기록번호: r.기록번호, 일자: r.일자, 방식: r.방식, 원문: q };
}

/** 글 칸 하나: 비었거나 너무 길면 null */
export const textOf = (v: unknown, max: number) => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t && t.length <= max ? t : null;
};

/** 제미나이 한 번 (지시문 · 자료 · 답 형식). 가짜로 바꿔 끼워서 시험해요 */
export type AskAi = (prompt: { system: string; user: string }, schema: object) => Promise<unknown>;

/* ---------- 답 형식 (JSON Schema) ---------- */
const str = { type: "string" };
const obj = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties) });
export const SCHEMA = {
  consult: obj({ 질문: { type: "array", items: obj({ 질문: str, 기록번호: str, 원문: str }) } }),
  line: obj({ 문장: str }),
  link: obj({ 서비스_목표: str, 상세내용: str, 기록번호: str, 원문: str }),
};
