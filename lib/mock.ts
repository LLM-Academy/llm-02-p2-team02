// 시연용 가짜 데이터와 가짜 에이전트 결과 (USE_MOCK 일 때만 써요)
// - 어르신·메모는 모두 가상이에요. 실제 개인정보를 넣지 않아요 (공개 저장소).
// - AI 결과는 미리 정한 예시와 아주 간단한 규칙이에요. 실제 에이전트(신은혜·정채은 담당)가 오면 lib/api.ts 에서 바꿔요.
// - 저장한 내용은 이 브라우저의 localStorage 에만 남아요. 그래서 생활지원사 화면에서 저장하면 같은 브라우저의 전담복지사 화면에 보여요.
import type {
  Ask, CheckRequest, Dashboard, Elder, Emergency, EmergencyStatus, Feedback, Form13,
  Meal, MemoResult, SaveRecordInput, TodayItem, VisitRecord,
} from "./types";

/* ---------- 날짜 (가상) ---------- */
export const DEMO_TODAY = { md: "12/11", label: "12월 11일 (금)", iso: "2026-12-11" };
const LAST_ROUND = "12/2"; // 데모: 지난 방문 회차
const toDate = (md: string) => { const [m, d] = md.split("/").map(Number); return new Date(2026, m - 1, d); };
export const daysSince = (md: string) => Math.round((+toDate(DEMO_TODAY.md) - +toDate(md)) / 864e5);
export const addDays = (md: string, n: number) => { const t = toDate(md); t.setDate(t.getDate() + n); return `${t.getMonth() + 1}/${t.getDate()}`; };
export const nowHM = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; };

/* ---------- 고정 목록 ---------- */
export const EMERGENCY_KINDS = "사망 / 사고(부상·입원) / 학대 의심 / 연락 두절 / 급격한 건강악화 / 종사자 안전 위협 / 자살 관련 표현·자살시도 / 서비스 거부 / 실종 / 재난"; // B 요구사항 v1
export const ASK_MEAL: Ask = { // 신은혜 예시 (12/9)
  question: "식사량이 줄었네요. 어르신이 이유를 말씀하셨나요?",
  options: ["입맛이 없대요", "씹기 힘들대요", "아프대요", "기분이 처져 보여요", "장보기·식사 준비가 어려워요", "돈이 부족해 보여요", "모르겠어요"],
};
export const NEXT_ACTIONS = ["생활지원사에게 확인 요청", "방문 상담", "제공계획 변경 검토", "사례실무회의 안건", "수시 재사정 검토", "연계 추천 보기"]; // B 요구사항 D-2
export const FEEDBACK_WHY = ["이미 전화로 확인함", "기록이 잘못됨", "더 급함"];
export const FORM13_TYPES = ["위기(예방대응) 사례", "자살/자살시도", "고독사", "실종", "재난", "기타"];

type Sample = { text: string; meal: Meal | null; state: string; change: string; check: string; ask: Ask | null; emergency?: string };
export const SAMPLES: Sample[] = [
  { text: "점심을 반 정도만 드셨어요. 다른 말씀은 없으셨어요.", meal: "소량", state: "특별한 말씀 없음", change: "지난주보다 식사량 줄어듦", check: "식사량 줄어든 이유 살펴보기", ask: ASK_MEAL },
  { text: "점심은 반 정도 드셨어요. 무릎이 아프다고 하셔서 계단 조심하시라고 말씀드렸어요.", meal: "소량", state: "무릎 통증 호소", change: "지난주보다 식사량 줄어듦", check: "무릎 통증 계속되는지 다음 방문 때 확인", ask: null },
  { text: "식사 잘 하셨고 기분도 좋아 보이셨어요. 복지관 노래교실에 가 보고 싶다고 하셨어요.", meal: "보통", state: "기분 좋음", change: "바깥 활동에 관심 생김", check: "복지관 프로그램 안내 필요", ask: null },
  { text: "요즘 혼자 있으면 쓸쓸하다고 하셨어요. 밥은 조금 드셨어요.", meal: "소량", state: "외로움 표현", change: "쓸쓸하다는 말이 처음 나옴", check: "정서 상태 살펴보기", ask: null },
  { text: "어르신이 화장실에서 넘어지셔서 119 불렀어요. 병원으로 가셨어요.", meal: null, state: "넘어져 병원으로 이송", change: "갑작스러운 사고", check: "입원 여부와 보호자 연락 확인", ask: null, emergency: "사고(부상·입원)" },
];

// 사회참여 기관: data/ 폴더의 대구시 공개 데이터 (이름·주소). 데모는 경로당 이름에 동 이름이 들어간 곳만 골랐어요 (실제는 B의 동 매칭 파일)
export type Org = { name: string; address: string; kind: "경로당" | "복지관" };
export const ORGS: Record<string, Org[]> = {
  범어1동: [
    { name: "범어1동 제1경로당", address: "대구 수성구 동대구로54길 7", kind: "경로당" },
    { name: "범어1동 제2경로당", address: "대구 수성구 청솔로16길 35", kind: "경로당" },
    { name: "범어1동 청구푸른마을경로당", address: "대구 수성구 동대구로 240", kind: "경로당" },
  ],
  만촌1동: [{ name: "만촌1동 제1경로당", address: "대구 수성구 만촌로24길 37-20", kind: "경로당" }],
};
export const WELFARE: Org[] = [
  { name: "대구시 노인종합복지관", address: "대구 수성구 청수로35길 47", kind: "복지관" },
  { name: "범물 노인복지관", address: "대구 수성구 범안로 99", kind: "복지관" },
  { name: "고산 노인복지관", address: "대구 수성구 욱수천로 99", kind: "복지관" },
];
// 프로그램 종류 5가지는 사업안내 사회참여지원 분류 (B 요구사항 F-4). 프로그램 이름은 더미
export const PROGRAMS: [string, string][] = [["사회관계활동", "말벗 모임"], ["여가문화활동", "노래교실"], ["평생교육활동", "스마트폰 배움"], ["자조모임 활동지원", "이웃 모임"], ["기타사회참여활동", "동네 봉사"]];
export const CASES = [
  { kind: "재사정 도래", elderId: "B", date: "12/20", todo: "연 1회 재사정 (사업안내 55쪽)", draft: true },
  { kind: "모니터링 주기", elderId: "E", date: "12/15", todo: "다음 모니터링 날짜" },
  { kind: "돌봄군 전환 후보", elderId: "A", date: "—", todo: "일반 → 중점 검토 후보" },
  { kind: "서비스 중지 만료", elderId: "H", date: "12/31", todo: "서비스 중지 기간이 끝나요" },
  { kind: "사후관리", elderId: "F", date: "12/18", todo: "연계 뒤 잘 이어지는지 확인" },
];

/* ---------- 가상 어르신 ---------- */
const R = (date: string, meal: Meal | null, text = ""): VisitRecord => ({ date, meal, text });
const seedElders = (): Elder[] => [
  { id: "A", worker: "가", group: "일반", dong: "범어1동", records: [R("11/18", "보통"), R("11/25", "보통"), R("12/2", "소량", "식사를 평소보다 조금만 하셨어요.")], lastNote: "지난번 무릎이 아프다고 하셨어요", cause: null, yesterdayRank: null },
  { id: "B", worker: "가", group: "일반", dong: "범어1동", records: [R("11/18", "보통"), R("11/25", "보통"), R("12/2", "보통", "산책 다녀오셨다고 하셨어요.")], lastNote: "지난번 이웃분과 산책하신다고 하셨어요", cause: null, yesterdayRank: null },
  { id: "C", worker: "나", group: "중점", dong: "범어1동", records: [R("11/18", "소량"), R("11/25", "소량", "밥을 반 공기도 안 드셨어요."), R("12/2", "소량", "입맛이 없다고 하셨어요.")], lastNote: "지난번 입맛이 없다고 하셨어요", cause: "입맛이 없대요", yesterdayRank: 2 },
  { id: "D", worker: "나", group: "일반", dong: "만촌1동", records: [R("11/18", "많음"), R("11/25", "보통"), R("12/2", "보통", "TV 보시며 잘 지내신다고 하셨어요.")], lastNote: "지난번 약 봉투를 정리해 드렸어요", cause: null, yesterdayRank: null },
  { id: "E", worker: "다", group: "일반", dong: "범어1동", records: [R("11/18", "보통"), R("11/25", "보통"), R("12/2", "소량", "요즘 잠을 잘 못 주무신다고 하셨어요.")], lastNote: "지난번 잠을 잘 못 주무신다고 하셨어요", cause: "모르겠어요", yesterdayRank: 1 },
  { id: "F", worker: "다", group: "일반", dong: "범어1동", records: [R("11/18", "보통"), R("11/25", "보통"), R("12/2", "보통", "복지관 프로그램 이야기를 하셨어요.")], lastNote: "지난번 복지관 프로그램에 관심을 보이셨어요", cause: null, yesterdayRank: null },
  { id: "G", worker: "나", group: "중점", dong: "만촌1동", records: [R("11/18", "보통"), R("11/25", "보통", "허리가 아파 외출을 잘 안 하신대요.")], lastNote: "지난번 허리가 아프다고 하셨어요", cause: null, yesterdayRank: null },
  { id: "H", worker: "가", group: "일반", dong: "범어1동", records: [R("11/18", "보통", "이웃분과 잘 지내신다고 하셨어요.")], lastNote: "지난번 이웃분 이야기를 하셨어요", cause: null, yesterdayRank: null },
];
const seedEmergencies = (): Emergency[] => [
  { id: "em-1", elderId: "D", type: "사고(부상·입원)", at: `${DEMO_TODAY.md} 10:42`, text: "화장실에서 넘어지셔서 119 불렀어요", status: null, decidedAt: "", form13: null, checked: false, isNew: false, assumed: true },
];

/* ---------- 프로필 캐릭터 (public/avatars/*.webp — 사용자가 보낸 그림을 한 명씩 자름, 12/11) ----------
   가상 캐릭터예요. 할머니 10 · 할아버지 20. 어르신별 배정(성별 포함)은 시연용 임시값이라 더미데이터(해나)와 맞춰야 해요. */
const AVATARS: Record<string, string> = {
  A: "grandma-01", B: "grandpa-01", C: "grandma-02", D: "grandpa-04",
  E: "grandma-05", F: "grandpa-02", G: "grandma-07", H: "grandpa-06",
};
export const avatarOf = (id: string) => `/avatars/${AVATARS[id] ?? (id.charCodeAt(0) % 2 ? "grandma-10" : "grandpa-10")}.webp`;

/* ---------- 계산 도우미 (화면에서도 써요) ---------- */
export const lastRecord = (e: Elder) => e.records.at(-1);
export const doneToday = (e: Elder) => lastRecord(e)?.date === DEMO_TODAY.md;
export const memos = (e: Elder) => e.records.filter((r) => r.text);
export const lowStreak = (e: Elder) => { let n = 0; for (let i = e.records.length - 1; i >= 0 && e.records[i].meal === "소량"; i--) n++; return n; };
export const usualMeal = (e: Elder) => {
  const c: Record<string, number> = {};
  e.records.forEach((r) => { if (r.meal && r.meal !== "소량") c[r.meal] = (c[r.meal] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || null;
};
export const gapElders = (elders: Elder[]) => {
  const cutoff = daysSince(LAST_ROUND);
  return elders.flatMap((elder) => {
    const record = lastRecord(elder);
    if (!record) return [];
    const days = daysSince(record.date);
    return days > cutoff ? [{ elder, record, days }] : [];
  }).sort((a, b) => b.days - a.days).map(({ elder }) => elder);
};

// 오늘의 목록: 매일 아침 한 번 만들고 하루 동안 고정 (B 요구사항 B). 데모 임시 신호 = 최근 식사량 "소량"
function buildToday(elders: Elder[]): TodayItem[] {
  return elders.map((e) => ({ e, s: lowStreak(e) })).filter((x) => x.s >= 1)
    .sort((a, b) => b.s - a.s || a.e.id.localeCompare(b.e.id))
    .map(({ e, s }, i) => {
      const u = usualMeal(e), us = u ? ` (평소: ${u})` : "", m = memos(e).slice(-1)[0];
      return {
        elderId: e.id, rank: i + 1, score: null, yesterdayRank: e.yesterdayRank,
        reason: s >= 2 ? `식사량 ${s}주 연속 "소량"${us}` : `최근 식사량 "소량"${us}`,
        evidence: m ? `${m.date} 기록: "${m.text}"` : "기록 원문 없음",
      };
    });
}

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
export function draftForm13(em: Emergency, elder: Elder): Form13 {
  const [day, tm] = em.at.split(" ");
  const iso = `2026-${day.split("/").map((x) => x.padStart(2, "0")).join("-")} ${tm}`;
  return {
    sido: "대구광역시", sigungu: "수성구", org: "", name: `가상 어르신 ${elder.id}`, birth: "", sex: "", addr: `수성구 ${elder.dong}`,
    recv: "", start: "", grp: elder.group, special: "", env: "", contact: "", types: [],
    place: /화장실|집|댁/.test(em.text) ? "댁내" : "", placeEtc: "", at: iso, cause: "", found: iso, finder: "생활지원사",
    detail: `${tm} 생활지원사 기록: "${em.text}"`, action: `119 신고 (생활지원사). 전담복지사 처리: ${em.status ?? ""}`, note: "",
  };
}

/* ---------- 브라우저 저장소 ---------- */
const KEY = "ax-demo-v5";
export function seedDashboard(): Dashboard {
  const elders = seedElders();
  return { builtAt: `${DEMO_TODAY.md} 08:00`, elders, emergencies: seedEmergencies(), today: buildToday(elders), feedback: {}, requests: {} };
}
export function loadDB(): Dashboard {
  if (typeof window === "undefined") return seedDashboard();
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Dashboard; } catch { /* 깨진 값이면 처음 값으로 */ }
  const db = seedDashboard(); saveDB(db); return db;
}
export function saveDB(db: Dashboard) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* 저장 공간이 없으면 이번 화면에서만 */ }
}
export const STORAGE_KEY = KEY;

/* ---------- 가짜 API 동작 ---------- */
export function mockSaveRecord(input: SaveRecordInput) {
  const db = loadDB();
  const e = db.elders.find((x) => x.id === input.elderId);
  if (!e) throw new Error("어르신을 찾지 못했어요");
  e.records.push({ date: DEMO_TODAY.md, meal: input.tags.meal, text: input.text + (input.reason ? ` (이유: ${input.reason})` : "") });
  if (input.reason) e.cause = input.reason;
  let emergency: Emergency | null = null;
  if (input.emergency) {
    emergency = { id: `em-${Date.now()}`, elderId: e.id, type: input.emergency.type, at: `${DEMO_TODAY.md} ${nowHM()}`, text: input.text, status: null, decidedAt: "", form13: null, checked: false, isNew: true, assumed: true };
    db.emergencies.unshift(emergency);
  }
  saveDB(db);
  return { elder: e, emergency };
}
export function mockSetEmergency(id: string, status: EmergencyStatus | null) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  em.status = status; em.isNew = false; em.decidedAt = status ? nowHM() : "";
  if (!status) em.checked = false;
  if (status && status !== "오분류") {
    const elder = db.elders.find((x) => x.id === em.elderId)!;
    em.form13 = em.form13 ?? draftForm13(em, elder);
    em.form13.action = `119 신고 (생활지원사). 전담복지사 처리: ${status}`;
  }
  saveDB(db); return db;
}
export function mockSaveForm13(id: string, form: Form13, checked: boolean) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  em.form13 = form; em.checked = checked; saveDB(db); return db;
}
export function mockFeedback(elderId: string, fb: Feedback | null) {
  const db = loadDB(); if (fb) db.feedback[elderId] = fb; else delete db.feedback[elderId]; saveDB(db); return db;
}
export function mockCheckRequest(req: CheckRequest) {
  const db = loadDB(); const k = `${req.elderId}|${req.topic}`;
  if (db.requests[k]) throw new Error("같은 어르신·같은 주제 요청이 이미 열려 있어요");
  db.requests[k] = req; saveDB(db); return db;
}
export function mockReset() { const db = seedDashboard(); saveDB(db); return db; }
