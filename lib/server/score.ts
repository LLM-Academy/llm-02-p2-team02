// 오늘의 목록 점수 (채은 점수표 2026-12-14 · 기준 2단계_우선순위계산.md 12/11 결정)
// - 점수 = ⓐ 항목별 나빠짐 + ⓑ 휘청·넘어짐 + ⓒ 자기방임 의심 신호 + ⓓ 검사(우울·기억력). AI는 쓰지 않아요.
// - DB를 부르지 않는 계산만 있어요. 그래서 tests/ranking.test.ts 에서 바로 시험해요 (node --test tests/ranking.test.ts)
// - 숫자는 모두 가정(설정값)이라 아래 SCORE 한곳에 모았어요.

/** 점수 설정값 (모두 가정 · 채은 점수표 1~4절) */
export const SCORE = {
  weeks: 4, // 최근 4주 = 오늘이 든 주 + 지난 3주 (달력 주, 월~일)
  weekMul: [0, 1, 3, 4, 5], // ⓐ 이어진 주 배수: 1주 ×1, 2주 ×3, 3주 ×4, 4주 ×5
  base: { 식사량: 3, "거동·낙상": 3, "기분·정서": 3, "기억·인지": 3 } as Record<string, number>, // ⓐ 기본 점수
  baseOther: 2, // ⓐ 그 밖의 항목 기본 점수
  휘청: 3, // ⓑ 한 번마다
  넘어짐: 6, // ⓑ 한 번마다 (다친 넘어짐은 긴급 칸이 맡아서 빼요)
  방임: 6, // ⓒ 체크할점 신호 "자기방임 의심" (4주 안에 있으면 한 번만)
  우울: 6, // ⓓ PHQ9 ≥ phq9Min + 기분·정서 나빠짐이 이어지는 중
  기억력: 6, // ⓓ MMSE-DS < 기준 + 기억·인지 나빠짐이 이어지는 중
  phq9Min: 10, // 사업안내 113~114쪽
  newWeeks: 4, // "새" 꼬리표: 서비스 개시 후 4주
  itemOrder: ["거동·낙상", "식사량", "기분·정서", "기억·인지"], // 같은 점수일 때 항목 순서 (나머지는 그 뒤)
  worseCmp: ["더 나빠짐", "다시 나타남"], // 같은 점수일 때 이게 있는 분이 위
  neglect: "자기방임 의심",
  streakMin: 2, // 어르신 상세 "이어진 나빠짐"에 넣는 최소 주 (채은 12/14)
} as const;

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
/** 변화한점 한 줄 */
export type ChangeEv = Ev & { item: string; dir: string; cmp: string | null };
/** 상태 거동·낙상 줄의 낙상 값 (injured: 같은 기록에서 사고 긴급이 나옴) */
export type FallEv = Ev & { kind: "휘청" | "넘어짐"; injured: boolean };
export type ScoreElder = {
  id: string; group: "중점" | "일반";
  start?: string | null; // 서비스_개시일
  resumed?: string | null; // 입원 뒤 [재개]한 날
  usual?: string | null; // 어르신 "평소" 칸 (식사 이야기 한 토막만 식사량 이유 문장 괄호에)
  phq9?: number | null; mmse?: number | null; age?: number | null; sex?: string | null; edu?: number | null;
  changes: ChangeEv[]; falls: FallEv[]; neglect: Ev[];
};
export type Scored = {
  elderId: string; score: number | null; reason: string; evidence: string; recordId: string; tags: string;
  lastSaved: string; // 점수에 들어간 신호 중 가장 늦게 저장된 때 ([확인함] 뒤 새 신호인지 볼 때)
  focus: number; worse: number; order: number; first: string;
};

type Entry = { pts: number; order: number; text: string; last: Ev; first: string; worse: boolean };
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

type Run = { item: string; n: number; since: string; last: ChangeEv; worse: boolean };
/** ⓐ 항목마다 나빠짐이 이어진 주 ("좋아짐"이 나오면 0으로 · 이야기가 없는 주는 세지도 끊지도 않아요 · "달라짐"은 안 세요) */
function worseRuns(e: ScoreElder, today: string): Run[] {
  const inWin = windowOf(e, today), items = new Map<string, ChangeEv[]>(), out: Run[] = [];
  for (const c of e.changes.filter(inWin).sort(byTime)) items.set(c.item, [...(items.get(c.item) ?? []), c]);
  for (const [item, list] of items) {
    let weeks = new Set<number>(), since = "", last: ChangeEv | null = null, worse = false;
    for (const c of list) {
      if (c.dir === "좋아짐") { weeks = new Set(); since = ""; last = null; worse = false; continue; }
      if (c.dir !== "나빠짐") continue;
      weeks.add(weekNo(c.day)); since ||= c.day; last = c;
      if (c.cmp && (SCORE.worseCmp as readonly string[]).includes(c.cmp)) worse = true;
    }
    const n = Math.min(weeks.size, SCORE.weeks);
    if (n && last) out.push({ item, n, since, last, worse });
  }
  return out;
}

/** 어르신 상세 "이어진 나빠짐" (채은 12/14): 점수와 같은 방법으로 센 주가 SCORE.streakMin 이상인 항목 모두. 주가 긴 것부터, 같으면 항목 순서 */
export type Streak = { 항목: string; 주: number; 시작: string };
export function worseStreaks(e: ScoreElder, today: string): Streak[] {
  return worseRuns(e, today).filter((r) => r.n >= SCORE.streakMin)
    .sort((a, b) => b.n - a.n || orderOf(a.item) - orderOf(b.item) || a.item.localeCompare(b.item, "ko"))
    .map((r) => ({ 항목: r.item, 주: r.n, 시작: r.since }));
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

/** 한 분의 점수. 신호가 없으면 null (목록에 안 들어가요) */
export function scoreElder(e: ScoreElder, today: string): Scored | null {
  const cw = weekNo(today);
  const inWin = windowOf(e, today);
  const entries: Entry[] = [], active = new Set<string>();

  // ⓐ 항목별 나빠짐
  for (const { item, n, since, last, worse } of worseRuns(e, today)) {
    active.add(item);
    const meal = item === "식사량" ? usualMeal(e.usual) : null, usual = meal ? `, 평소: ${meal}` : "";
    entries.push({
      pts: (SCORE.base[item] ?? SCORE.baseOther) * SCORE.weekMul[n], order: orderOf(item), last, first: since, worse,
      text: n >= 2 ? `${item} ${n}주 연속 나빠짐 (${md(since)}부터${usual})` : `${item} 평소보다 나빠짐 (${md(since)}부터${usual})`,
    });
  }

  // ⓑ 휘청·넘어짐: 4주 안 한 번마다 (다친 넘어짐은 긴급 칸)
  for (const kind of ["휘청", "넘어짐"] as const) {
    const list = e.falls.filter((f) => inWin(f) && f.kind === kind && !(kind === "넘어짐" && f.injured)).sort(byTime);
    if (!list.length) continue;
    const one = kind === "휘청" ? `휘청거리심 (${md(list[0].day)})` : `넘어지심, 다치지 않음 (${md(list[0].day)})`;
    entries.push({ pts: SCORE[kind] * list.length, order: orderOf("거동·낙상"), last: list.at(-1)!, first: list[0].day, worse: false,
      text: list.length === 1 ? one : `4주 안 ${kind} ${list.length}번` });
  }

  // ⓒ 자기방임 의심: 4주 안에 있으면 한 번만 (목록 문장에 "자기방임"이라는 말은 쓰지 않아요)
  const ng = e.neglect.filter(inWin).sort(byTime);
  if (ng.length) entries.push({ pts: SCORE.방임, order: SCORE.itemOrder.length, last: ng.at(-1)!, first: ng[0].day, worse: false,
    text: `전담복지사 확인이 필요한 기록 (${md(ng.at(-1)!.day)})` });

  if (!entries.length) return null;

  // ⓓ 검사: 같은 항목 나빠짐이 이어지는 중일 때만 (이유 문장에는 안 써요)
  let extra = 0;
  if (e.phq9 != null && e.phq9 >= SCORE.phq9Min && active.has("기분·정서")) extra += SCORE.우울;
  const cutoff = mmseCut(e.age, e.sex, e.edu);
  if (e.mmse != null && cutoff != null && e.mmse < cutoff && active.has("기억·인지")) extra += SCORE.기억력;

  // 이유: 점수가 가장 큰 것 하나 (같으면 항목 순서) + "외 n건" · 근거: 그 이유의 가장 최근 기록
  const top = [...entries].sort((a, b) => b.pts - a.pts || a.order - b.order)[0];
  const firstWeek = (e.start && weekNo(e.start) === cw) || (e.resumed && weekNo(e.resumed) === cw);
  const isNew = Boolean(e.start && daysBetween(e.start, today) >= 0 && daysBetween(e.start, today) < SCORE.newWeeks * 7);
  const all: Ev[] = entries.map((x) => x.last);
  return {
    elderId: e.id,
    score: firstWeek ? null : entries.reduce((s, x) => s + x.pts, 0) + extra, // 첫 주·재개한 주는 비워요 (맨 아래)
    reason: top.text + (entries.length > 1 ? ` 외 ${entries.length - 1}건` : ""),
    evidence: `근거: ${md(top.last.day)} ${top.last.way ?? "기록"} "${cut(top.last.quote, 48)}"`,
    recordId: top.last.recId,
    tags: [e.group === "중점" ? "중점" : "", isNew ? "새" : ""].filter(Boolean).join(";"),
    lastSaved: all.map((x) => x.saved).sort().at(-1)!,
    focus: e.group === "중점" ? 1 : 0, worse: entries.some((x) => x.worse) ? 1 : 0,
    order: Math.min(...entries.map((x) => x.order)), first: entries.map((x) => x.first).sort()[0],
  };
}

/** 같은 점수일 때: 중점 > "더 나빠짐·다시 나타남" > 항목 순서 > 신호가 먼저 나온 분 > 사례번호. 점수 빈 분은 맨 아래 */
export function compareScored(a: Scored, b: Scored) {
  return Number(a.score == null) - Number(b.score == null) || (b.score ?? 0) - (a.score ?? 0)
    || b.focus - a.focus || b.worse - a.worse || a.order - b.order || a.first.localeCompare(b.first) || a.elderId.localeCompare(b.elderId);
}

/** 서비스중인 분들(부르는 쪽에서 골라요)의 순위 */
export function scoreAll(elders: ScoreElder[], today: string) {
  return elders.map((e) => scoreElder(e, today)).filter((x): x is Scored => x !== null).sort(compareScored)
    .map((x, i) => ({ ...x, rank: i + 1 }));
}
