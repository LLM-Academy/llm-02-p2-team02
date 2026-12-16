// GET /api/social-worker/dashboard — 화면의 Dashboard 모양(lib/types.ts)을 DB에서 만들어요.
// lib/mock.ts 의 seedDashboard 가 돌려주는 것과 같은 모양이에요. 읽기는 한 번에 8번(나란히), 쓰기는 "오늘의목록"의 바뀐 줄만.
import { splitEvidence } from "@/lib/emergencyEvidence.ts";
import type { AgentLog, CheckRequest, Dashboard, Elder, Emergency, EmergencyStatus, Feedback, FeedbackKind, Form13, LinkRec, Meal, News, NoContact, ServiceStatus } from "@/lib/types";
import { syncToday, toItem, type Rec, type Stored } from "./ranking.ts";
import { elderMarks, type OkEv } from "./marks.ts";
import { neglectSignals, scoreAll, SCORE, worseStreaks, type ChangeEv, type Ev, type FallEv, type MealEv, type NeglectEv, type NeglectSignal, type ScoreElder, type Streak } from "./score.ts";
import {
  addDaysIso, dayOf, EMERGENCY_TYPES, hmOf, md, MEALS, MISSED, mondayOf, NOTE_AFTER, NOTE_NO_CONTACT, NOTE_TOPICS, q, SW_ID, todayIso, TOP_N,
  type EmergencyRow,
} from "./sw.ts";
import { fromSaved } from "./emergency.ts";
import { kindOfLink } from "./links.ts";
import { pickCause } from "./cause.ts";
import { AI_SET } from "./aiCore.ts";
import { lineDeps } from "./aiDb.ts";
import { lineRecord, refreshAiLines } from "./aiLine.ts";

const KEEP = 16; // 어르신마다 화면에 넣는 최근 기록 수 (lib/mock.ts 를 만든 scripts/make_demo_data.py 와 같은 값)
const READ_DAYS = 42; // 기록은 최근 6주만 읽어요 (4주 비교 + 화면 기록 16건이 들어가요)

type ElderRow = {
  사례번호: string; 가명: string; 성별: string | null; 나이: number | null; 시군구: string | null; 행정동: string | null; 대상자군: string | null;
  담당_생활지원사: string; 평소: string | null; 사회참여: string | null; 재사정_대체: string | null; 특화지원: string | null; 서비스_개시일: string | null;
  서비스상태: string; 중지_시작일: string | null; 중지_예정기간: string | null; 중지_사유: string | null; 상담일시: string | null; m5: string | null;
  위도: number | null; 경도: number | null; PHQ9_점수: number | null; MMSEDS_점수: number | null; 교육연수: number | null;
};
/** 오늘의 목록 신호 (변화한점 나빠짐·좋아짐 · 상태 낙상 · 체크할점 신호) 한 줄 */
// neglect 줄은 cmp = 비교한_기록, injured = 같은 기록 복약·음주 "나쁨"
type SigRow = { kind: "change" | "fall" | "neglect" | "ok"; eid: string; day: string; rid: string; way: string | null; saved: string; quote: string | null;
  item: string | null; dir: string | null; cmp: string | null; injured: number; state: string | null };
/** 지도로 보기 위치 (혜림 화면 Elder.lat · Elder.lng). 값이 없으면 null */
type Geo = { lat: number | null; lng: number | null };
/** 어르신 상세 "이어진 나빠짐" (채은 12/14): [{ 항목, 주, 시작 }] · 2주 이상인 항목 모두, 없으면 [] · 오늘의 목록에 없는 분도 넣어요 */
/** 어르신 상세 "자기방임 의심 신호" (채은 12/14): 최근 4주 [{ 날짜, 근거(메모 원문), 비교한_기록(날짜 목록), 술약(같은 기록 복약·음주 나쁨) }] · 없으면 [] */
type More = { worseStreaks: Streak[]; neglectSignals: NeglectSignal[] };
type RecRow = { id: string; eid: string; day: string; time: string | null; way: string | null; text: string; meal: string | null; skip: string | null; log: string | null; safe: string | null; saved: string };
type FbRow = { 피드백번호: string; 날짜: string; 사례번호: string; 종류: FeedbackKind; 순위: number | null; 이유: string | null; 메모: string | null; 제외기한: string | null; 저장시각: string; 최신: number };
type ReqRow = { 요청번호: string; 사례번호: string; 주제: string; 메모: string | null; 요청시각: string; 상태: "열림" | "닫힘"; 답변: string | null; 답변시각: string | null };
type LinkRow = { 사례번호: string; 연계종류: string; 기관명: string | null; 추천내용: string | null; 거절이유: string | null; 상태: string; 결정시각: string | null; 추천시각: string };
type AlertRow = { 피드백번호: string; 날짜: string; 사례번호: string; 종류: FeedbackKind; 알림: string; 저장시각: string };
type CauseRow = { 사례번호: string; 기록번호: string | null; 일자: string; 이유: string | null; 이유_원문: string | null };
type ReportRow = { 사례번호: string; 일자: string; 할_일: string | null; 근거: string | null };
type EmRow = EmergencyRow & { rd: string | null; rt: string | null; compared: string | null };

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const short = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n).trimEnd()}…`);
const scope = `JOIN "어르신" e ON e."사례번호" = x."사례번호" AND e."담당_전담복지사" = ?1`;

/** 대시보드 한 번 만들기. writes = 이번에 DB에 쓴 줄 수 (오늘의목록) */
/** 화면 Dashboard + 혜림 최신 화면이 받는 칸 (alertChecks: "알림|어르신id" → 확인함·해당 없음) */
type DashboardOut = Dashboard & { alertChecks: Record<string, { kind: "확인" | "무시"; date: string }> };
export async function buildDashboard(): Promise<{ db: DashboardOut; writes: number }> {
  const today = todayIso(), since = addDaysIso(today, -READ_DAYS), weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const sigFrom = addDaysIso(mondayOf(today), -7 * (SCORE.weeks - 1)); // 오늘의 목록: 최근 4주 (달력 주)
  const [elderRows, recRows, emRows, stored, fbRows, reqRows, linkRows, causeRows, reportRows, alertRows, sigRows] = await Promise.all([
    q<ElderRow>(`SELECT x."사례번호", x."가명", x."성별", x."나이", x."시군구", x."행정동", x."대상자군", x."담당_생활지원사", x."평소", x."사회참여",
        x."재사정_대체", x."특화지원", x."서비스_개시일", x."서비스상태", x."중지_시작일", x."중지_예정기간", x."중지_사유", x."상담일시", x."위도", x."경도", x."PHQ9_점수", x."MMSEDS_점수", x."교육연수",
        (SELECT s."응답" FROM "선정조사" s WHERE s."사례번호" = x."사례번호" AND s."문항" = 'M-5') AS m5
      FROM "어르신" x WHERE x."담당_전담복지사" = ?1 AND x."서비스상태" <> '종결' ORDER BY x."사례번호"`, [SW_ID]),
    q<RecRow>(`SELECT x."기록번호" AS id, x."사례번호" AS eid, x."일자" AS day, x."시작시간" AS time, x."방식" AS way, x."메모" AS text,
        coalesce(x."식사량_자세히" ->> '$.양.값', x."식사량") AS meal, coalesce(x."식사량_자세히" ->> '$.끼니.값', x."끼니") AS skip, x."업무내용_초안" AS log, x."안전확인_결과" AS safe, x."저장시각" AS saved
      FROM "방문기록" x ${scope} WHERE x."일자" BETWEEN ?2 AND ?3
      ORDER BY x."사례번호", x."일자", coalesce(x."시작시간", strftime('%H:%M', x."저장시각", '+9 hours')), x."저장시각"`, [SW_ID, since, today]),
    // 긴급: 아직 처리 안 한 것 전부 + 아직 입원 중인 분의 카드 + 최근 7일 안에 들어오거나 처리한 것
    q<EmRow>(`SELECT x.*, r."일자" AS rd, r."시작시간" AS rt,
        (SELECT group_concat(c."비교한_기록", ';') FROM "체크할점" c WHERE c."기록번호" = x."기록번호" AND c."긴급" LIKE '%학대 의심%' AND c."비교한_기록" IS NOT NULL) AS compared
      FROM "긴급" x ${scope} LEFT JOIN "방문기록" r ON r."기록번호" = x."기록번호"
      WHERE x."처리결과" IS NULL OR (x."처리결과" = '입원·사고 처리함' AND e."서비스상태" = '처리 중(입원)') OR x."등록시각" >= ?2 OR x."처리시각" >= ?2
      ORDER BY x."등록시각" DESC, x."긴급번호"`, [SW_ID, weekAgo]),
    q<Stored>(`SELECT x."사례번호", x."순위", x."점수", x."이유", x."근거", x."기록번호", x."꼬리표", x."이전순위", x."만든시각", x."AI한줄"
      FROM "오늘의목록" x ${scope} WHERE x."날짜" = ?2`, [SW_ID, today]),
    // 피드백: 오늘의 목록에서 누른 것만, 어르신마다 가장 최근 한 줄(최신 = 1) + 오늘 누른 줄 (활동 기록에 써요)
    q<FbRow>(`SELECT * FROM (SELECT x.*, row_number() OVER (PARTITION BY x."사례번호" ORDER BY x."저장시각" DESC, x."피드백번호" DESC) AS "최신"
      FROM "피드백" x ${scope} WHERE x."알림" IS NULL) WHERE "최신" = 1 OR "날짜" = ?2`, [SW_ID, today]), // 사례 일정 알림에서 누른 것(알림 칸)은 오늘의 목록과 따로예요
    q<ReqRow>(`SELECT x.* FROM "확인요청" x ${scope} ORDER BY x."요청시각"`, [SW_ID]),
    q<LinkRow>(`SELECT x."사례번호", x."연계종류", x."기관명", x."추천내용",
        coalesce(x."거절이유", CASE WHEN x."상태" = '거절' THEN x."근거" END) AS "거절이유", x."상태", x."결정시각", x."추천시각"
      FROM "연계" x ${scope} WHERE x."상태" IN ('승인', '거절') ORDER BY x."추천시각"`, [SW_ID]),
    // 원인: 생활지원사가 이유 버튼으로 답한 식사량 이유 (가장 최근 것)
    q<CauseRow>(`SELECT x."사례번호", x."기록번호", x."일자", x."이유", x."이유_원문" FROM "변화한점" x ${scope}
      WHERE x."항목" = '식사량' AND x."이유" IS NOT NULL AND x."일자" >= ?2 ORDER BY x."일자"`, [SW_ID, since]),
    // 체크해야 할 점 중 "전담복지사 보고" (긴급은 아닌 것) 최근 4주
    q<ReportRow>(`SELECT x."사례번호", x."일자", x."할_일", x."근거" FROM "체크할점" x ${scope}
      WHERE x."누가" = '전담복지사 보고' AND coalesce(x."긴급", '') = '' AND x."일자" >= ?2 ORDER BY x."일자"`, [SW_ID, addDaysIso(today, -28)]),
    // 사례 일정 알림 [확인함]·[해당 없음]: 어르신·알림마다 가장 최근 한 줄
    q<AlertRow>(`SELECT * FROM (SELECT x."피드백번호", x."날짜", x."사례번호", x."종류", x."알림", x."저장시각",
        row_number() OVER (PARTITION BY x."사례번호", x."알림" ORDER BY x."저장시각" DESC, x."피드백번호" DESC) AS "최신"
      FROM "피드백" x ${scope} WHERE x."알림" IS NOT NULL) WHERE "최신" = 1`, [SW_ID]),
    // 오늘의 목록 신호 (채은 점수표 1절): 변화한점 나빠짐·좋아짐 / 거동·낙상의 휘청·넘어짐 (같은 기록에서 사고 긴급이 나왔으면 다친 넘어짐) / 체크할점 자기방임 의심
    q<SigRow>(`SELECT 'change' AS kind, x."사례번호" AS eid, x."일자" AS day, x."기록번호" AS rid, r."방식" AS way, r."저장시각" AS saved,
        coalesce(nullif(x."근거", ''), r."메모") AS quote, x."항목" AS item, x."방향" AS dir, x."지난_방문과_비교" AS cmp, 0 AS injured, st."값" AS state
      FROM "변화한점" x ${scope} JOIN "방문기록" r ON r."기록번호" = x."기록번호"
        LEFT JOIN "상태" st ON st."기록번호" = x."기록번호" AND st."소분류" = x."항목"
      WHERE x."일자" BETWEEN ?2 AND ?3 AND x."방향" IN ('나빠짐', '좋아짐')
      UNION ALL
      SELECT 'fall', x."사례번호", x."일자", x."기록번호", r."방식", r."저장시각", coalesce(nullif(x."근거", ''), r."메모"), x."낙상", NULL, NULL,
        (EXISTS (SELECT 1 FROM "긴급" g WHERE g."기록번호" = x."기록번호" AND g."종류" LIKE '사고%')
          OR EXISTS (SELECT 1 FROM "체크할점" c WHERE c."기록번호" = x."기록번호" AND c."긴급" LIKE '%사고%')), x."값"
      FROM "상태" x ${scope} JOIN "방문기록" r ON r."기록번호" = x."기록번호"
      WHERE x."일자" BETWEEN ?2 AND ?3 AND x."소분류" = '거동·낙상' AND x."낙상" IN ('휘청', '넘어짐')
      UNION ALL
      SELECT 'neglect', x."사례번호", x."일자", x."기록번호", r."방식", r."저장시각", coalesce(nullif(x."근거", ''), r."메모"), NULL, NULL, x."비교한_기록",
        EXISTS (SELECT 1 FROM "상태" s WHERE s."기록번호" = x."기록번호" AND s."소분류" = '복약·음주' AND s."값" = '나쁨'), NULL
      FROM "체크할점" x ${scope} JOIN "방문기록" r ON r."기록번호" = x."기록번호"
      WHERE x."일자" BETWEEN ?2 AND ?3 AND x."신호" = ?4
      UNION ALL
      SELECT 'ok', x."사례번호", x."일자", x."기록번호", r."방식", r."저장시각", coalesce(nullif(x."근거", ''), r."메모"), x."소분류", NULL, NULL, 0, x."값"
      FROM "상태" x ${scope} JOIN "방문기록" r ON r."기록번호" = x."기록번호"
      WHERE x."일자" BETWEEN ?2 AND ?3 AND x."값" = '양호'`, [SW_ID, sigFrom, today, SCORE.neglect]), // ok = 상태 양호: 점수에는 안 쓰고 어르신 상세 근거로만 보내요
  ]);

  /* ---------- 기록 ---------- */
  const recsBy = new Map<string, Rec[]>();
  for (const r of recRows) {
    const rec: Rec = {
      id: r.id, eid: r.eid, day: r.day, time: r.time || hmOf(r.saved), way: r.way === "방문" || r.way === "전화" ? r.way : null, text: r.text ?? "",
      meal: (MEALS as readonly string[]).includes(r.meal ?? "") ? (r.meal as Meal) : null, log: r.log, safe: r.safe, saved: r.saved,
    };
    recsBy.set(r.eid, [...(recsBy.get(r.eid) ?? []), rec]);
  }
  const recsOf = (id: string) => recsBy.get(id) ?? [];
  const mealsBy = new Map<string, MealEv[]>();
  for (const r of recRows) if (r.meal || r.skip) mealsBy.set(r.eid, [...(mealsBy.get(r.eid) ?? []),
    { day: r.day, saved: r.saved, recId: r.id, way: r.way === "방문" || r.way === "전화" ? r.way : null, quote: r.text ?? "", amount: r.meal, skip: r.skip }]);
  const mealsOf = (id: string) => mealsBy.get(id) ?? [];

  /* ---------- 긴급 ---------- */
  const emergencies: Emergency[] = emRows.map((x) => toEmergency(x));
  const hospitalEm = new Map<string, Emergency>(); // 입원·사고 처리함으로 "처리 중(입원)"이 된 분
  for (const em of emergencies) if (em.status === "입원·사고 처리함" && !hospitalEm.has(em.elderId)) hospitalEm.set(em.elderId, em);

  /* ---------- 어르신 ---------- */
  const closedNotes = reqRows.filter((r) => r.상태 === "닫힘");
  const lastNote = (id: string, topic: string) => closedNotes.filter((r) => r.사례번호 === id && r.주제 === topic).at(-1);
  const causeOf = new Map<string, string>();
  // 변화한점의 이유와 확인 요청 답(식사량만) 중 더 최근 것 (규칙은 cause.ts). 저장시각은 위에서 읽은 기록에서 찾아서 DB를 더 읽지 않아요
  const savedAt = new Map(recRows.map((r) => [r.id, r.saved])), mealNotes = closedNotes.filter((r) => r.주제 === "식사량");
  for (const id of new Set([...causeRows, ...mealNotes].map((r) => r.사례번호))) {
    const cause = pickCause(causeRows.filter((c) => c.사례번호 === id).map((c) => ({ ...c, 저장시각: savedAt.get(c.기록번호 ?? "") })), mealNotes.filter((r) => r.사례번호 === id), dayOf);
    if (cause) causeOf.set(id, cause);
  }

  const elders: (Elder & Geo & More)[] = elderRows.map((x) => {
    const recs = recsOf(x.사례번호), visits = recs.filter((r) => r.way === "방문" && r.log);
    const start = x.서비스_개시일 && daysBetween(x.서비스_개시일, today) <= 180 ? md(x.서비스_개시일) : undefined; // 반년보다 오래되면 날짜만으로 해를 헷갈려서 안 넣어요
    const svc = svcOf(x);
    const after = lastNote(x.사례번호, NOTE_AFTER);
    const links: LinkRec[] = [], rejected: string[] = [];
    for (const l of linkRows.filter((r) => r.사례번호 === x.사례번호)) {
      const kind = kindOfLink(l.추천내용, l.연계종류), date = md(dayOf(l.결정시각 ?? l.추천시각));
      if (l.상태 === "승인") links.push({ kind, org: l.기관명 ?? undefined, date, state: "진행" });
      else if (l.거절이유 === "이미 받고 계심") links.push({ kind, date, state: "이미" });
      else if (!rejected.includes(kind)) rejected.push(kind);
    }
    const reports = reportRows.filter((r) => r.사례번호 === x.사례번호).map((r) => ({ date: md(r.일자), text: r.할_일 || r.근거 || "" }));
    return {
      id: x.사례번호, name: x.가명, sex: x.성별 ?? undefined, age: x.나이 ?? undefined, usual: x.평소 ?? undefined, social: x.사회참여 ?? undefined,
      ...(x.재사정_대체 === "예" ? { replaced: true } : {}), ...(x.특화지원 === "예" ? { special: true } : {}),
      ...(x.m5 ? { m5: `${x.m5}${x.상담일시 ? ` (${x.상담일시.slice(0, 10)})` : ""}` } : {}),
      ...(after ? (after.답변 ? { afterNote: after.답변 } : { afterCheck: true }) : {}),
      ...(links.length ? { links } : {}), ...(rejected.length ? { rejected } : {}), ...(reports.length ? { reports } : {}),
      worker: x.담당_생활지원사, group: x.대상자군 === "중점돌봄군" ? "중점" : "일반", dong: x.행정동 ?? "", gu: x.시군구 ?? undefined,
      records: recs.slice(-KEEP).map((r) => ({ date: md(r.day), time: r.time, ...(r.way ? { way: r.way } : {}), meal: r.meal, text: r.text })),
      lastNote: visits.length ? `지난번 ${short(visits.at(-1)!.log!, 40)}` : "지난 방문 기록이 없어요",
      cause: causeOf.get(x.사례번호) ?? null, yesterdayRank: null,
      lat: typeof x.위도 === "number" ? x.위도 : null, lng: typeof x.경도 === "number" ? x.경도 : null,
      ...(svc ? { svc, svcNote: svcNoteOf(x, svc) } : {}), ...(start ? { start } : {}), worseStreaks: [], neglectSignals: [],
    };
  });
  const byId = new Map(elders.map((e) => [e.id, e]));
  const nameOf = (id: string) => `${byId.get(id)?.name ?? id} 어르신`;

  /* ---------- 오늘의 목록 (서비스중인 분만 계산 · 바뀐 줄만 저장) ---------- */
  const live = elderRows.filter((x) => x.서비스상태 === "서비스중");
  const sigOf = new Map<string, { changes: ChangeEv[]; falls: FallEv[]; neglect: NeglectEv[] }>();
  const oksOf = new Map<string, OkEv[]>();
  for (const s of sigRows) {
    const ev: Ev = { day: s.day, saved: s.saved, recId: s.rid, way: s.way === "방문" || s.way === "전화" ? s.way : null, quote: s.quote ?? "" };
    if (s.kind === "ok") { oksOf.set(s.eid, [...(oksOf.get(s.eid) ?? []), { ...ev, item: s.item ?? "" }]); continue; }
    const g = sigOf.get(s.eid) ?? { changes: [], falls: [], neglect: [] }; sigOf.set(s.eid, g);
    if (s.kind === "change") g.changes.push({ ...ev, item: s.item ?? "", dir: s.dir ?? "", cmp: s.cmp, state: s.state });
    else if (s.kind === "fall") g.falls.push({ ...ev, kind: s.item === "넘어짐" ? "넘어짐" : "휘청", injured: Boolean(s.injured) });
    else g.neglect.push({ ...ev, compared: s.cmp, drink: Boolean(s.injured) });
  }
  // 입원 뒤 [재개]한 날: [재개] 때 남긴 "퇴원 후 상황" 줄 (확인요청 표, 닫힘)
  const resumedOf = (id: string) => { const n = lastNote(id, NOTE_AFTER); return n ? dayOf(n.요청시각) : null; };
  const scoreInput = (x: ElderRow): ScoreElder => ({
    id: x.사례번호, group: x.대상자군 === "중점돌봄군" ? "중점" as const : "일반" as const, start: x.서비스_개시일, resumed: resumedOf(x.사례번호), usual: x.평소,
    phq9: x.PHQ9_점수, mmse: x.MMSEDS_점수, age: x.나이, sex: x.성별, edu: x.교육연수, ...(sigOf.get(x.사례번호) ?? { changes: [], falls: [], neglect: [] }),
    meals: mealsOf(x.사례번호), // 식사량을 0으로 돌릴 때 봐요 (양 보통 + 끼니 거름 아님 · 채은 20:59)
  });
  const ranked = scoreAll(live.map(scoreInput), today);
  for (const x of elderRows) { // 서비스중이 아닌 분도 (어르신 상세용)
    const e = byId.get(x.사례번호)!;
    e.worseStreaks = worseStreaks(scoreInput(x), today);
    e.marks = elderMarks(recsOf(x.사례번호).slice(-KEEP).map((r) => r.id), { ...(sigOf.get(x.사례번호) ?? { changes: [], falls: [], neglect: [] }), oks: oksOf.get(x.사례번호) });
    e.neglectSignals = neglectSignals(sigOf.get(x.사례번호)?.neglect ?? [], today);
  }
  const lastSignal = new Map(ranked.map((r) => [r.elderId, r.lastSaved]));
  const { rows: todayRows, writes } = await syncToday(today, ranked, stored);
  await fillAiLines(today, todayRows, recsOf);
  const today_ = todayRows.map(toItem);

  /* ---------- 피드백: 어르신마다 지금 살아 있는 한 줄 ---------- */
  const feedback: Record<string, Feedback> = {};
  for (const f of fbRows.filter((r) => r.최신 === 1)) {
    const item = today_.find((t) => t.elderId === f.사례번호);
    if (f.종류 === "확인") {
      // [확인함] 뒤에 새 신호(나빠짐·휘청·넘어짐·자기방임 의심) 기록이 들어오면 다시 들어와요. 점수와 주는 뒤에서 계속 세요
      const again = (lastSignal.get(f.사례번호) ?? "") > f.저장시각;
      if (again) { if (item) item.back = md(f.날짜); continue; }
    } else if (f.종류 === "무시") { if (!f.제외기한 || f.제외기한 < today) continue; } // 이번 주 일요일까지만
    else if (f.날짜 !== today) continue; // [순서 바꿈]은 그날만 보여요 (순서는 다음 계산 때 점수대로)
    feedback[f.사례번호] = {
      kind: f.종류, date: md(f.날짜), at: hmOf(f.저장시각), ...(f.순위 != null ? { rank: f.순위 } : {}),
      ...(f.이유 ? { why: f.이유 } : {}), ...(f.메모 ? { note: f.메모 } : {}), ...(f.제외기한 ? { until: md(f.제외기한) } : {}),
    };
  }

  /* ---------- 사례 일정 알림: "알림|어르신id" → 확인함(확인) / 해당 없음(무시) ---------- */
  const alertChecks: Record<string, { kind: "확인" | "무시"; date: string }> = {};
  for (const a of alertRows) if (a.종류 === "확인" || a.종류 === "무시") alertChecks[`${a.알림}|${a.사례번호}`] = { kind: a.종류, date: md(a.날짜) };

  /* ---------- 확인 요청 · 답 ---------- */
  const requests: Record<string, CheckRequest> = {};
  const answers: Record<string, { date: string; text: string }> = {};
  for (const r of reqRows) {
    if (NOTE_TOPICS.includes(r.주제)) continue;
    const k = `${r.사례번호}|${r.주제}`;
    if (r.상태 === "열림") requests[k] = { elderId: r.사례번호, topic: r.주제, note: r.메모 ?? "", date: md(dayOf(r.요청시각)) };
    else if (r.답변) answers[k] = { date: md(dayOf(r.답변시각)), text: r.답변 };
  }

  /* ---------- 연락 안 됨 (어제·오늘 못 만난 기록) ---------- */
  const noContact: NoContact[] = [];
  const yesterday = addDaysIso(today, -1);
  for (const x of elderRows) {
    const recs = recsOf(x.사례번호), miss = recs.filter((r) => r.day >= yesterday && MISSED.includes(r.safe ?? ""));
    if (!miss.length) continue;
    const lastMiss = miss.at(-1)!, after = recs.filter((r) => r.saved > lastMiss.saved && !MISSED.includes(r.safe ?? ""));
    const notes = closedNotes.filter((r) => r.사례번호 === x.사례번호 && r.주제 === NOTE_NO_CONTACT);
    const settled = notes.filter((r) => (r.답변시각 ?? "") > lastMiss.saved).at(-1), before = notes.filter((r) => (r.답변시각 ?? "") <= lastMiss.saved).at(-1);
    const cut = emRows.find((e) => e.사례번호 === x.사례번호 && e.종류 === "연락 두절" && e.등록시각 > lastMiss.saved);
    const done = after.length ? `연락됨 · ${md(after[0].day)} ${after[0].time}` : settled ? `간접 확인됨 (${settled.답변}) · ${hmOf(settled.답변시각)}` : cut ? `연락 두절 · ${hmOf(cut.등록시각)}` : undefined;
    noContact.push({ elderId: x.사례번호, tries: miss.map((r) => `${md(r.day)} ${r.time}`), ...(done ? { done } : {}), ...(before ? { last: `${md(dayOf(before.답변시각))} 간접 확인함 (${before.답변})` } : {}) });
  }

  /* ---------- 소식 (서비스중이 아닌 분, 순위 없음) ---------- */
  const news: News[] = [];
  const monday = mondayOf(today);
  for (const x of elderRows) {
    const e = byId.get(x.사례번호)!, svc = e.svc;
    if (!svc) continue;
    const recs = recsOf(x.사례번호), last = recs.filter((r) => r.text).at(-1);
    const missWeek = recs.filter((r) => r.day >= monday && MISSED.includes(r.safe ?? "")).at(-1);
    const more = missWeek ? { missWeek: md(missWeek.day) } : {};
    const em = hospitalEm.get(x.사례번호);
    if (svc === "처리 중(입원)" && em) {
      news.push({ id: `nw-${em.id}`, elderId: e.id, kind: "확인만", text: `${em.type} · 입원·사고 처리함 → 서비스 중지 여부는 입원 기간을 보고 정해요`, date: em.decidedAt.split(" ")[0] || md(today), fromEm: em.id, ...more });
      continue;
    }
    const end = endOf(x), soon = end ? daysBetween(today, end) <= 14 : false;
    const todo = Boolean(last && /퇴원/.test(last.text)) || soon;
    news.push({
      id: `nw-${e.id}`, elderId: e.id, kind: todo ? "할 일 있음" : "확인만",
      text: (last ? `${md(last.day)} ${short(last.text, 50)}` : svc === "사후관리" ? "사후관리 중" : "새 소식 없음") + (todo ? " → 재개 준비" : ""),
      date: last ? md(last.day) : md(x.중지_시작일 ?? today), ...(soon && end ? { due: md(end) } : {}), ...more,
    });
  }

  /* ---------- 비서 활동 기록 (DB에 따로 남기지 않고, 오늘 일어난 일로 그때그때 만들어요 · id가 같아서 화면이 새 줄만 알아봐요) ---------- */
  const log: AgentLog[] = [];
  const firstAt = todayRows.length ? hmOf(todayRows.map((r) => r.만든시각).sort()[0]) : hmOf(new Date().toISOString());
  const liveRecs = live.reduce((n, x) => n + recsOf(x.사례번호).length, 0);
  log.push({ id: `lg-${today}-read`, at: firstAt, who: "02", text: `어르신 ${live.length}명의 최근 ${READ_DAYS / 7}주 기록 ${liveRecs.toLocaleString()}건을 읽고, 한 분 한 분 평소와 비교했어요 (AI 태그의 나빠짐·휘청·넘어짐·확인 필요 신호로 점수를 매김)` });
  log.push({ id: `lg-${today}-list`, at: firstAt, who: "02", text: `신호가 있는 ${ranked.length}명으로 오늘의 목록을 만들었어요 · 첫 화면 ${TOP_N}명` });
  for (const t of today_) {
    const s = todayRows.find((r) => r.사례번호 === t.elderId)!;
    if (dayOf(s.만든시각) !== today || (!t.fresh && !t.up)) continue;
    log.push({ id: `lg-rk-${t.elderId}-${s.만든시각}`, at: hmOf(s.만든시각), who: "02", elderId: t.elderId,
      text: `${nameOf(t.elderId)} · 지난 기록과 비교해 다시 계산 → ${t.rank}위 (${t.reason}) · ${t.fresh ? "● 새로 들어옴" : `↑ 방금 올라옴 (${t.prevRank}위 → ${t.rank}위)`}` });
  }
  for (const x of emRows) {
    if (dayOf(x.등록자 ? x.등록시각 : arrivedOf(x)) === today) log.push(x.등록자
      ? { id: `lg-em-${x.긴급번호}`, at: hmOf(x.등록시각), who: "사람", elderId: x.사례번호, em: x.긴급번호, text: `${nameOf(x.사례번호)} · 긴급 "${x.종류}" 직접 등록 (전화 보고)` }
      : { id: `lg-em-${x.긴급번호}`, at: hmOf(arrivedOf(x)), who: "02", elderId: x.사례번호, em: x.긴급번호, pop: !x.처리결과, text: `${nameOf(x.사례번호)} · 긴급 "${x.종류}" → 긴급 칸에 바로 올렸어요 (아침을 기다리지 않아요)` });
    if (x.처리결과 && dayOf(x.처리시각) === today) log.push({ id: `lg-st-${x.긴급번호}-${x.처리시각}`, at: hmOf(x.처리시각), who: "사람", elderId: x.사례번호, text: `${nameOf(x.사례번호)} · 긴급 처리 결과 "${x.처리결과}" (전담복지사가 골랐어요)` });
  }
  for (const f of fbRows.filter((r) => r.날짜 === today)) {
    const lab = f.종류 === "확인" ? "확인함" : f.종류 === "무시" ? `이번 주 제외 (~${md(f.제외기한)})` : "순서 바꿈 (기록만, 순서는 다음 계산 때 점수대로)";
    log.push({ id: `lg-fb-${f.피드백번호}`, at: hmOf(f.저장시각), who: "사람", elderId: f.사례번호, text: `${nameOf(f.사례번호)} · ${lab}${f.순위 ? ` · 그때 ${f.순위}위` : ""}` });
  }
  for (const a of alertRows.filter((r) => r.날짜 === today))
    log.push({ id: `lg-al-${a.피드백번호}`, at: hmOf(a.저장시각), who: "사람", elderId: a.사례번호, text: `${nameOf(a.사례번호)} · ${a.알림} 알림 ${a.종류 === "무시" ? "해당 없음" : "확인함"}` });
  log.sort((a, b) => a.at.localeCompare(b.at));

  const builtAt = `${md(today)} ${todayRows.length ? hmOf(todayRows.map((r) => r.만든시각).sort().at(-1)) : hmOf(new Date().toISOString())}`;
  return { db: { builtAt, elders, emergencies, today: today_, feedback, requests, answers, news, noContact, log, alertChecks }, writes };
}

/** 오늘의 목록 AI 한 줄 (채은 12/14): 첫 화면 8명 중 가장 최근 기록이 저장된 기록번호와 다른 분만 제미나이를 불러요.
 *  실패해도 대시보드는 그대로 보여요. AI_LINE_OFF=1 이면 부르지 않아요 (시험할 때) */
async function fillAiLines(today: string, rows: Stored[], recsOf: (id: string) => Rec[]) {
  if (process.env.AI_LINE_OFF === "1") return;
  const from = addDaysIso(today, -(AI_SET.days - 1));
  const need = rows.filter((r) => {
    if (r.순위 > TOP_N) return false;
    const last = recsOf(r.사례번호).filter((x) => x.day >= from).sort((a, b) => a.day.localeCompare(b.day) || a.saved.localeCompare(b.saved)).at(-1);
    return last && lineRecord(r.AI한줄) !== last.id;
  });
  if (!need.length) return;
  try {
    const out = await refreshAiLines(lineDeps(today, need.map((r) => ({ 사례번호: r.사례번호, 순위: r.순위, 이유: r.이유, 근거: r.근거, AI한줄: r.AI한줄 ?? null }))));
    for (const r of rows) if (out.문장[r.사례번호]) r.AI한줄 = out.문장[r.사례번호];
  } catch (e) {
    console.error("AI 한 줄을 만들지 못했어요.", e instanceof Error ? e.message : e);
  }
}

/** DB "서비스상태" → 화면 ServiceStatus (서비스중이면 비워 둬요, 화면이 서비스중으로 봐요) */
function svcOf(x: ElderRow): ServiceStatus | undefined {
  if (x.서비스상태 === "중지") return "서비스 중지";
  if (x.서비스상태 === "처리 중(입원)" || x.서비스상태 === "사후관리") return x.서비스상태;
  return undefined;
}
/** 중지 끝나는 날 = 중지_시작일 + 예정기간(일) */
const endOf = (x: ElderRow) => {
  const days = parseInt((x.중지_예정기간 ?? "").replace(/\D/g, "")) || 0;
  return x.중지_시작일 && days ? addDaysIso(x.중지_시작일, days) : null;
};
function svcNoteOf(x: ElderRow, svc: ServiceStatus) {
  if (svc === "처리 중(입원)") return `${md(x.중지_시작일)} 처리`;
  if (svc === "서비스 중지") { const end = endOf(x); return [x.중지_사유, end ? `~${md(end)}` : ""].filter(Boolean).join(", "); }
  return undefined;
}

/** 긴급이 들어온 때: 생활지원사 기록에서 온 카드는 그 기록의 날·시각(한국), 없으면 등록시각.
 *  등록시각은 DB에 올린 때라, 여러 건을 한꺼번에 올리면 옛 카드도 "방금 들어옴"이 돼서 기록 날짜를 봐요 */
const arrivedOf = (x: EmRow) => {
  if (!x.rd || (!/^\d{2}:\d{2}$/.test(x.rt ?? "") && x.rd === dayOf(x.등록시각))) return x.등록시각; // 시각이 없는 오늘 기록은 저장한 때
  const t = Date.parse(`${x.rd}T${/^\d{2}:\d{2}$/.test(x.rt ?? "") ? x.rt : "00:00"}:00+09:00`);
  return Number.isNaN(t) ? x.등록시각 : new Date(Math.min(t, Date.parse(x.등록시각))).toISOString();
};

/** DB 긴급 한 줄 → 화면 Emergency */
export function toEmergency(x: EmRow): Emergency {
  // 언제: 생활지원사 기록에서 온 카드는 그 방문 날·시각, 직접 등록한 카드는 등록한 때
  const at = x.rd ? `${md(x.rd)} ${x.rt ?? hmOf(x.등록시각)}` : `${md(dayOf(x.등록시각))} ${hmOf(x.등록시각)}`;
  const form13 = x.서식13호 ? fromSaved(x.서식13호) : null;
  const { text, evidence } = splitEvidence(x.내용);
  const place = x.발생장소 === "집 안" || x.발생장소 === "집 밖" ? x.발생장소 : "";
  const scene = x.등록자 || x.발생일시 || x.발견일시 || x.발생장소 || x.최초발견자
    ? { scene: { atDay: (x.발생일시 ?? "").slice(0, 10), at: (x.발생일시 ?? "").slice(11, 16), foundDay: (x.발견일시 ?? "").slice(0, 10), found: (x.발견일시 ?? "").slice(11, 16), place: place as "" | "집 안" | "집 밖", finder: x.최초발견자 ?? "" } } : {};
  return {
    id: x.긴급번호, elderId: x.사례번호, type: EMERGENCY_TYPES.includes(x.종류) ? x.종류 : x.종류.split(";")[0], at, text, ...(evidence.length ? { evidence } : {}),
    status: (x.처리결과 as EmergencyStatus | null) ?? null, decidedAt: x.처리시각 ? `${md(dayOf(x.처리시각))} ${hmOf(x.처리시각)}` : "",
    form13: form13 as Form13 | null, checked: x.서식13호_확인 === 1,
    isNew: !x.처리결과 && !x.등록자 && Date.now() - Date.parse(arrivedOf(x)) < 86_400_000, assumed: false, // isNew "방금 들어옴": 들어온 지 하루 안
    ...(x.compared ? { compared: x.compared.split(";").map((d) => md(d)).join(", ") } : {}),
    ...(x.신고시각 ? { reportedBy: x.신고자 ?? SW_ID, reportedAt: `${md(dayOf(x.신고시각))} ${hmOf(x.신고시각)}` } : {}),
    ...(x.등록자 ? { registrar: x.등록자 } : {}), ...scene,
  };
}
