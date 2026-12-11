// 시연용 가짜 데이터와 가짜 에이전트 결과 (USE_MOCK 일 때만 써요)
// - 어르신·메모는 모두 가상이에요. 실제 개인정보를 넣지 않아요 (공개 저장소).
// - AI 결과는 미리 정한 예시와 아주 간단한 규칙이에요. 실제 에이전트(신은혜·정채은 담당)가 오면 lib/api.ts 에서 바꿔요.
// - 저장한 내용은 이 브라우저의 localStorage 에만 남아요. 그래서 생활지원사 화면에서 저장하면 같은 브라우저의 전담복지사 화면에 보여요.
import type {
  AgentLog, Ask, CheckRequest, Dashboard, Elder, Emergency, EmergencyStatus, Feedback, Form13,
  Meal, MemoResult, News, NoContact, RegisterInput, SaveRecordInput, TodayItem,
} from "./types";
// 해나 님 달서구 240명 더미데이터 (2026-12-11 통합본) → scripts/make_demo_data.py 로 만든 화면용 파일
import demo from "./demoData.json";

type DemoElder = Elder & { avatar: string };
type Case = { kind: string; elderId: string; iso: string; date: string; todo: string; draft?: boolean };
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
// "1/2"처럼 해가 바뀌는 날짜도 맞게 (기준일에서 6달 넘게 앞이면 다음 해)
const toDate = (md: string) => { const [m, d] = md.split("/").map(Number); return new Date(m < BASE_M - 6 ? 2027 : 2026, m - 1, d); };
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
// 사례 일정: 재사정(상담일에서 1년, 사업안내 55쪽)·중지 만료 — 더미데이터에서 계산 (앞으로 30일 안)
export const CASES: Case[] = DEMO.cases;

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
export const SIM_ELDER = () => DEMO.today[0]?.elderId ?? DEMO.elders[0].id;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const seedElders = (): Elder[] => clone(DEMO.elders);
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
// 오늘의 목록: 매일 아침 한 번 만들고 하루 동안 고정 (B 요구사항 B) → scripts/make_demo_data.py 가 만들어요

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
  const ymd = `2026-${day.split("/").map((x) => x.padStart(2, "0")).join("-")}`;
  return {
    sido: "대구광역시", sigungu: guOf(elder), org: "", name: elder.name ?? `${nameOf(elder.id)}`, birth: "", sex: elder.sex ?? "", addr: `${guOf(elder)} ${elder.dong}`,
    recv: "", start: "", grp: elder.group, special: "", env: "", contact: "", types: [],
    // 발생장소·발생일시·발견일시·최초발견자는 생활지원사 화면에서 받지 않아요 → 전담복지사가 채워요 (직접 등록한 카드만 적은 값이 들어가요)
    place: em.scene?.place === "집 안" ? "댁내" : em.scene?.place === "집 밖" ? "댁외" : "", placeEtc: "",
    at: em.scene?.at ? `${ymd} ${em.scene.at}` : "", cause: "",
    found: em.scene?.found ? `${ymd} ${em.scene.found}` : "", finder: em.scene?.finder ?? "",
    detail: em.registrar ? `${tm} 전담복지사 직접 등록 · ${em.text}` : `${tm} 생활지원사 기록: "${em.text}"`, action: `119 신고 (생활지원사). 전담복지사 처리: ${em.status ?? ""}`, note: "",
  };
}

/* ---------- 브라우저 저장소 ---------- */
const KEY = "ax-demo-v6"; // v6: 달서구 240명 더미데이터
// 오늘 아침부터 지금까지 비서들이 한 일 (예시). 숫자는 가상 데이터에서 센 값이에요
let logSeq = 0;
const L = (at: string, who: AgentLog["who"], text: string, more: Partial<AgentLog> = {}): AgentLog => ({ id: `lg-${Date.now()}-${logSeq++}`, at, who, text, ...more });
function seedLog(elders: Elder[], today: TodayItem[]): AgentLog[] {
  const live = elders.filter((e) => svcOf(e) === "서비스중");
  const tops = today.slice(0, 2).map((x) => L("08:00", "02", `${nameOf(x.elderId)} · ${x.reason} → ${x.rank}위${x.yesterdayRank ? ` (어제 ${x.yesterdayRank}위)` : " (오늘 새로 들어옴)"}`, { elderId: x.elderId }));
  // 오늘(기준일) 들어온 기록 중 몇 건: 식사량 "소량"인 기록과 방문 기록 앞쪽 (더미데이터 그대로)
  const todays = live.flatMap((e) => e.records.filter((r) => r.date === DEMO_TODAY.md && r.time).map((r) => ({ e, r })));
  const pick = [...todays.filter((x) => x.r.meal === "소량"), ...todays.filter((x) => x.r.meal && x.r.meal !== "소량")]
    .slice(0, 6).sort((a, b) => (a.r.time ?? "").localeCompare(b.r.time ?? ""));
  return [
    L("08:00", "02", `어르신 ${live.length}명의 기록 ${DEMO.meta.records.toLocaleString()}건을 읽고, 한 분 한 분 평소와 비교했어요`),
    L("08:00", "02", `신호가 있는 ${today.length}명으로 오늘의 목록을 만들었어요 · 하루 고정`),
    ...tops,
    L("08:01", "03", "목록 위쪽 분들의 연계 추천을 미리 만들어 뒀어요 (상위 8명 · 기관 설정값)"),
    ...pick.flatMap(({ e, r }) => {
      const t = r.time ?? "", who = nameOf(e.id);
      return [
        L(t, "01", `${who} · 메모를 정리했어요 · 식사량 ${r.meal}`, { elderId: e.id }),
        L(t, "02", r.meal === "소량" ? `${who} · 지난 기록과 비교 · 식사량 "소량" → 내일 아침 목록에서 살펴볼 신호예요` : `${who} · 지난 기록과 비교 · 평소와 크게 다르지 않아요`, { elderId: e.id }),
      ];
    }),
  ];
}
export function seedDashboard(): Dashboard {
  const elders = seedElders(), today = clone(DEMO.today);
  return { builtAt: `${DEMO_TODAY.md} 08:00`, elders, emergencies: seedEmergencies(elders), today, feedback: {}, requests: {}, news: seedNews(), noContact: seedNoContact(), log: seedLog(elders, today) };
}
export function loadDB(): Dashboard {
  if (typeof window === "undefined") return seedDashboard();
  // 12/11 소식 칸·연락 안 됨을 더하기 전에 저장된 값이면 처음 값으로 바꿔요 (시연 데이터라 괜찮아요)
  try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw) as Dashboard; if (d.news && d.noContact && d.log) return d; } } catch { /* 깨진 값이면 처음 값으로 */ }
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
  e.records.push({ date: DEMO_TODAY.md, time: nowHM(), way: "방문", meal: input.tags.meal, text: input.text + (input.reason ? ` (이유: ${input.reason})` : "") });
  if (input.reason) e.cause = input.reason;
  let emergency: Emergency | null = null;
  const t = nowHM(), who = `${nameOf(e.id)}`;
  const missed = input.tags.check.startsWith("연락이 안 됨");
  db.log.push(L(t, "01", missed ? `${who} · 못 만남 기록 · AI는 부르지 않아요` : `${who} · 메모를 정리했어요 · 식사량 ${input.tags.meal ?? "언급 없음"}${input.tags.state ? ` · ${input.tags.state}` : ""}`, { elderId: e.id }));
  if (input.emergency) {
    emergency = { id: `em-${Date.now()}`, elderId: e.id, type: input.emergency.type, at: `${DEMO_TODAY.md} ${t}`, text: input.text, status: null, decidedAt: "", form13: null, checked: false, isNew: true, assumed: false };
    db.emergencies.unshift(emergency);
    db.log.push(L(t, "02", `${who} · 긴급 "${emergency.type}" → 긴급 칸에 바로 올렸어요 (아침을 기다리지 않아요)`, { elderId: e.id, em: emergency.id, pop: true }));
  } else if (missed) {
    // 생활지원사가 [못 만났어요]로 저장 → 2번째면 오늘의 목록 맨 위 (B 요구사항 B)
    let n = db.noContact.find((x) => x.elderId === e.id);
    if (!n || n.done) { db.noContact = db.noContact.filter((x) => x.elderId !== e.id); n = { elderId: e.id, tries: [] }; db.noContact.unshift(n); }
    n.tries.push(t);
    db.log.push(L(t, "02", n.tries.length >= 2 ? `${who} · 연락 안 됨 ${n.tries.length}회 → 오늘의 목록 맨 위에 올렸어요 · 보호자 확인 필요` : `${who} · 연락 안 됨 1회 → 1시간 뒤 다시 걸기를 기다려요`, { elderId: e.id }));
  } else {
    const nc = db.noContact.find((x) => x.elderId === e.id && !x.done);
    if (nc) { nc.done = `연락됨 · ${t}`; db.log.push(L(t, "02", `${who} · 연락이 닿았어요 → 맨 위 "연락 안 됨" 줄을 내렸어요`, { elderId: e.id })); }
    const s = lowStreak(e);
    db.log.push(L(t, "02", input.tags.meal === "소량"
      ? `${who} · 지난 기록과 비교 · 식사량 "소량" ${s >= 2 ? `${s}번 연속` : "처음"} → ${s >= 2 ? "내일 아침 목록에서 위로 올라갈 신호예요" : "지켜볼 신호예요"}`
      : `${who} · 지난 기록과 비교 · 평소와 크게 다르지 않아요`, { elderId: e.id }));
  }
  saveDB(db);
  return { elder: e, emergency };
}
export function mockSetEmergency(id: string, status: EmergencyStatus | null) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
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
  if (status === "입원·사고 처리함") {
    elder.svc = "처리 중(입원)"; elder.svcNote = `${DEMO_TODAY.md} ${em.decidedAt} 처리`;
    db.news.unshift({ id: `nw-${em.id}`, elderId: elder.id, kind: "확인만", text: `${em.type} · 입원·사고 처리함 → 서비스 중지 여부는 입원 기간을 보고 정해요`, date: DEMO_TODAY.md, fromEm: em.id });
  } else if (elder.svc === "처리 중(입원)") { elder.svc = undefined; elder.svcNote = undefined; }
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
export function mockReport(id: string) {
  const db = loadDB(); const em = db.emergencies.find((x) => x.id === id); if (!em) return db;
  if (em.reportedAt) { em.reportedAt = undefined; em.reportedBy = undefined; } else { em.reportedBy = "S-01"; em.reportedAt = `${DEMO_TODAY.md} ${nowHM()}`; db.log.push(L(nowHM(), "사람", `${nameOf(em.elderId)} · 학대 의심 신고함 (누가·언제 남김)`, { elderId: em.elderId })); }
  saveDB(db); return db;
}
// [재개]: 서비스중으로 바꾸고, 다음 날 아침 오늘의 목록에 다시 들어가요
export function mockResume(elderId: string) {
  const db = loadDB(); const e = db.elders.find((x) => x.id === elderId); if (!e) return db;
  e.svc = undefined; e.svcNote = undefined; db.news = db.news.filter((n) => n.elderId !== elderId);
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · 서비스 재개 → 내일 아침 오늘의 목록에 다시 들어가요`, { elderId }));
  saveDB(db); return db;
}
// 연락 안 됨 줄: 보호자·이웃 확인함 / 연락 두절로 긴급 칸에 올리기
export function mockNoContact(elderId: string, action: "확인함" | "연락 두절") {
  const db = loadDB(); const n = db.noContact.find((x) => x.elderId === elderId); if (!n) return db;
  n.done = `${action} · ${nowHM()}`;
  db.log.push(L(nowHM(), "사람", `${nameOf(elderId)} · ${action === "확인함" ? "보호자·이웃에게 확인했어요" : "보호자·이웃 확인도 안 됨"}`, { elderId }));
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
  const em: Emergency = { id: `em-${Date.now()}`, elderId: input.elderId, type: input.type, at: `${DEMO_TODAY.md} ${t}`, text: `전화 보고 (${t})${input.note.trim() ? ` · ${input.note.trim()}` : ""}`, status: null, decidedAt: "", form13: null, checked: false, isNew: false, assumed: false, registrar: "S-01", scene: { at: input.at, found: input.found, place: input.place, finder: input.finder.trim() } };
  db.emergencies.unshift(em);
  db.log.push(L(t, "사람", `${nameOf(input.elderId)} · 긴급 "${input.type}" 직접 등록 (전화 보고)`, { elderId: input.elderId, em: em.id }));
  saveDB(db); return db;
}
// 시연 장면: 생활지원사가 긴급 메모를 저장한 것처럼 (오늘의 목록 1위 어르신 · 메모는 시연용으로 지어낸 글이에요)
export function mockSimulateUrgent() {
  mockSaveRecord({ elderId: SIM_ELDER(), text: "거실에서 넘어지셔서 혼자 못 일어나셨어요. 119 불렀어요.", reason: null, tags: { meal: null, state: "거동·낙상 나쁨", change: "갑작스러운 사고", check: "입원 여부와 보호자 연락 확인" }, worklog: "", emergency: { type: "사고(부상·입원)" } });
  return loadDB();
}
export function mockReset() { const db = seedDashboard(); saveDB(db); return db; }
