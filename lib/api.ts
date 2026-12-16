// 화면이 에이전트·서버를 부르는 곳은 이 파일 하나예요.
// - USE_MOCK = true (기본): lib/mock.ts 의 예시 결과로 움직여요. 1차 시연(12/11)은 이쪽이에요.
// - 에이전트가 준비되면 .env.local 에 NEXT_PUBLIC_USE_MOCK=false 를 넣으면 아래 fetch 쪽으로 바뀌어요.
// - 주소와 데이터 모양은 docs/API_계약_초안.md (제안)를 따라요. 에이전트 팀과 합의하면 같이 고쳐요.
// - API 키 같은 비밀 값은 여기에 넣지 않아요 (공개 저장소). 서버 쪽 app/api/... 에서만 써요.
import * as mock from "./mock";
import type { CheckRequest, VisitQuestion, LinkRec, RegisterInput, Dashboard, Elder, EmergencyStatus, Feedback, Form13, MemoResult, SaveRecordInput } from "./types";

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json() as Promise<T>;
}
const post = <T>(path: string, body: unknown) => call<T>(path, { method: "POST", body: JSON.stringify(body) });

/** 저장은 됐는데 새 화면 내용을 못 읽은 것. 저장 실패와 달라서, 다시 누르면 두 번 저장될 수 있어요 */
export class SavedButStale extends Error {}
/** 처리 전 긴급 가운데 가장 늦게 들어온 시각 (새 긴급이 왔는지만 가볍게 물어봐요) */
export const latestEmergency = () => call<{ at: string }>("/api/emergencies/latest", { cache: "no-store" }).then((r) => r.at);
const reload = () => getDashboard().catch((): never => { throw new SavedButStale(); });

/* ---------- 생활지원사 (에이전트 A) ---------- */

/** 담당 어르신 목록 */
export async function getElders(): Promise<Elder[]> {
  if (USE_MOCK) return mock.loadDB().elders;
  return call<Elder[]>("/api/elders");
}

/** 메모 글 → 태그·이유 묻기·긴급 여부·업무일지 초안 */
export async function analyzeMemo(elderId: string, text: string): Promise<MemoResult> {
  if (USE_MOCK) { await wait(1100); return mock.mockAnalyze(text); }
  return post<MemoResult>("/api/memo", { elderId, text });
}

/** 확인한 기록 저장 (긴급이면 전담복지사 긴급 칸에 바로 떠요) */
export async function saveRecord(input: SaveRecordInput) {
  if (USE_MOCK) { await wait(300); return mock.mockSaveRecord(input); }
  return post<{ elder: Elder; emergency: unknown }>("/api/records", input);
}

/* ---------- 전담복지사 (에이전트 B) ---------- */

/** 긴급 · 오늘의 목록 · 어르신 기록을 한 번에 */
export async function getDashboard(): Promise<Dashboard> {
  if (USE_MOCK) return mock.loadDB();
  return call<Dashboard>("/api/social-worker/dashboard");
}

/** 긴급 처리 결과 (null = 되돌리기). 오분류가 아니면 제13호 초안이 같이 와요 */
export async function setEmergencyStatus(id: string, status: EmergencyStatus | null): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockSetEmergency(id, status);
  await post(`/api/emergencies/${id}/status`, { status });
  return reload();
}

/** 제13호 초안을 고친 내용 (제출은 사람이 직접 해요. 제출 API는 만들지 않아요) */
export async function saveForm13(id: string, form: Form13, checked: boolean): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockSaveForm13(id, form, checked);
  await post(`/api/emergencies/${id}/form13`, { form, checked });
  return reload();
}

/** 오늘의 목록 피드백: 확인 / 수정 / 무시 (null = 되돌리기) */
export async function sendFeedback(elderId: string, fb: Feedback | null): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockFeedback(elderId, fb);
  await post("/api/feedback", { elderId, feedback: fb });
  return reload();
}

/** 생활지원사에게 확인 요청 (같은 어르신·같은 주제는 하나만) */
export async function sendCheckRequest(req: CheckRequest): Promise<Dashboard> {
  if (USE_MOCK) { await wait(300); return mock.mockCheckRequest(req); }
  await post("/api/check-requests", req);
  return reload();
}

/** 학대 의심 카드 [신고함]: 누가·언제 남겨요 (다시 누르면 지움) */
export async function reportEmergency(id: string): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockReport(id);
  await post(`/api/emergencies/${id}/report`, {});
  return reload();
}
/** 소식 칸 [재개]: 서비스중으로 (입원이면 "퇴원 후 상황" 한 줄) */
export async function resumeService(elderId: string, after?: string): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockResume(elderId, after);
  await post(`/api/elders/${elderId}/resume`, { after });
  return reload();
}
/** 연락 안 됨 줄 처리 (null = 되돌리기) */
export async function settleNoContact(elderId: string, action: "간접 확인됨" | "연락 두절" | null, who?: string): Promise<Dashboard> {
  if (USE_MOCK) return action ? mock.mockNoContact(elderId, action, who) : mock.mockNoContactUndo(elderId);
  await post(`/api/no-contact/${elderId}`, { action, who });
  return reload();
}
/** [긴급 직접 등록] / 상세의 [긴급으로 올리기] */
export async function registerEmergency(input: RegisterInput): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockRegister(input);
  await post("/api/emergencies", input);
  return reload();
}
/** 확인 요청에 답하기 (예시 모드에서만). fromCaregiver: 생활지원사 화면에서 답함 / 없으면 전담복지사 화면의 시연 버튼
 *  진짜 연결의 주소는 아직 없어요 (은혜·재훈과 정할 일) */
export async function answerRequest(elderId: string, topic: string, text: string, fromCaregiver = false): Promise<Dashboard> {
  await wait(200);
  return mock.mockAnswer(elderId, topic, text, fromCaregiver);
}
/** 알림 줄 [확인함]·[해당 없음] → 피드백 표 (종류: 확인/무시, 알림 칸: "돌봄군 전환"·사례 일정 종류 · 채은 12/14). kind null = 되돌리기 */
export async function checkAlert(elderId: string, alert: string, kind: "확인" | "무시" | null): Promise<Dashboard> {
  if (USE_MOCK) { await wait(150); return mock.mockCheckAlert(elderId, alert, kind); }
  await post("/api/feedback", { elderId, feedback: kind ? { kind, date: mock.DEMO_TODAY.md, alert } : null, alert });
  return reload();
}
/** [상담 준비]: 만나서 여쭤볼 질문 (저장하지 않아요). 진짜 연결 주소는 아직 없어요 (채은·재훈과 정할 일) → 실제 연결이면 실패로 보여요 */
/** [상담 준비] 질문 2~3개. 진짜 연결: 재훈 GET /api/consult-prep?elderId= (채은 프롬프트 · 누를 때마다 새로, 저장 안 함)
 *  "있음" → 질문 · "달라진 기록 없음" → [] · "만들지 못함" → 오류 (화면은 "질문을 만들지 못했어요") */
type ConsultPrep = { 상태: "있음" | "달라진 기록 없음" | "만들지 못함"; 질문: { 질문: string; 근거: { 기록번호?: string; 일자: string; 방식?: string; 원문: string } }[]; 안내: string | null };
export async function visitQuestions(e: Elder): Promise<VisitQuestion[]> {
  if (USE_MOCK) { await wait(900); return mock.visitQuestions(e); }
  const r = await call<ConsultPrep>(`/api/consult-prep?elderId=${encodeURIComponent(e.id)}`, { cache: "no-store" });
  if (r.상태 === "만들지 못함") throw new Error(r.안내 ?? "질문을 만들지 못했어요");
  const day = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : d);
  return r.질문.map((x) => ({ q: x.질문, why: `${day(x.근거.일자)}${x.근거.방식 ? ` ${x.근거.방식}` : ""} “${x.근거.원문}”` }));
}
/** 연계 추천 [채택]·[거절]·[연계 끝남] (에이전트 B 연결 전 · 예시 모드) */
export async function saveLinks(elderId: string, links: LinkRec[], rejected: string[], note: string): Promise<Dashboard> {
  if (USE_MOCK) return mock.mockLinks(elderId, links, rejected, note);
  await post(`/api/elders/${elderId}/links`, { links, rejected, note });
  return reload();
}
/** 시연용: 생활지원사가 긴급 메모를 저장한 장면 (예시 모드에서만) */
export async function simulateUrgent(): Promise<Dashboard> {
  await wait(200);
  return mock.mockSimulateUrgent();
}
/** 시연용: 처음 상태로 */
export async function resetDemo(): Promise<Dashboard> {
  return mock.mockReset();
}
