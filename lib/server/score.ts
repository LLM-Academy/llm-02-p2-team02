// 오늘의 목록 점수 (채은 12/14 DM 17:59 · 18:31 · 20:59 로 바뀐 규칙 · 기준 2단계_우선순위계산.md)
// - 점수 = 최근 4주 동안 나빠진 항목마다, 나빠진 주마다 더해요. 그 주의 상태가 주의 2점 · 나쁨 4점, 같은 항목 셋째 주부터는 주의도 4점.
//   한 주에 여러 번이면 가장 나쁜 값 하나. 식사량은 상태가 없어서 2점 (셋째 주부터 4점). 휘청 = 주의, 넘어짐 = 나쁨 (거동·낙상 안에서)
//   우울·기억력 검사 기준에 들면 그 항목(기분·정서 · 기억·인지)의 나빠진 주는 4점. 자기방임 의심은 점수를 더하지 않아요.
// - AI는 쓰지 않아요. DB를 부르지 않는 계산만 있어서 tests/ranking.test.ts 에서 바로 시험해요 (npm test)
// - 숫자는 모두 가정(설정값)이라 아래 SCORE 한곳에 모았어요.

/** 점수 설정값 (모두 가정 · 채은 12/14 DM) */
export const SCORE = {
  weeks: 4, // 최근 4주 = 오늘이 든 주 + 지난 3주 (달력 주, 월~일)
  주의: 2, // 그 주 상태가 주의 (나빠짐인데 상태가 양호·언급 없음·없음이어도 주의처럼 · 18:31)
  나쁨: 4, // 그 주 상태가 나쁨
  heavyFrom: 3, // 같은 항목 셋째 주부터는 주의도 나쁨 점수
  phq9Min: 10, // 우울: PHQ9 ≥ 10 이면 기분·정서 나빠진 주는 나쁨 점수 (사업안내 113~114쪽)
  newWeeks: 4, // "새" 꼬리표: 서비스 개시 후 4주
  itemOrder: ["거동·낙상", "식사량", "기분·정서", "기억·인지"], // 같은 점수일 때 항목 순서 (나머지는 그 뒤)
  worseCmp: ["더 나빠짐", "다시 나타남"], // 같은 점수일 때 이게 있는 분이 위
  neglect: "자기방임 의심",
  streakMin: 2, // 어르신 상세 "이어진 나빠짐"에 넣는 최소 주 (채은 12/14)
} as const;

/** 채은 12/14: 2·3주는 사이에 빠진 주가 있을 수 있어서 "최근 4주 중 n주 나빠짐", 4주는 빠진 주가 없어서 "4주 연속 나빠짐" */
export const worseSpan = (n: number) => (n >= 4 ? `${n}주 연속 나빠짐` : `최근 4주 중 ${n}주 나빠짐`);

/** MMSE-DS 기준 점수 (이 점수 미만이면 인지저하 의심 · 사업안내 112쪽). [나이대][성별][교육 0~3, 4~6, 7~12, 13년 이상] */
const MMSE: Record<string, Record<"남" | "여", number[]>> = {
  "60": { 남: [20, 24, 25, 26], 여: [19, 23, 25, 26] }, // 60~69 (60세 미만도 이 줄)
  "70": { 남: [20, 23, 25, 26], 여: [18, 21, 25, 26] }, // 70~74
  "75": { 남: [20, 22, 25, 25], 여: [17, 21, 24, 26] }, // 75~79
  "80": { 남: [18, 22, 24, 25], 여: [16, 20, 24, 26] }, // 80 이상
};
export function mmseCut(age: number | null | undefined, sex: string | null | undefined, edu: number | null | undefined) {
  if (age == null || edu == null || (sex !== "남" && sex !== "여")) return null;
  const band = age >= 80 ? "80" : age >= 75 ? "75" : age >= 70 ? "70" : "60";
  const col = edu <= 3 ? 0 : edu <= 6 ? 1 : edu <= 12 ? 2 : 3;
  return MMSE[band][sex][col];
}

/* ---------- 날짜 (sw.ts 와 같은 계산 · DB 없이 시험하려고 여기에 따로 둬요) ---------- */
const DAY = 86_400_000;
const MON0 = Date.parse("2026-01-05T00:00:00Z"); // 2026-01-05 월요일
const weekNo = (day: string) => Math.floor((Date.parse(`${day}T00:00:00Z`) - MON0) / (7 * DAY));
const mondayOfWeek = (w: number) => new Date(MON0 + w * 7 * DAY).toISOString().slice(0, 10);
const md = (day: string) => { const [, m, d] = day.slice(0, 10).split("-"); return `${+m}/${+d}`; };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const cut = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n).trimEnd()}…`);

/* ---------- 들어오는 것 ---------- */
/** 신호 한 건 (기록 하나에서 나온 것) */
export type Ev = { day: string; saved: string; recId: string; way: "방문" | "전화" | null; quote: string };
/** 변화한점 한 줄 (state: 같은 기록 "상태"에서 같은 소분류의 값 · 양호/주의/나쁨/언급 없음 · 식사량은 없음) */
export type ChangeEv = Ev & { item: string; dir: string; cmp: string | null; state?: string | null };
/** 상태 거동·낙상 줄의 낙상 값 (injured: 같은 기록에서 사고 긴급이 나옴 → 긴급 칸이 맡아서 빼요) */
export type FallEv = Ev & { kind: "휘청" | "넘어짐"; injured: boolean };
/** 방문기록 한 건의 식사 (amount: 식사량 소량/보통/많음 · skip: 끼니 거름/거르지 않음) — 식사량을 0으로 돌릴 때 봐요 (20:59) */
export type MealEv = Ev & { amount: string | null; skip: string | null };
export type ScoreElder = {
  id: string; group: "중점" | "일반";
  start?: string | null; // 서비스_개시일
  resumed?: string | null; // 입원 뒤 [재개]한 날
  usual?: string | null; // 어르신 "평소" 칸 (식사 이야기 한 토막만 식사량 이유 문장 괄호에)
  phq9?: number | null; mmse?: number | null; age?: number | null; sex?: string | null; edu?: number | null;
  changes: ChangeEv[]; falls: FallEv[]; neglect: Ev[]; meals?: MealEv[];
};
export type Scored = {
  elderId: string; score: number | null; reason: string; evidence: string; recordId: string; tags: string;
  lastSaved: string; // 신호 중 가장 늦게 저장된 때 ([확인함] 뒤 새 신호인지 볼 때)
  focus: number; top: number; worse: number; order: number; first: string;
};

/** 어르신 "평소" 칸(쉼표로 이은 여러 토막)에서 식사 이야기 한 토막. 없으면 null */
export const usualMeal = (usual: string | null | undefined) =>
  (usual ?? "").split(/,\s*/).map((x) => x.trim()).find((x) => /끼|식사|드심|드시|밥|반찬/.test(x)) ?? null;
const orderOf = (item: string) => { const i = (SCORE.itemOrder as readonly string[]).indexOf(item); return i < 0 ? SCORE.itemOrder.length : i; };
const byTime = (a: Ev, b: Ev) => a.day.localeCompare(b.day) || a.saved.localeCompare(b.saved);

/** 최근 4주 창 (입원 뒤 재개했으면 재개한 날부터 새로 세요) */
const windowOf = (e: ScoreElder, today: string) => {
  const floor = [mondayOfWeek(weekNo(today) - SCORE.weeks + 1), e.resumed ?? ""].sort().at(-1)!;
  return (x: Ev) => x.day >= floor && x.day <= today;
};

/** 검사 기준에 드는 항목 (그 항목 나빠진 주는 나쁨 점수 · 17:59) */
function testItems(e: ScoreElder) {
  const out = new Set<string>();
  if (e.phq9 != null && e.phq9 >= SCORE.phq9Min) out.add("기분·정서");
  const cutoff = mmseCut(e.age, e.sex, e.edu);
  if (e.mmse != null && cutoff != null && e.mmse < cutoff) out.add("기억·인지");
  return out;
}

/** 한 항목의 지금 이어지는 나빠짐 (좋아짐에서 0으로 돌린 뒤부터) */
type Week = { no: number; bad: boolean; fall: FallEv | null };
type Run = { item: string; weeks: Week[]; since: string; last: Ev; worse: boolean; pts: number };

/** 항목마다 나빠진 주를 세요.
 *  - 나빠짐(변화한점) · 휘청/넘어짐(거동·낙상, 나빠짐 줄이 없어도 · 18:31) 이 나빠진 주예요. 한 주에 여러 번이면 가장 나쁜 값 하나
 *  - "좋아짐"이 나오면 0부터. 식사량은 양 보통 + 끼니 거름 아님 + 그 기록에 식사량 나빠짐 없음 기록이 나와도 0부터 (20:59)
 *  - 이야기가 없는 주는 세지도 끊지도 않아요 */
function worseRuns(e: ScoreElder, today: string): Run[] {
  const inWin = windowOf(e, today), tests = testItems(e);
  type Step = { ev: Ev; item: string; kind: "worse" | "reset"; bad?: boolean; fall?: FallEv; cmp?: string | null };
  const steps: Step[] = [];
  const changes = e.changes.filter(inWin);
  for (const c of changes) {
    if (c.dir === "나빠짐") steps.push({ ev: c, item: c.item, kind: "worse", bad: c.state === "나쁨", cmp: c.cmp });
    else if (c.dir === "좋아짐") steps.push({ ev: c, item: c.item, kind: "reset" }); // "달라짐"은 더하지도 끊지도 않아요
  }
  for (const f of e.falls.filter((x) => inWin(x) && !x.injured)) steps.push({ ev: f, item: "거동·낙상", kind: "worse", bad: f.kind === "넘어짐", fall: f });
  const mealWorse = new Set(changes.filter((c) => c.item === "식사량" && c.dir === "나빠짐").map((c) => c.recId));
  for (const m of (e.meals ?? []).filter(inWin))
    if (m.amount === "보통" && m.skip !== "거름" && !mealWorse.has(m.recId)) steps.push({ ev: m, item: "식사량", kind: "reset" });
  // 같은 때면 나빠짐을 먼저 봐요 (같은 기록의 식사 기록이 나빠짐을 지우지 않게)
  steps.sort((a, b) => byTime(a.ev, b.ev) || Number(a.kind === "reset") - Number(b.kind === "reset"));

  const runs = new Map<string, { weeks: Map<number, Week>; since: string; last: Ev | null; worse: boolean }>();
  const fresh = () => ({ weeks: new Map<number, Week>(), since: "", last: null as Ev | null, worse: false });
  for (const s of steps) {
    if (s.kind === "reset") { runs.set(s.item, fresh()); continue; }
    const r = runs.get(s.item) ?? fresh(); runs.set(s.item, r);
    const no = weekNo(s.ev.day), w = r.weeks.get(no) ?? { no, bad: false, fall: null };
    w.bad ||= Boolean(s.bad);
    if (s.fall && (!w.fall || (s.fall.kind === "넘어짐" && w.fall.kind === "휘청"))) w.fall = s.fall;
    r.weeks.set(no, w); r.since ||= s.ev.day; r.last = s.ev;
    if (s.cmp && (SCORE.worseCmp as readonly string[]).includes(s.cmp)) r.worse = true;
  }

  const out: Run[] = [];
  for (const [item, r] of runs) {
    if (!r.last || !r.weeks.size) continue;
    const weeks = [...r.weeks.values()].sort((a, b) => a.no - b.no);
    const pts = weeks.reduce((sum, w, i) => {
      const heavy = (item !== "식사량" && w.bad) || i + 1 >= SCORE.heavyFrom || tests.has(item);
      return sum + (heavy ? SCORE.나쁨 : SCORE.주의);
    }, 0);
    out.push({ item, weeks, since: r.since, last: r.last, worse: r.worse, pts });
  }
  return out;
}

/** 어르신 상세 "이어진 나빠짐" (채은 12/14): 점수와 같은 방법으로 센 주가 SCORE.streakMin 이상인 항목 모두. 주가 긴 것부터, 같으면 항목 순서 */
export type Streak = { 항목: string; 주: number; 시작: string };
export function worseStreaks(e: ScoreElder, today: string): Streak[] {
  return worseRuns(e, today).filter((r) => r.weeks.length >= SCORE.streakMin)
    .sort((a, b) => b.weeks.length - a.weeks.length || orderOf(a.item) - orderOf(b.item) || a.item.localeCompare(b.item, "ko"))
    .map((r) => ({ 항목: r.item, 주: r.weeks.length, 시작: r.since }));
}

/** 체크할점 "자기방임 의심" 한 건 (compared: 비교한_기록 · drink: 같은 기록의 상태 복약·음주가 "나쁨") */
export type NeglectEv = Ev & { compared: string | null; drink: boolean };
/** 어르신 상세 "자기방임 의심 신호" (채은 12/14): 최근 4주 것 모두, 날짜 순서. 없으면 [] */
export type NeglectSignal = { 날짜: string; 근거: string; 비교한_기록: string[]; 술약: boolean };
export function neglectSignals(list: NeglectEv[], today: string): NeglectSignal[] {
  const from = mondayOfWeek(weekNo(today) - SCORE.weeks + 1);
  return list.filter((x) => x.day >= from && x.day <= today).sort(byTime).map((x) => ({
    날짜: x.day, 근거: x.quote, 비교한_기록: (x.compared ?? "").split(";").map((d) => d.trim()).filter(Boolean), 술약: x.drink,
  }));
}

/** 이유 문장 (18:31): 1주 "평소보다 나빠짐" · 2~3주 "최근 4주 중 n주 나빠짐" · 4주 "4주 연속 나빠짐".
 *  거동·낙상 1주째에 휘청·넘어짐이 있으면 "휘청거리심 (12/9)" · "넘어짐 (12/8)" (17:59) */
function sentence(r: Run, usual: string | null | undefined) {
  const n = r.weeks.length, fall = r.weeks[0].fall;
  if (n === 1 && r.item === "거동·낙상" && fall) return `${fall.kind === "넘어짐" ? "넘어짐" : "휘청거리심"} (${md(fall.day)})`;
  const meal = r.item === "식사량" ? usualMeal(usual) : null, tail = `(${md(r.since)}부터${meal ? `, 평소: ${meal}` : ""})`;
  if (n === 1) return `${r.item} 평소보다 나빠짐 ${tail}`;
  if (n >= SCORE.weeks) return `${r.item} ${n}주 연속 나빠짐 ${tail}`;
  return `${r.item} 최근 ${SCORE.weeks}주 중 ${n}주 나빠짐 ${tail}`;
}

/** 한 분의 점수. 나빠진 항목도 자기방임 의심도 없으면 null (목록에 안 들어가요) */
export function scoreElder(e: ScoreElder, today: string): Scored | null {
  const cw = weekNo(today), inWin = windowOf(e, today);
  const runs = worseRuns(e, today).sort((a, b) => b.pts - a.pts || orderOf(a.item) - orderOf(b.item) || a.item.localeCompare(b.item, "ko"));
  const ng = e.neglect.filter(inWin).sort(byTime);
  if (!runs.length && !ng.length) return null;

  const firstWeek = (e.start && weekNo(e.start) === cw) || (e.resumed && weekNo(e.resumed) === cw);
  const isNew = Boolean(e.start && daysBetween(e.start, today) >= 0 && daysBetween(e.start, today) < SCORE.newWeeks * 7);
  const top = runs[0];
  // 자기방임 의심만 있는 분: 0점으로 목록에 남겨요. 목록 문장에 "자기방임"이라는 말은 쓰지 않아요 (18:31)
  const lastEv: Ev = top ? top.last : ng.at(-1)!;
  const reason = top ? sentence(top, e.usual) + (runs.length > 1 ? ` 외 ${runs.length - 1}건` : "") : `전담복지사 확인이 필요한 기록 (${md(ng.at(-1)!.day)})`;
  const signals: Ev[] = [...runs.map((r) => r.last), ...ng];
  return {
    elderId: e.id,
    score: firstWeek ? null : runs.reduce((s, r) => s + r.pts, 0), // 첫 주·재개한 주는 비워요 (맨 아래)
    reason,
    evidence: `근거: ${md(lastEv.day)} ${lastEv.way ?? "기록"} "${cut(lastEv.quote, 48)}"`,
    recordId: lastEv.recId,
    tags: [e.group === "중점" ? "중점" : "", isNew ? "새" : ""].filter(Boolean).join(";"),
    lastSaved: signals.map((x) => x.saved).sort().at(-1)!,
    focus: e.group === "중점" ? 1 : 0, top: top?.pts ?? 0, worse: runs.some((r) => r.worse) ? 1 : 0,
    order: top ? orderOf(top.item) : SCORE.itemOrder.length + 1, first: [...runs.map((r) => r.since), ...ng.map((x) => x.day)].sort()[0],
  };
}

/** 같은 점수일 때 (17:59): 중점돌봄군 > 가장 심한 항목 하나의 점수 > "더 나빠짐·다시 나타남" > 항목 순서 > 먼저 시작 > 사례번호. 점수 빈 분은 맨 아래 */
export function compareScored(a: Scored, b: Scored) {
  return Number(a.score == null) - Number(b.score == null) || (b.score ?? 0) - (a.score ?? 0)
    || b.focus - a.focus || b.top - a.top || b.worse - a.worse || a.order - b.order || a.first.localeCompare(b.first) || a.elderId.localeCompare(b.elderId);
}

/** 서비스중인 분들(부르는 쪽에서 골라요)의 순위 */
export function scoreAll(elders: ScoreElder[], today: string) {
  return elders.map((e) => scoreElder(e, today)).filter((x): x is Scored => x !== null).sort(compareScored)
    .map((x, i) => ({ ...x, rank: i + 1 }));
}
