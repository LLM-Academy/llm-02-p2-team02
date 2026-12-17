// 시연용 가짜 데이터와 가짜 에이전트 결과 (USE_MOCK 일 때만 써요)
// - 어르신·메모는 모두 가상이에요. 실제 개인정보를 넣지 않아요 (공개 저장소).
// - AI 결과는 미리 정한 예시와 아주 간단한 규칙이에요. 실제 에이전트(신은혜·정채은 담당)가 오면 lib/api.ts 에서 바꿔요.
// - 저장한 내용은 이 브라우저의 localStorage 에만 남아요. 그래서 생활지원사 화면에서 저장하면 같은 브라우저의 전담복지사 화면에 보여요.
import type {
  AgentLog, AlertCheck, Ask, CheckRequest, Dashboard, GroupCandidate, VisitQuestion, LinkRec, Elder, Emergency, EmergencyStatus, Feedback, Form13,
  Meal, MemoResult, News, NoContact, RegisterInput, SaveRecordInput, TodayItem, VisitRecord,
} from "./types";
// 해나 님 달서구 240명 더미데이터 (2026-12-11 통합본) → scripts/make_demo_data.py 로 만든 화면용 파일
import demo from "./demoData.json" with { type: "json" };
import CASE_DATA from "./caseData.json" with { type: "json" };
import CASE_PLAN_DATA from "./casePlan.json" with { type: "json" };
// 임시 태그 10명 (비서 1 결과가 오면 바꿔요) · 점수는 서버와 같은 계산(score.ts)을 그대로 써요
import { TEMP_CAUSES, TEMP_TAGS, questionOf } from "./tempTags.ts";
import { splitCause } from "./links.ts";
import { TODAY_LIST } from "./todayList.ts"; // 오늘의 목록 15명 (혜림이 준 표 · 12/16)
import { compareScored, scoreElder, worseSpan, worseStreaks, type ChangeEv, type Ev, type FallEv, type ScoreElder, type Scored } from "./server/score.ts";

type DemoElder = Elder & { avatar: string };
export type Case = { kind: string; elderId: string; iso: string; date: string; todo: string; draft?: boolean; overdue?: boolean; note?: string; due?: string; far?: "next" | "past" };
const DEMO = demo as unknown as {
  meta: { source: string; iso: string; md: string; label: string; gu: string; count: number; records: number };
  elders: DemoElder[]; today: TodayItem[]; emergencies: Emergency[]; noContact: NoContact[]; news: News[]; cases: Case[];
  orgs: Record<string, Org[]>; welfare: Org[];
};
export const DEMO_META = DEMO.meta;

/* ---------- 날짜 (가상) ---------- */
// 기준일 = 더미데이터의 마지막 기록 날 (12/15 화). 데이터가 이 날까지 있어요
export const DEMO_TODAY = { md: DEMO.meta.md, label: DEMO.meta.label, iso: DEMO.meta.iso };
const BASE_M = Number(DEMO_TODAY.md.split("/")[0]);
// "1/2"처럼 해가 바뀌는 날짜도 맞게 (기준일보다 6달 이상 앞이면 다음 해 · 12월에 보는 6/11은 내년 6월)
const toDate = (md: string) => { const [m, d] = md.split("/").map(Number); return new Date(m <= BASE_M - 6 ? 2027 : 2026, m - 1, d); };
export const daysSince = (md: string) => Math.round((+toDate(DEMO_TODAY.md) - +toDate(md)) / 864e5);
export const addDays = (md: string, n: number) => { const t = toDate(md); t.setDate(t.getDate() + n); return `${t.getMonth() + 1}/${t.getDate()}`; };
export const nowHM = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; };

/* ---------- 고정 목록 ---------- */
export const EMERGENCY_TYPES = ["사망", "사고(부상·입원)", "학대 의심", "연락 두절", "급격한 건강악화", "종사자 안전 위협", "자살 관련 표현", "자살 시도", "서비스 거부", "실종", "재난"];
export const EMERGENCY_KINDS = "사망 / 사고(부상·입원) / 학대 의심 / 연락 두절 / 급격한 건강악화 / 종사자 안전 위협 / 자살 관련 표현 / 자살 시도 / 서비스 거부 / 실종 / 재난"; // B 요구사항 v1 (12/11) 11가지
export const ASK_MEAL: Ask = { // 신은혜 예시 (12/9)
  question: "식사량이 줄었네요. 어르신이 이유를 말씀하셨나요?",
  options: ["입맛이 없대요", "씹기 힘들대요", "아프대요", "기분이 처져 보여요", "장보기·식사 준비가 어려워요", "돈이 부족해 보여요", "모르겠어요"],
};
export const NEXT_ACTIONS = ["생활지원사에게 확인 요청", "방문 상담", "제공계획 변경 검토", "사례실무회의 안건", "수시 재사정 검토", "연계 추천 보기"]; // B 요구사항 D-2
export const FEEDBACK_WHY = ["이미 전화로 확인함", "기록이 잘못됨", "더 급함"];
export const FORM13_TYPES = ["위기 예방(대응) 사례", "자살/자살시도", "고독사", "실종", "재난", "기타"];

type Sample = { text: string; meal: Meal | null; state: string; change: string; check: string; ask: Ask | null; emergency?: string };
export const SAMPLES: Sample[] = [
  { text: "점심을 반 정도만 드셨어요. 다른 말씀은 없으셨어요.", meal: "소량", state: "특별한 말씀 없음", change: "지난주보다 식사량 줄어듦", check: "식사량 줄어든 이유 살펴보기", ask: ASK_MEAL },
  { text: "점심은 반 정도 드셨어요. 무릎이 아프다고 하셔서 계단 조심하시라고 말씀드렸어요.", meal: "소량", state: "무릎 통증 호소", change: "지난주보다 식사량 줄어듦", check: "무릎 통증 계속되는지 다음 방문 때 확인", ask: null },
  { text: "식사 잘 하셨고 기분도 좋아 보이셨어요. 복지관 노래교실에 가 보고 싶다고 하셨어요.", meal: "보통", state: "기분 좋음", change: "바깥 활동에 관심 생김", check: "복지관 프로그램 안내 필요", ask: null },
  { text: "요즘 혼자 있으면 쓸쓸하다고 하셨어요. 밥은 조금 드셨어요.", meal: "소량", state: "외로움 표현", change: "쓸쓸하다는 말이 처음 나옴", check: "정서 상태 살펴보기", ask: null },
  { text: "어르신이 화장실에서 넘어지셔서 119 불렀어요. 병원으로 가셨어요.", meal: null, state: "넘어져 병원으로 이송", change: "갑작스러운 사고", check: "입원 여부와 보호자 연락 확인", ask: null, emergency: "사고(부상·입원)" },
];

// 사회참여 기관: data/ 폴더의 대구시 공개 데이터 (이름·주소). 경로당은 주소의 법정동이 같은 곳을 골랐어요 (실제는 B의 동 매칭 파일)
export type Org = { name: string; address: string; kind: "경로당" | "복지관" };
export const ORGS: Record<string, Org[]> = DEMO.orgs;
export const WELFARE: Org[] = DEMO.welfare;
// 프로그램 종류 5가지는 사업안내 사회참여지원 분류 (B 요구사항 F-4). 프로그램 이름은 더미
export const PROGRAMS: [string, string][] = [["사회관계활동", "말벗 모임"], ["여가문화활동", "노래교실"], ["평생교육활동", "스마트폰 배움"], ["자조모임 활동지원", "이웃 모임"], ["기타사회참여활동", "동네 봉사"]];
// 사례 일정: 해나님 최종본(12/14)의 날짜로 계산 (기준일 12/15 · 앞으로 30일 안). 재사정 = 제공기간_종료 / 모니터링 = 마지막_모니터링일 + 일반 6개월·중점 4개월 / 중지 = 시작일 + 예정기간 / 사후관리 = 종결일 + 6개월
export const CASES: Case[] = CASE_DATA as Case[];
// 달력에서 다른 달을 볼 때만 쓰는 것: next = 30일보다 뒤의 일정 (한 사람당 다음 한 번) / past = 마지막으로 한 날 (더미데이터에 사람마다 한 번만 있어요)
export const CASE_PLAN: Case[] = CASE_PLAN_DATA as Case[];

/* ---------- 긴급 카드 안내 기관 (B 요구사항 v1 12/11 · 맨 끝 표와 F-5 특화지원 표, 공공 정보) ---------- */
export type Agency = { name: string; tel: string; addr: string };
const SOUTH: Agency = { name: "대구남부노인보호전문기관", tel: "053-472-1389", addr: "대구광역시 남구 봉덕로 41, 2층" };
const NORTH: Agency = { name: "대구북부노인보호전문기관", tel: "053-357-1389", addr: "대구광역시 서구 달서로 284(원대동3가), 4층" };
export const ELDER_PROTECT: Record<string, Agency> = { 중구: NORTH, 동구: NORTH, 서구: NORTH, 북구: NORTH, 남구: SOUTH, 수성구: SOUTH, 달서구: SOUTH, 달성군: SOUTH };
export const MENTAL_CENTER: Record<string, Agency> = {
  중구: { name: "중구정신건강복지센터", tel: "053-256-2900", addr: "대구광역시 중구 태평로45 중구보건소 3층" },
  동구: { name: "동구정신건강복지센터", tel: "053-983-8340", addr: "대구광역시 동구 동촌로 79 동구보건소 4층" },
  서구: { name: "서구정신건강복지센터", tel: "053-564-2595", addr: "대구광역시 서구 북비산로 71길 7 3층" },
  남구: { name: "남구정신건강복지센터", tel: "053-628-5863", addr: "대구광역시 남구 영선길 34 남구보건소 4층" },
  북구: { name: "북구정신건강복지센터", tel: "053-353-3631", addr: "대구광역시 북구 침산남로9길 27, 2층" },
  수성구: { name: "수성구정신건강복지센터", tel: "053-756-5860", addr: "대구광역시 수성구 수성로 213 수성구보건소 별관 4층" },
  달서구: { name: "달서구정신건강복지센터", tel: "053-637-7852", addr: "대구광역시 달서구 월성로 77, 달서건강복지관 3층" },
  달성군: { name: "달성군정신건강복지센터", tel: "053-643-0199", addr: "대구광역시 달성군 옥포읍 비슬로 458길 6-2 3층" },
};
export const guOf = (e: Elder) => e.gu ?? DEMO.meta.gu;
// 제13호 초안을 만드는 긴급은 2가지뿐 (시연 범위, 채은 결정 · B 요구사항 A)
export const FORM13_KINDS = ["사고(부상·입원)", "급격한 건강악화"];

/* ---------- 가상 어르신 ---------- */
export const SIM_ELDER = () => {
  const db = loadDB();
  return db.today[0]?.elderId ?? db.elders[0]?.id;
};
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** 방문 전 알림 예시 (더미): 실제로는 지난 기록의 "다음 방문 확인" 할 일을 은혜가 재훈 DB에서 꺼내 줘요.
 *  지금은 더미 기록에 할 일 칸이 없어서, 마지막 두 기록이 모두 "소량"인 분만 식사량 확인 한 줄을 붙여요 (직접 계산) */
const withTodos = (e: Elder): Elder => {
  const [a, b] = e.records.slice(-2);
  return a?.meal === "소량" && b?.meal === "소량" ? { ...e, visitTodos: [{ date: b.date, text: "식사량이 두 번 연속 소량이었어요. 이번에 드시는 양 다시 보기 (예시)" }] } : e;
};
const seedElders = (): Elder[] => clone(DEMO.elders).map(withTodos);
const seedNews = (): News[] => clone(DEMO.news);
const seedNoContact = (): NoContact[] => clone(DEMO.noContact);
// 더미데이터의 "긴급=예" 기록 중 기준일 7일 안 (이미 처리된 것) · 종류는 메모 낱말로 어림한 시연값
const seedEmergencies = (elders: Elder[]): Emergency[] => clone(DEMO.emergencies).map((em) => {
  const e = elders.find((x) => x.id === em.elderId);
  return e && FORM13_KINDS.includes(em.type) ? { ...em, form13: draftForm13(em, e) } : em;
});

/* ---------- 프로필 캐릭터 (public/avatars/*.webp · 가상 캐릭터, 할머니 10 · 할아버지 20) ----------
   더미데이터의 성별에 맞춰 번호 순서로 돌려 배정해요 (시연용) */
const AV: Record<string, string> = Object.fromEntries(DEMO.elders.map((e) => [e.id, e.avatar]));
const NM: Record<string, string> = Object.fromEntries(DEMO.elders.map((e) => [e.id, e.name ?? ""]));
export const avatarOf = (id: string) => `/avatars/${AV[id] ?? "grandma-10"}.webp`;
/** 화면에 쓰는 이름: 더미데이터의 가명 (모두 가상 인물) */
export const nameOf = (id: string): string => (NM[id] ? `${NM[id]} 어르신` : `가상 어르신 ${id}`);

/** 실제 DB 연결일 때 (NEXT_PUBLIC_USE_MOCK=false, 재훈 12/14 요청)
 *  1) 날짜: 가상 날짜(12/15) 대신 오늘 실제 날짜 — 서버와 하루 어긋나지 않게
 *  2) 이름: 대시보드 elders[].name (DB 가명)을 써요 */
export function applyLive(elders: Elder[]) {
  const d = new Date(), iso = d.toLocaleDateString("sv-SE");
  Object.assign(DEMO_TODAY, { iso, md: `${d.getMonth() + 1}/${d.getDate()}`, label: `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]})` });
  for (const e of elders) if (e.name) NM[e.id] = e.name;
}

/* ---------- 계산 도우미 (화면에서도 써요) ---------- */
export const lastRecord = (e: Elder) => e.records.at(-1);
export const svcOf = (e: Elder) => e.svc ?? "서비스중";
// 새 대상자: 시작한 지 30일 안 (데모 임시값 · 떼는 시점은 2단계 미정)
export const isNewcomer = (e: Elder) => Boolean(e.start && daysSince(e.start) <= 30);
export const doneToday = (e: Elder) => lastRecord(e)?.date === DEMO_TODAY.md;
export const memos = (e: Elder) => e.records.filter((r) => r.text);
// 전화처럼 식사량이 없는 기록은 건너뛰고 셉니다
export const lowStreak = (e: Elder) => { let n = 0; for (let i = e.records.length - 1; i >= 0; i--) { const m = e.records[i].meal; if (!m) continue; if (m !== "소량") break; n++; } return n; };
export const usualMeal = (e: Elder) => {
  const c: Record<string, number> = {};
  e.records.forEach((r) => { if (r.meal && r.meal !== "소량") c[r.meal] = (c[r.meal] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || null;
};
/* ---------- B. 오늘의 목록 (B 요구사항 버전 2 · 채은 2단계 무게) ----------
   기록이 들어올 때마다 그 어르신만 다시 계산해요. 임시 태그가 붙은 10명은 여러 항목을, 나머지는 식사량만 봐요
   (A 태그 "변화한 점" 칸이 아직 비어 있어서, 식사량 "소량"이 든 주를 "나빠짐"으로 봐요 · 시연용).
   채은 12/14: 주는 "소량" 글자가 아니라 변화한 점의 "나빠짐"으로 세요 → 원래 적게 드시는 분(평소 칸에 "원래 식사량이 적어")은
   소량이어도 나빠짐이 아니라서 빼요. 태그가 붙은 실제 DB에서는 서버가 "나빠짐"으로 세요.
   점수 = 기본 무게 3 × 이어진 주 배수 (1주 ×1, 2주 ×3, 3주 ×4, 4주 ×5). 최근 4주를 달력 주(월~일)로 세고,
   식사량 기록이 없는 주는 건너뛰고, "소량"이 없는 주가 나오면 끊겨요. 점수가 같으면 중점돌봄군이 위. */
const WEEK_MUL = [0, 1, 3, 4, 5];
export const TOP_N = 8; // 첫 화면 인원 = 연계 추천을 미리 만드는 인원 (기관 설정값)
export const UP_STEPS = 3; // "↑ 방금 올라옴"을 붙이는 계단 수 (설정값)
const MON0 = +new Date(2026, 0, 5); // 2026-01-05 월요일
const weekNo = (md: string) => { const t = toDate(md); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return Math.round((+t - MON0) / 6048e5); };
export const lt = (a: string, b: string) => +toDate(a) < +toDate(b);
/** 그 주 일요일 ("이번 주 제외"가 풀리는 날) */
export const sundayOf = (md: string) => addDays(md, 6 - ((toDate(md).getDay() + 6) % 7));
const cutText = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n).trimEnd()}…`);
type Seen = (r: VisitRecord) => boolean;
/** 평소 칸의 식사 이야기 (첫 구절). 예: "끼니를 거르지 않고 직접 차려 드심" */
export const usualMealText = (e: Elder) => (e.usual ?? "").split(",")[0].trim() || null;
const usuallyLittle = (e: Elder) => /원래 식사량이 적/.test(e.usual ?? "");
export function mealSignal(e: Elder, seen: Seen = () => true) {
  if (usuallyLittle(e)) return null; // 평소에도 적게 드시는 분: "소량"이 나빠짐이 아니에요
  const recs = e.records.filter((r) => r.meal && seen(r)), cw = weekNo(DEMO_TODAY.md);
  let n = 0, since = "", last: VisitRecord | undefined;
  for (let w = cw; w > cw - 4; w--) {
    const inW = recs.filter((r) => weekNo(r.date) === w);
    if (!inW.length) continue;
    const lows = inW.filter((r) => r.meal === "소량");
    if (!lows.length) break;
    n++; since = lows[0].date; last = last ?? lows[lows.length - 1];
  }
  return n && last ? { weeks: n, since, score: 3 * WEEK_MUL[n], last, usual: usualMealText(e) } : null;
}
/* ---------- 여러 항목 (임시 태그가 붙은 10명) ---------- */
export type ItemMark = { r: VisitRecord; item: string; dir: "나빠짐" | "좋아짐" | "괜찮음"; quote: string; extra: string[] };
export const hasTags = (e: Elder) => e.marks ? e.marks.length > 0 : Boolean(TEMP_TAGS[e.id]); // marks = 서버가 준 실제 태그 (재훈 12/15)
const isoOf = (md: string) => { const t = toDate(md); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
/** 기록마다 붙은 항목. 시연 중 새로 저장한 기록은 태그가 없어서 식사량만 봐요 */
export function itemMarks(e: Elder, seen: Seen = () => true): ItemMark[] {
  if (e.marks) return e.marks.flatMap((m): ItemMark[] => { const r = e.records[m.rec]; return r && seen(r) ? [{ r, item: m.item, dir: m.dir, quote: m.quote, extra: m.extra }] : []; });
  const tags = TEMP_TAGS[e.id] ?? [];
  return e.records.filter(seen).flatMap((r) => {
    const mine = tags.filter((t) => t[0] === r.date && r.text.includes(t[3])).map(([, item, dir, quote, ...extra]): ItemMark => ({ r, item, dir, quote, extra }));
    if (mine.some((m) => m.item === "식사량") || !r.meal) return mine;
    return [...mine, { r, item: "식사량", dir: r.meal === "소량" && !usuallyLittle(e) ? "나빠짐" : "괜찮음", quote: r.text, extra: [] }];
  });
}
function scoreInput(e: Elder, seen?: Seen): ScoreElder {
  const marks = itemMarks(e, seen);
  const ev = (m: ItemMark): Ev => ({ day: isoOf(m.r.date), saved: `${isoOf(m.r.date)} ${m.r.time ?? ""}`, recId: String(e.records.indexOf(m.r)), way: m.r.way ?? null, quote: m.r.text });
  return {
    id: e.id, group: e.group, usual: e.usual,
    changes: marks.filter((m) => m.dir !== "괜찮음").map((m): ChangeEv => ({ ...ev(m), item: m.item, dir: m.dir, cmp: m.extra.includes("더") ? "더 나빠짐" : null, state: m.extra.includes("나쁨") ? "나쁨" : null })),
    falls: marks.flatMap((m): FallEv[] => m.extra.includes("휘청") ? [{ ...ev(m), kind: "휘청", injured: false }] : m.extra.includes("다친넘어짐") ? [{ ...ev(m), kind: "넘어짐", injured: true }] : []),
    neglect: marks.filter((m) => m.extra.includes("확인")).map(ev),
  };
}
const scoredOf = (e: Elder, seen?: Seen): Scored | null => scoreElder(scoreInput(e, seen), DEMO_TODAY.iso);
/** 항목마다 나빠짐이 이어진 주 (점수와 같은 방법으로 세요). 태그가 없는 분은 식사량만 */
export function worseWeeks(e: Elder): Record<string, { n: number; since: string }> {
  if (!hasTags(e)) { const m = mealSignal(e); return m ? { 식사량: { n: m.weeks, since: m.since } } : {}; }
  const out: Record<string, { n: number; since: string }> = {};
  for (const m of itemMarks(e)) if (daysSince(m.r.date) <= 27 && m.item !== "자기방임 의심") { if (m.dir === "나빠짐") out[m.item] ??= { n: 1, since: m.r.date }; else if (m.dir === "좋아짐") delete out[m.item]; }
  for (const x of e.marks ? e.worseStreaks ?? [] : worseStreaks(scoreInput(e), DEMO_TODAY.iso)) out[x.항목] = { n: x.주, since: x.시작.split("-").slice(1).map(Number).join("/") }; // 2주부터는 서버 계산 그대로
  return out;
}
const itemOfReason = (t: string) => /^(휘청|넘어|4주 안)/.test(t) ? "거동·낙상" : TOPICS.find((x) => t.startsWith(x)) ?? "복약·음주";
const LISTED = new Map(TODAY_LIST.map((x, i) => [x.id, { i, score: x.score }])); // 표의 순서와 점수
/** 표의 점수 - 임시 태그로 센 점수. 새 메모가 들어오면 이 차이는 그대로 두고 늘어난 만큼만 올라가요 */
const gapOf = (id: string) => { const l = LISTED.get(id), e = DEMO.elders.find((x) => x.id === id); return l && e ? l.score - (scoredOf(e)?.score ?? 0) : 0; };
function rowOf(e: Elder, seen?: Seen): TodayItem | null {
  if (hasTags(e)) {
    const s = scoredOf(e, seen); if (!s) return null;
    const item = itemOfReason(s.reason), r = e.records[Number(s.recordId)];
    const quote = [...itemMarks(e, seen)].reverse().find((m) => m.r === r && m.item === item)?.quote ?? r.text;
    return { elderId: e.id, rank: 0, score: s.score == null ? null : s.score + gapOf(e.id), yesterdayRank: null, reason: s.reason, evidence: s.evidence, item, proof: Number(s.recordId),
      tie: { worse: s.worse, order: s.order, first: s.first }, ai: cutText(sentences(r.text).find((x) => x.includes(quote.replace(/["“”]/g, ""))) ?? quote, 26) };
  }
  const s = mealSignal(e, seen); if (!s) return null;
  const us = s.usual ? `, 평소: ${s.usual}` : "";
  return {
    elderId: e.id, rank: 0, score: s.score, yesterdayRank: null, item: "식사량", proof: e.records.indexOf(s.last),
    tie: { worse: 0, order: 1, first: isoOf(s.since) },
    // 채은 12/14: "식사량 4주 연속 나빠짐 (11/27부터, 평소: 하루 세 끼)" — 평소에는 그분의 평소 칸 내용
    reason: s.weeks >= 2 ? `식사량 ${worseSpan(s.weeks)} (${s.since}부터${us})` : `식사량 나빠짐 (${s.since}${us})`,
    evidence: `근거: ${s.last.date} ${s.last.way ?? "기록"} "${cutText(s.last.text, 48)}"`,
    ai: aiLine(e, s.last),
  };
}

/* ---------- AI 화면 (채은 12/14) · 예시 모드에서는 기록 글에서 뽑은 예시 문장이에요 (비서 2 연결 전) ---------- */
const sentences = (t: string) => t.split(/(?<=[.?!요다])\s+/).map((x) => x.replace(/["“”]/g, "").trim()).filter(Boolean);
const MEAL_RE = /드셨|드시|숟갈|입맛|끼니|밥|반찬|식사|죽/;
/** 오늘의 목록 AI 한 줄 (25자 안팎). 예시: 가장 최근 "나빠짐" 기록에서 식사 이야기 한 문장 */
function aiLine(e: Elder, last: VisitRecord): string {
  const hit = sentences(last.text ?? "").find((x) => MEAL_RE.test(x));
  return hit ? cutText(hit, 26) : "";
}
/** 기록에서 먼저 보여 줄 한 문장: 달라진 점의 근거 → 식사 이야기 → 첫 문장 (원문 그대로, 나머지는 [전체 보기]) */
export function keySentence(e: Elder, r: VisitRecord, item?: string): string {
  const all = r.text.split(/(?<=[.?!])\s+/).filter(Boolean), marks = itemMarks(e, (x) => x === r).filter((m) => m.dir === "나빠짐" && m.quote !== r.text);
  const mine = marks.find((m) => m.item === item), urgent = !mine && all.find((x) => /넘어지|넘어져|못 일어|119|구급|쓰러|입원/.test(x)); // 큰일은 먼저 보여요
  if (urgent) return urgent;
  const q = (mine ?? marks[0])?.quote;
  return (q && all.find((x) => x.includes(q))) || all.find((x) => MEAL_RE.test(x)) || all.find((x) => x.length > 8) || r.text;
}
/** [상담 준비] 질문 규칙 (예시): 최근 4주 기록에 이런 말이 있으면 이 질문을 드려요 */
const ASK_RULES: { re: RegExp; q: string }[] = [
  { re: /틀니|잇몸|씹|치과/, q: "치과에 함께 가실 분이 있으세요?" },
  { re: /넘어|휘청|다리|무릎|지팡이|못 걸|걷/, q: "집 안에서 걸으실 때 불편한 곳이 있으세요?" },
  { re: /말씀이 적|우울|외롭|기운이 없|누워|잠을 못|적적/, q: "요즘 마음은 어떠세요? 잠은 잘 주무세요?" },
  { re: /경로당|복지관|안 나가|안 가셨/, q: "요즘 경로당이나 복지관에 안 가시는 이유가 있으세요?" },
  { re: /아프|아파|병원|통증|약을/, q: "어디가 불편하신지, 병원은 다녀오셨어요?" },
  { re: MEAL_RE, q: "요즘 식사는 누가 챙겨 드려요? 입맛은 어떠세요?" },
];
/** 상담 준비: 만나서 여쭤볼 질문 2~3개 + 근거 한 줄. 달라진 기록이 없으면 빈 목록 */
export function visitQuestions(e: Elder): VisitQuestion[] {
  const recent = e.records.filter((r) => r.text && daysSince(r.date) <= 28);
  const changed = recent.filter((r) => r.meal === "소량" || ASK_RULES.slice(0, 5).some((x) => x.re.test(r.text!)));
  const out: VisitQuestion[] = [];
  for (const rule of ASK_RULES) {
    if (out.length >= 3) break;
    const r = [...changed].reverse().find((x) => rule.re.test(x.text!));
    const s1 = r && sentences(r.text!).find((x) => rule.re.test(x));
    if (r && s1) out.push({ q: rule.q, why: `${r.date} ${r.way ?? "기록"} "${cutText(s1, 34)}"` });
  }
  return out;
}
/** 돌봄군 전환 후보 (일반 → 중점만 · 매주 월요일에 계산 · 예시 규칙): 지난주 월요일까지 4주 기록에서 신체 문항이 나빠진 말 */
const BODY_RULES: { re: RegExp; item: string }[] = [
  { re: /넘어지|넘어졌|휘청|못 걸|거동|일어나지 못|일어나기 힘/, item: "P-4 하지기능" },
  { re: /병원에 입원|응급실|숨이 차|숨차/, item: "P-7 질병상태" },
  { re: /씻지 못|목욕을 못|씻기 힘/, item: "P-1 청결위생" },
  { re: /소변|대변|기저귀|실수하/, item: "P-3 배변" },
];
export function groupCandidates(elders: Elder[]): GroupCandidate[] {
  const mon = addDays(sundayOf(DEMO_TODAY.md), -6);
  const out: GroupCandidate[] = [];
  for (const e of elders) {
    if (e.group !== "일반" || svcOf(e) !== "서비스중") continue;
    const recs = e.records.filter((r) => r.text && !lt(mon, r.date) && daysSince(r.date) <= 28 + daysSince(mon));
    for (const r of [...recs].reverse()) {
      const rule = BODY_RULES.find((x) => x.re.test(r.text!));
      const s1 = rule && sentences(r.text!).find((x) => rule.re.test(x));
      if (rule && s1) { out.push({ elderId: e.id, item: rule.item, date: r.date, phrase: cutText(s1, 30) }); break; }
    }
  }
  return out;
}
/** 하반기(7월 1일부터) 검사를 안 한 분 · 사후관리 중인 분은 빼요 */
export function untested(elders: Elder[]) {
  const kinds = ["우울", "기억력", "낙상"] as const;
  const live = elders.filter((e) => svcOf(e) === "서비스중");
  return Object.fromEntries(kinds.map((k) => [k, live.filter((e) => !e.tests?.[k] || e.tests[k] < "2026-07-01").map((e) => e.id)])) as Record<(typeof kinds)[number], string[]>;
}
function order(rows: TodayItem[], elders: Elder[]) {
  // 점수가 같을 때도 서버와 같은 순서: 중점 > 더 나빠짐 > 항목 순서(거동·낙상 → 식사량 → 기분·정서 → 기억·인지) > 먼저 시작된 분
  const key = (x: TodayItem) => ({ elderId: x.elderId, score: x.score, focus: elders.find((e) => e.id === x.elderId)?.group === "중점" ? 1 : 0, ...(x.tie ?? { worse: 0, order: 9, first: "" }) }) as Scored;
  // 점수가 같으면 표에 있는 분은 표의 순서대로
  const at = (x: TodayItem) => LISTED.get(x.elderId)?.i ?? 99;
  return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || at(a) - at(b) || compareScored(key(a), key(b))).map((x, i) => ({ ...x, rank: i + 1 }));
}
function buildToday(elders: Elder[], seen: Seen) {
  return order(elders.filter((e) => svcOf(e) === "서비스중" && LISTED.has(e.id)).map((e) => rowOf(e, seen)).filter((x): x is TodayItem => Boolean(x)), elders);
}
/** 새 기록이 들어온 그 어르신만 다시 계산해서 순서를 고쳐요. 붙는 표시: ↑ 방금 올라옴 / ● 새로 들어옴 / ● 다시 들어옴 */
function rescore(db: Dashboard, elderId: string, at: string, signal: boolean, seen?: Seen) {
  const e = db.elders.find((x) => x.id === elderId); if (!e) return null;
  const old = db.today.find((x) => x.elderId === elderId), oldRank = old?.rank ?? null;
  // 표에 없던 분은 새로 나빠진 기록이 들어올 때만 목록에 올라와요
  const row = svcOf(e) === "서비스중" && (old || signal || LISTED.has(elderId)) ? rowOf(e, seen) : null;
  db.today = order([...db.today.filter((x) => x.elderId !== elderId), ...(row ? [{ ...old, ...row, prevRank: oldRank, up: old?.up, fresh: old?.fresh, back: old?.back }] : [])], db.elders);
  db.builtAt = `${DEMO_TODAY.md} ${at}`;
  const me = db.today.find((x) => x.elderId === elderId);
  let note = "";
  if (me) {
    const fb = db.feedback[elderId];
    if (fb?.kind === "확인" && signal) { me.back = fb.date; me.up = undefined; delete db.feedback[elderId]; note = `● 다시 들어옴 (${fb.date} 확인함)`; }
    else if (oldRank == null) { me.fresh = at; note = "● 새로 들어옴"; }
    else if ((oldRank > TOP_N && me.rank <= TOP_N) || oldRank - me.rank >= UP_STEPS) { me.up = at; note = `↑ 방금 올라옴 (${oldRank}위 → ${me.rank}위)`; }
  }
  return { me, oldRank, note };
}
const rescoreLog = (who: string, id: string, at: string, r: ReturnType<typeof rescore>) => !r ? null
  : r.me ? L(at, "02", `${who} · 지난 기록과 비교해 다시 계산 → ${r.me.rank}위 (${r.me.reason})${r.note ? ` · ${r.note}` : ""}`, { elderId: id })
  : r.oldRank ? L(at, "02", `${who} · 다시 계산 → 신호가 없어져 목록에서 내려갔어요`, { elderId: id })
  : L(at, "02", `${who} · 지난 기록과 비교 · 평소와 크게 다르지 않아요`, { elderId: id });
/** 선정조사지 23문항 (서식 제3호, 책 157쪽 · 문항 이름은 은혜 태그 구조 2-2 표) — 재사정 초안 */
export const SURVEY_Q: [string, string][] = [
  ["S-1", "가족구성"], ["S-2", "가족관계"], ["S-3", "이웃관계"], ["S-4", "사회활동"], ["S-5", "경제활동"], ["S-6", "식사준비"], ["S-7", "주거환경"], ["S-8", "식생활 여건"], ["S-9", "경제적여건"],
  ["P-1", "청결위생"], ["P-2", "식사기능"], ["P-3", "배변"], ["P-4", "하지기능"], ["P-5", "집안일"], ["P-6", "수단적 일"], ["P-7", "질병상태"],
  ["M-1", "우울감"], ["M-2", "화기관리"], ["M-3", "단기기억·의사소통"], ["M-4", "계산능력"], ["M-5", "자살생각"], ["M-6", "약물사용"], ["M-7", "스트레스 상태"],
];
/** 달라진 이유: 생활지원사 답이 있으면 그 답, 없으면 메모에서 찾은 이유 (임시) */
export type Cause = { text: string; date?: string; quote?: string };
export const causesOf = (e: Elder): Cause[] => e.cause && e.cause !== "모르겠어요" ? splitCause(e.cause).map((text) => ({ text }))
  : e.marks ? [] : (TEMP_CAUSES[e.id] ?? []).map(([text, date, quote]) => ({ text, date, quote }));
/** 재사정 초안 (UI-11-1): 문항마다 최근 4주 기록을 모아 표시 하나. 점수는 매기지 않아요 */
export function draftRows(e: Elder) {
  const all = itemMarks(e).filter((m) => m.quote !== m.r.text).map((m) => ({ ...m, q: questionOf(m.item, m.quote) }));
  const rows = SURVEY_Q.map(([q, name], i) => {
    const marks = all.filter((m) => m.q === q), last = marks.at(-1), bad = marks.some((m) => m.dir === "나빠짐");
    const mark = !last ? "none" : bad ? (last.dir === "나빠짐" ? "나빠진 기록 있음" : "나빠졌다가 돌아옴") : marks.some((m) => m.dir === "좋아짐") ? "좋아진 기록 있음" : "same";
    // 시작 기록 = 처음 나빠진 기록 (나빠진 적이 없으면 첫 기록)
    return { q, name, before: e.survey?.[i]?.replace(/;/g, ", ") || "—", mark, marks, from: marks.find((m) => m.dir === "나빠짐") ?? marks[0], last };
  });
  return { rows, loose: all.filter((m) => !m.q && m.dir === "나빠짐") };
}
/** 확인 요청 주제 12개 = A 항목 (식사량 + 상태 소분류 10개 + 기타 · 은혜 태그 구조) */
export const TOPICS = ["식사량", "거동·낙상", "통증·질병", "식사기능·치아", "복약·음주", "기분·정서", "기억·인지", "위생·일상생활", "가족·사회관계", "주거·안전", "경제·생활여건", "기타"];


/* ---------- 가짜 에이전트 ---------- */
const HAS_REASON = /입맛|씹|아프|통증|기분|쓸쓸|외로|돈|장보|준비|잠/;
export function draftWorklog(tags: MemoResult["tags"], reason: string | null) {
  const meal = tags.meal === "소량" ? "식사량이 평소보다 적음. " : tags.meal === "많음" ? "식사를 충분히 하심. " : tags.meal === "보통" ? "식사 평소와 비슷함. " : "";
  const why = !reason ? "" : reason === "모르겠어요" ? "이유는 확인하지 못함. " : `이유: ${reason}. `;
  return `${meal}${why}${tags.state}. ${tags.check}.`;
}
export function mockAnalyze(text: string): MemoResult {
  const s = SAMPLES.find((x) => x.text === text);
  let r: Sample;
  if (s) r = s;
  else if (/넘어지|119|쓰러지/.test(text)) r = { text, meal: null, state: "(예시) 사고 관련 상태", change: "갑작스러운 사고", check: "(예시) 보호자 연락 확인", ask: null, emergency: "사고(부상·입원)" };
  else {
    let meal: Meal = "보통";
    if (/반|조금|적게|안 드|못 드|입맛/.test(text)) meal = "소량"; else if (/다 드|많이|두 그릇/.test(text)) meal = "많음";
    r = { text, meal, state: "(예시) 메모에서 뽑은 상태", change: meal === "소량" ? "지난번보다 식사량 줄어듦" : "(예시) 지난번과 달라진 점", check: "(예시) 다음에 확인할 점", ask: meal === "소량" && !HAS_REASON.test(text) ? ASK_MEAL : null };
  }
  const tags = { meal: r.meal, state: r.state, change: r.change, check: r.check };
  return { text, tags, ask: r.ask, emergency: r.emergency ? { type: r.emergency } : null, worklog: draftWorklog(tags, null) };
}
/** 날짜 + 시각. 날짜 없이 시각만 있으면(예전 기록) 등록한 날로 봐요. 둘 다 없으면 빈 글자 */
export const whenOf = (day: string | undefined, time: string | undefined, fallback: string) => day || time ? `${day || fallback} ${time ?? ""}`.trim() : "";
export function draftForm13(em: Emergency, elder: Elder): Form13 {
  const [day, tm] = em.at.split(" ");
  const ymd = `2026-${day.split("/").map((x) => x.padStart(2, "0")).join("-")}`;
  return {
    sido: "대구광역시", sigungu: guOf(elder), org: "", name: elder.name ?? `${nameOf(elder.id)}`, birth: "", sex: elder.sex ?? "", addr: `${guOf(elder)} ${elder.dong}`,
    recv: "", start: "", grp: elder.group, special: "", env: "", contact: "", types: [],
    // 발생장소·발생일시·발견일시·최초발견자는 생활지원사 화면에서 받지 않아요 → 전담복지사가 채워요 (직접 등록한 카드만 적은 값이 들어가요)
    place: em.scene?.place === "집 안" ? "댁내" : em.scene?.place === "집 밖" ? "댁외" : "", placeEtc: "",
    at: whenOf(em.scene?.atDay, em.scene?.at, ymd), cause: "",
    found: whenOf(em.scene?.foundDay, em.scene?.found, ymd), finder: em.scene?.finder ?? "",
    detail: em.registrar ? `${tm} 전담복지사 직접 등록 · ${em.text}` : `${tm} 생활지원사 기록: "${em.text}"`, action: `119 신고 (생활지원사). 전담복지사 처리: ${em.status ?? ""}`, note: "",
  };
}

/* ---------- 브라우저 저장소 ---------- */
const KEY = "ax-demo-v15"; // v15: 전담복지사 보고 예시 (12/17) · v14: 오늘의 목록 15명 (12/16) · v13: 혜림·채은 합침 (12/15) · v11: 이유 문구 "최근 4주 중 n주" · v10: 임시 태그 10명 · v7: B 요구사항 버전 2 (실시간 목록·연계 카드)
// 오늘 아침부터 지금까지 비서들이 한 일 (예시). 숫자는 가상 데이터에서 센 값이에요
let logSeq = 0;
const L = (at: string, who: AgentLog["who"], text: string, more: Partial<AgentLog> = {}): AgentLog => ({ id: `lg-${Date.now()}-${logSeq++}`, at, who, text, ...more });
export function seedDashboard(): Dashboard {
  const elders = seedElders(), md = DEMO_TODAY.md, live = elders.filter((e) => svcOf(e) === "서비스중");
  // 전담복지사 보고 예시 (12/17): 실제 연결에서는 DB "체크할점"에서 와요. 여기서는 세 분의 가장 최근 나빠진 기록으로 같은 모양을 만들어요
  for (const id of ["E-232", "E-169", "E-009"]) { const e = elders.find((x) => x.id === id), m = e && itemMarks(e).filter((x) => x.dir === "나빠짐" && /복약|거동/.test(x.item)).at(-1); if (e && m) e.reports = [{ date: m.r.date, text: `${m.item} 상태를 전담복지사에게 알리기` }]; }
  const today = buildToday(elders, (r) => lt(r.date, md));
  const db: Dashboard = { builtAt: `${md} 08:00`, elders, emergencies: seedEmergencies(elders), today, feedback: {}, requests: {}, news: seedNews(), noContact: seedNoContact(), answers: {}, log: [
    L("08:00", "02", `어르신 ${live.length}명의 기록 ${DEMO.meta.records.toLocaleString()}건을 읽고, 한 분 한 분 평소와 비교했어요`),
    L("08:00", "02", `신호가 있는 ${today.length}명으로 오늘의 목록을 만들었어요 · 첫 화면 ${TOP_N}명`),
    ...today.slice(0, 2).map((x) => L("08:00", "02", `${nameOf(x.elderId)} · ${x.reason} → ${x.rank}위 (점수 ${x.score})`, { elderId: x.elderId })),
    L("08:01", "03", `목록 위 ${TOP_N}명의 연계 추천을 미리 만들어 뒀어요 (기관 설정값)`),
  ] };
  // 오늘(기준일) 들어온 기록을 시각 순서대로 넣으며 그 어르신만 다시 계산해요 (실시간 갱신 · 더미데이터 그대로)
  const todays = live.filter((e) => LISTED.has(e.id)).flatMap((e) => e.records.filter((r) => r.date === md && r.time).map((r) => ({ e, r }))).sort((a, b) => a.r.time!.localeCompare(b.r.time!));
  for (const { e, r } of todays) {
    const before = db.today.find((x) => x.elderId === e.id)?.rank ?? null;
    const bad = itemMarks(e, (x) => x === r).some((m) => m.dir === "나빠짐");
    const res = rescore(db, e.id, r.time!, bad, (x) => lt(x.date, md) || (x.date === md && (x.time ?? "") <= r.time!));
    if (bad || res?.note || (before && !res?.me)) {
      db.log.push(L(r.time!, "01", `${nameOf(e.id)} · 메모를 정리했어요 · ${hasTags(e) ? itemMarks(e, (x) => x === r).map((m) => `${m.item} ${m.dir}`).join(" · ") : `식사량 ${r.meal ?? "언급 없음"}`}`, { elderId: e.id }));
      const lg = rescoreLog(nameOf(e.id), e.id, r.time!, res); if (lg) db.log.push(lg);
    }
  }
  return db;
}
// 브라우저 저장이 막혀도 이 탭에서 바꾼 내용은 다음 조작에 이어 써요.
let unsavedDashboard: string | null = null;
export function loadDB(): Dashboard {
  if (typeof window === "undefined") return seedDashboard();
  // 12/11 소식 칸·연락 안 됨을 더하기 전에 저장된 값이면 처음 값으로 바꿔요 (시연 데이터라 괜찮아요)
  try { const raw = unsavedDashboard ?? localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw) as Dashboard; if (d.news && d.noContact && d.log) return d; } } catch { /* 깨진 값이면 처음 값으로 */ }
  const db = seedDashboard(); saveDB(db); return db;
}
export function saveDB(db: Dashboard) {
  const raw = JSON.stringify(db);
  try {
    localStorage.setItem(KEY, raw);
    unsavedDashboard = null;
  } catch {
    unsavedDashboard = raw;
  }
}
export const STORAGE_KEY = KEY;

/* ---------- 가짜 API 동작 ---------- */
export function mockSaveRecord(input: SaveRecordInput) {
  const db = loadDB();
  const e = db.elders.find((x) => x.id === input.elderId);
  if (!e) throw new Error("어르신을 찾지 못했어요");
  e.records.push({ date: DEMO_TODAY.md, time: nowHM(), way: input.way ?? "방문", meal: input.tags.meal, text: input.text + (input.reason ? ` (이유: ${input.reason})` : "") });
  // 방문 전 알림: 이번 기록의 "다음 방문 확인" 할 일로 바꿔 둬요 (다음에 이 어르신을 고르면 메모 위에 보여요)
  if (input.todos) e.visitTodos = input.todos.map((text) => ({ date: DEMO_TODAY.md, text }));
  if (input.reason) {
    if (input.reason !== "모르겠어요" || !e.cause) e.cause = input.reason; // "모르겠어요"는 이미 아는 이유를 덮지 않아요 (채은 12/14)
    // 확인 요청 버튼 자리에는 그 항목의 "가장 최근 이유"를 보여 줘요 (방문 때 "이번에도 같나요?"에서 바뀔 수 있어서)
    db.answers = { ...(db.answers ?? {}), [`${e.id}|식사량`]: { date: DEMO_TODAY.md, text: input.reason } };
    delete db.requests[`${e.id}|식사량`];
  }
  let emergency: Emergency | null = null;
  const t = nowHM(), who = `${nameOf(e.id)}`;
  const missed = input.tags.check.startsWith("연락이 안 됨"), live = svcOf(e) === "서비스중";
  db.log.push(L(t, "01", missed ? `${who} · 못 만남 기록 · AI는 부르지 않아요` : `${who} · 메모를 정리했어요 · 식사량 ${input.tags.meal ?? "언급 없음"}${input.tags.state ? ` · ${input.tags.state}` : ""}`, { elderId: e.id }));
  if (input.emergency) {
    emergency = { id: `em-${Date.now()}`, elderId: e.id, type: input.emergency.type, at: `${DEMO_TODAY.md} ${t}`, text: input.text, status: null, decidedAt: "", form13: null, checked: false, isNew: true, assumed: false, ...(input.direct ? { direct: true } : {}) };
    db.emergencies.unshift(emergency);
    db.log.push(L(t, "02", `${who} · 긴급 "${emergency.type}" → 긴급 칸에 바로 올렸어요 (아침을 기다리지 않아요)`, { elderId: e.id, em: emergency.id, pop: true }));
  } else if (missed && !live) {
    // 서비스 중지·처리 중(입원)인 분은 맨 위에 올리지 않고, 소식 칸 그분 줄에 "이번 주 연락 안 됨"만 (B 요구사항 버전 2 B)
    const nw = db.news.find((x) => x.elderId === e.id); if (nw) nw.missWeek = DEMO_TODAY.md;
    db.log.push(L(t, "02", `${who} · ${svcOf(e)}이라 목록 맨 위에 올리지 않고, 소식 칸에 "이번 주 연락 안 됨"으로 표시했어요`, { elderId: e.id }));
  } else if (missed) {
    // 생활지원사가 [못 만났어요]로 저장 → 2번째면 오늘의 목록 맨 위 (B 요구사항 B)
    let n = db.noContact.find((x) => x.elderId === e.id);
    if (!n || n.done) { const last = n?.last; db.noContact = db.noContact.filter((x) => x.elderId !== e.id); n = { elderId: e.id, tries: [], ...(last ? { last } : {}) }; db.noContact.unshift(n); }
    n.tries.push(t);
    db.log.push(L(t, "02", n.tries.length >= 2 ? `${who} · 연락 안 됨 ${n.tries.length}회 → 오늘의 목록 맨 위에 올렸어요 · 보호자 확인 필요` : `${who} · 연락 안 됨 1회 → 1시간 뒤 다시 걸기를 기다려요`, { elderId: e.id }));
  } else {
    const nc = db.noContact.find((x) => x.elderId === e.id && !x.done);
    if (nc) { nc.done = `연락됨 · ${t}`; db.log.push(L(t, "02", `${who} · 연락이 닿았어요 → 맨 위 "연락 안 됨" 줄을 내렸어요`, { elderId: e.id })); }
    // 실시간 갱신: 이 어르신만 다시 계산해서 바뀐 줄만 고쳐요 (B 요구사항 버전 2 B)
    const lg = rescoreLog(who, e.id, t, rescore(db, e.id, t, input.tags.meal === "소량")); if (lg) db.log.push(lg);
  }
  saveDB(db);
  return { elder: e, emergency };
}
export function mockSetEmergency(id: string, status: EmergencyStatus | null) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  const prev = em.status;
  em.status = status; em.isNew = false; em.decidedAt = status ? nowHM() : "";
  if (!status) em.checked = false;
  const elder = db.elders.find((x) => x.id === em.elderId)!;
  // 제13호 초안은 사고(부상·입원)·급격한 건강악화만, 오분류면 만들지 않아요
  if (status && status !== "오분류" && FORM13_KINDS.includes(em.type)) {
    em.form13 = em.form13 ?? draftForm13(em, elder);
    em.form13.action = `119 신고 (생활지원사). 전담복지사 처리: ${status}`;
  }
  // [입원·사고 처리함] → 서비스 중지 전까지 "처리 중(입원)": 오늘의 목록에서 빠지고 소식 칸으로 가요 (업무매뉴얼 p.44)
  if (status) {
    db.log.push(L(nowHM(), "사람", `${nameOf(em.elderId)} · 긴급 처리 결과 "${status}" (전담복지사가 골랐어요)`, { elderId: em.elderId }));
    if (em.form13 && status !== "오분류") db.log.push(L(nowHM(), "02", `${nameOf(em.elderId)} · 제13호 초안을 만들었어요 · 확인과 제출은 사람이 해요`, { elderId: em.elderId }));
  }
  db.news = db.news.filter((n) => n.fromEm !== em.id);
  const others = db.emergencies.filter((x) => x.id !== em.id && x.elderId === elder.id), inHospital = others.find((x) => x.status === "입원·사고 처리함");
  const tell = (x: Emergency, text: string) => db.news.unshift({ id: `nw-${x.id}`, elderId: elder.id, kind: "확인만", text: `${x.type} · ${text}`, date: DEMO_TODAY.md, fromEm: x.id });
  const hospital = (x: Emergency) => { elder.svc = "처리 중(입원)"; elder.svcNote = `${DEMO_TODAY.md} ${x.decidedAt} 처리`; tell(x, "입원·사고 처리함 → 서비스 중지 여부는 입원 기간을 보고 정해요"); };
  // [서비스 중지]를 되돌리거나 바꾸면 이 긴급으로 멈춘 분만 돌아가요 (원래 중지였던 분은 그대로 · lib/server/emergency.ts 와 같은 규칙)
  if (prev === "서비스 중지" && status !== "서비스 중지" && /긴급 처리/.test(elder.svcNote ?? "") && !others.some((x) => x.status === "서비스 중지")) {
    elder.svc = undefined; elder.svcNote = undefined;
    if (inHospital && status !== "입원·사고 처리함") hospital(inHospital);
  }
  const was = svcOf(elder);
  if (status === "서비스 중지") {
    if (was === "서비스중" || was === "처리 중(입원)") {
      elder.svc = "서비스 중지"; elder.svcNote = was === "서비스중" ? "긴급 처리" : "입원(긴급 처리)";
      db.news = db.news.filter((n) => n.elderId !== elder.id); tell(em, "서비스 중지");
    }
  } else if (status === "입원·사고 처리함") hospital(em);
  else if (was === "처리 중(입원)" && !inHospital) { elder.svc = undefined; elder.svcNote = undefined; }
  saveDB(db); return db;
}
export function mockSaveForm13(id: string, form: Form13, checked: boolean) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  em.form13 = form; em.checked = checked; saveDB(db); return db;
}
// [확인함]=확인: 목록에서 빠짐 · [이번 주 제외]=무시: 그 주 일요일까지 빠짐 · [순서 바꿈]=수정: 기록만. 누른 순간의 순위·시각을 같이 남겨요
export function mockFeedback(elderId: string, fb: Feedback | null) {
  const db = loadDB(), row = db.today.find((x) => x.elderId === elderId);
  if (fb) {
    db.feedback[elderId] = { ...fb, rank: row?.rank, at: nowHM(), ...(fb.kind === "무시" ? { until: sundayOf(DEMO_TODAY.md) } : {}) };
    if (row && fb.kind === "확인") { row.up = undefined; row.fresh = undefined; row.back = undefined; }
    const lab = fb.kind === "확인" ? "확인함" : fb.kind === "무시" ? `이번 주 제외 (~${sundayOf(DEMO_TODAY.md)})` : "순서 바꿈 (기록만, 순서는 다음 계산 때 점수대로)";
    db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · ${lab}${row ? ` · 그때 ${row.rank}위` : ""}`, { elderId }));
  } else delete db.feedback[elderId];
  saveDB(db); return db;
}
export function mockCheckRequest(req: CheckRequest) {
  const db = loadDB(); const k = `${req.elderId}|${req.topic}`;
  if (db.requests[k]) throw new Error("같은 어르신·같은 주제 요청이 이미 열려 있어요");
  db.requests[k] = req; saveDB(db); return db;
}
export function mockReport(id: string) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  if (em.reportedAt) { em.reportedAt = undefined; em.reportedBy = undefined; } else { em.reportedBy = "S-01"; em.reportedAt = `${DEMO_TODAY.md} ${nowHM()}`; db.log.push(L(nowHM(), "사람", `${nameOf(em.elderId)} · 학대 의심 신고함 (누가·언제 남김)`, { elderId: em.elderId })); }
  saveDB(db); return db;
}
// [재개]: 서비스중으로 바꾸고, 오늘의 목록 계산에 바로 다시 들어가요 (채은 12/14)
// [재개]: 중지 사유가 입원이면 "퇴원 후 상황"을 받아 상세에만 보여 줘요. 비우면 "퇴원 후 상황 확인 필요" (B 요구사항 버전 2 C)
export function mockResume(elderId: string, after?: string) {
  const db = loadDB(); const e = db.elders.find((x) => x.id === elderId); if (!e) return db;
  if (/입원/.test(e.svcNote ?? "") || svcOf(e) === "처리 중(입원)") { if (after?.trim()) { e.afterNote = after.trim(); e.afterCheck = false; } else e.afterCheck = true; }
  e.svc = undefined; e.svcNote = undefined; db.news = db.news.filter((n) => n.elderId !== elderId);
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · 서비스 재개 → 오늘의 목록 계산에 바로 다시 들어가요`, { elderId }));
  rescore(db, elderId, nowHM(), false); // 채은 12/14: 재개하면 바로 다시 계산 (신호가 있을 때만 목록에 나와요)
  saveDB(db); return db;
}
// 연락 안 됨 줄: 보호자·이웃 확인함 / 연락 두절로 긴급 칸에 올리기
// [간접 확인됨]: 누구에게 확인했는지 남기고 맨 위에서 내려가요. 다시 올라오면 지난 결과를 함께 보여 줘요 (B 요구사항 버전 2 B)
export function mockNoContact(elderId: string, action: "간접 확인됨" | "연락 두절", who = "") {
  const db = loadDB(); const n = db.noContact.find((x) => x.elderId === elderId); if (!n) return db;
  n.done = action === "간접 확인됨" ? `간접 확인됨 (${who}) · ${nowHM()}` : `연락 두절 · ${nowHM()}`;
  if (action === "간접 확인됨") n.last = `${DEMO_TODAY.md} 간접 확인함 (${who})`;
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · ${action === "간접 확인됨" ? `${who}에게 간접 확인했어요 → 맨 위에서 내렸어요` : "보호자·이웃 확인도 안 됨"}`, { elderId }));
  if (action === "연락 두절") db.log.push(L(nowHM(), "02", `${nameOf(elderId)} · 긴급 "연락 두절" → 긴급 칸에 올렸어요`, { elderId }));
  if (action === "연락 두절") db.emergencies.unshift({ id: `em-${Date.now()}`, elderId, type: "연락 두절", at: `${DEMO_TODAY.md} ${nowHM()}`, text: `연락 안 됨 ${n.tries.length}회 (${n.tries.join(", ")}) · 보호자·이웃 확인도 안 됨`, status: null, decidedAt: "", form13: null, checked: false, isNew: true, assumed: false });
  saveDB(db); return db;
}
export function mockNoContactUndo(elderId: string) {
  const db = loadDB(); const n = db.noContact.find((x) => x.elderId === elderId); if (!n) return db;
  n.done = undefined; db.emergencies = db.emergencies.filter((x) => !(x.elderId === elderId && x.type === "연락 두절" && !x.status));
  saveDB(db); return db;
}
// [긴급 직접 등록]: 전화로 먼저 보고받은 긴급을 전담복지사가 카드로 만들어요 (B 요구사항 A)
export function mockRegister(input: RegisterInput) {
  const db = loadDB(); const t = nowHM();
  const em: Emergency = { id: `em-${Date.now()}`, elderId: input.elderId, type: input.type, at: `${DEMO_TODAY.md} ${t}`, text: `전화 보고 (${t})${input.note.trim() ? ` · ${input.note.trim()}` : ""}`, status: null, decidedAt: "", form13: null, checked: false, isNew: false, assumed: false, registrar: "S-01", scene: { atDay: input.atDay, at: input.at, foundDay: input.foundDay, found: input.found, place: input.place, finder: input.finder.trim() } };
  db.emergencies.unshift(em);
  db.log.push(L(t, "사람", `${nameOf(input.elderId)} · 긴급 "${input.type}" 직접 등록 (전화 보고)`, { elderId: input.elderId, em: em.id }));
  saveDB(db); return db;
}
// 시연 장면: 생활지원사가 긴급 메모를 저장한 것처럼 (오늘의 목록 1위 어르신 · 메모는 시연용으로 지어낸 글이에요)
export function mockSimulateUrgent() {
  const elderId = SIM_ELDER();
  if (!elderId) return loadDB();
  mockSaveRecord({ elderId, text: "거실에서 넘어지셔서 혼자 못 일어나셨어요. 119 불렀어요.", reason: null, tags: { meal: null, state: "거동·낙상 나쁨", change: "갑작스러운 사고", check: "입원 여부와 보호자 연락 확인" }, worklog: "", emergency: { type: "사고(부상·입원)" } });
  return loadDB();
}
export function mockReset() { const db = seedDashboard(); saveDB(db); return db; }

/* ---------- 버전 2 (12/15): 확인 요청 답 · 연계 [채택]·[거절] ---------- */
// 확인 요청에 생활지원사가 답해요. fromCaregiver: 생활지원사 화면에서 직접 답함 (12/14 혜림 결정) / 없으면 전담복지사 화면의 시연 버튼
export function mockAnswer(elderId: string, topic: string, text: string, fromCaregiver = false) {
  const db = loadDB(); const e = db.elders.find((x) => x.id === elderId); if (!e) return db;
  const k = `${elderId}|${topic}`; delete db.requests[k];
  db.answers = { ...(db.answers ?? {}), [k]: { date: DEMO_TODAY.md, at: nowHM(), text } }; // 채은 12/14: 날짜에 시각도
  // "원인"(연계 추천의 시작)은 식사량 답일 때만 바꿔요. 다른 주제 답은 글 그대로 보여 주기만 (어디에 저장할지는 은혜·채은이 정하는 중)
  const meal = topic === "식사량";
  if (meal) { if (text !== "모르겠어요") e.cause = text; else if (!e.cause) e.cause = "모르겠어요"; }
  db.log.push(L(nowHM(), "01", `${nameOf(elderId)} · 확인 요청(${topic})에 생활지원사 답이 왔어요 · "${text}"${fromCaregiver ? " (생활지원사 화면에서 답함)" : " (시연)"}`, { elderId }));
  if (meal && text !== "모르겠어요") db.log.push(L(nowHM(), "03", `${nameOf(elderId)} · 이유 "${text}" → 연계 추천을 다시 만들었어요`, { elderId }));
  saveDB(db); return db;
}
/** 알림 줄 [확인함]·[해당 없음] (사례 일정 알림 · 돌봄군 전환 후보) */
export function mockCheckAlert(elderId: string, alert: string, kind: AlertCheck["kind"] | null) {
  const db = loadDB(); const k = `${alert}|${elderId}`;
  db.alertChecks = { ...(db.alertChecks ?? {}) };
  if (kind) db.alertChecks[k] = { kind, date: DEMO_TODAY.md }; else delete db.alertChecks[k];
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · ${alert} 알림 ${kind === "무시" ? "해당 없음" : kind ? "확인함" : "되돌림"}`, { elderId }));
  saveDB(db); return db;
}
export function mockLinks(elderId: string, links: LinkRec[], rejected: string[], note: string) {
  const db = loadDB(); const e = db.elders.find((x) => x.id === elderId); if (!e) return db;
  e.links = links; e.rejected = rejected;
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · ${note}`, { elderId }));
  saveDB(db); return db;
}

/* ---------- 류정식 시험 (채은 12/15): 검토 완료 뒤 다시 올라오는 규칙 ----------
 * 검토 완료 때 다시 볼 날을 골라요 (1주 뒤 / 2주 뒤 / 다음 기록 들어오면). 기간 숫자는 규칙이 아니라 담당자가 고르는 칸이에요.
 * 같은 내용이 이어지면: 고른 날까지 안 올려요 ("다음 기록" 을 골랐으면 바로 "계속돼요"로 올려요)
 * 더 나빠지면: 고른 날과 상관없이 바로 올려요
 * 실제로는 은혜님 태그의 "지난 방문과 비교"(그대로 / 더 나빠짐) 값으로 갈라요. 지금은 시연 버튼 두 개로 흉내 내요 (시연용 글) */
export const TRY_SAME = "밥은 반 그릇쯤 드심. 국은 남기심.";
export const TRY_WORSE = "밥을 아예 안 드심. 식탁 위 반찬이 그대로 있음.";
export function mockTryMemo(elderId: string, kind: "same" | "worse") {
  const db = loadDB(); const e = db.elders.find((x) => x.id === elderId); if (!e) return db;
  const t = nowHM(), fb = db.feedback[elderId], who = nameOf(elderId);
  e.records.push({ date: DEMO_TODAY.md, time: t, way: kind === "same" ? "전화" : "방문", meal: "소량", text: kind === "same" ? TRY_SAME : TRY_WORSE });
  db.log.push(L(t, "01", `${who} · 메모를 정리했어요 · 식사량 소량 · 지난 방문과 비교: ${kind === "same" ? "그대로" : "더 나빠짐"} (시연)`, { elderId }));
  if (kind === "same" && fb?.kind === "확인" && fb.until) {
    db.log.push(L(t, "02", `${who} · 검토한 내용과 같아요 → 다시 올리지 않았어요 (다시 볼 날 ${fb.until}, 더 나빠지면 바로)`, { elderId }));
    saveDB(db); return db;
  }
  const lg = rescoreLog(who, elderId, t, rescore(db, elderId, t, true)); if (lg) db.log.push(lg);
  saveDB(db); return db;
}
