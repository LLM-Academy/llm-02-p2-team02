// 화면과 API가 주고받는 데이터 모양 (제안 · docs/API_계약_초안.md 와 같은 이름)
// 에이전트 팀과 합의하면 이 파일과 문서를 같이 고쳐요.

export type Meal = "소량" | "보통" | "많음"; // 팀 예시 값 (project.md 5-1)
export type CareGroup = "일반" | "중점";

/** 방문 기록 한 건 */
export type VisitRecord = {
  date: string; // "12/2" (데모) — 실제는 ISO 날짜로 바꿀 예정
  time?: string; // "10:00" 시작 시각 (더미데이터)
  way?: "방문" | "전화"; // 방문인지 전화인지 (더미데이터)
  meal: Meal | null;
  text: string; // 생활지원사 메모 원문 (없으면 "")
};

/** 실제 태그 근거 한 줄 (lib/server/marks.ts) · rec = records 의 몇 번째 기록인지 */
export type ElderMark = { rec: number; item: string; dir: "나빠짐" | "좋아짐" | "괜찮음"; quote: string; extra: string[] };

/** 가상 어르신 (실제 개인정보 아님) */
/** 이어진 나빠짐 한 줄 (재훈 lib/server/score.ts Streak 과 같은 모양) */
export type Streak = { 항목: string; 주: number; 시작: string };
/** 자기방임 의심 신호 한 건 (재훈 NeglectSignal 과 같은 모양) · 술약 = 같은 기록 복약·음주가 "나쁨" */
export type NeglectSignal = { 날짜: string; 근거: string; 비교한_기록: string[]; 술약: boolean };
/** 방문 전 알림 한 줄 (GET /api/caregiver-todos, lib/server/caregiverTodos.ts · 은혜 12/14) */
export type CaregiverTodo = { elderId: string; date: string; topic: string; text: string; missed?: string };

export type Elder = {
  id: string;
  name?: string; // 가명 (모두 가상 인물 · 해나 더미데이터 / 재훈 음성 에이전트)
  sex?: string; // 성별 (더미데이터)
  age?: number; // 나이 (더미데이터)
  usual?: string; // 평소 모습 한 줄 (더미데이터 "평소" · A가 식사량 비교에 쓰는 칸)
  social?: string; // 상담지 사회참여 원문 (더미데이터 "사회참여") — 연계 추천 "평소: …" 줄 (B 요구사항 버전 2 F-1)
  replaced?: boolean; // 지난번 재사정을 모니터링으로 대신함 → 올해는 연속 대체 불가
  afterNote?: string; // 입원 뒤 [재개] 때 적은 "퇴원 후 상황" (상세에만, B 요구사항 버전 2 C)
  afterCheck?: boolean; // 입원 뒤 재개했는데 퇴원 후 상황을 비워 둠 → "퇴원 후 상황 확인 필요"
  links?: LinkRec[]; // 연계 진행 중 · 연계 중(이미 받고 계심) 줄 (D-8)
  rejected?: string[]; // [거절]한 연계 종류 (그 문제가 이어지는 동안 다시 안 뜸)
  // 한 장 정리·재사정 초안 (B 요구사항 버전 3 D-0, G)
  fam?: string; // 가족사항 첫 문장 (상담지)
  needs?: string[]; // 주요욕구 1~3
  sos?: string; // 비상연락처 (관계 + 번호, 더미)
  first?: string; // 첫 기록일 "9/29" — 재사정 초안 "기준: 첫 기록일 ~ 오늘"
  firstYear?: number;
  survey?: string[]; // 작년 선정조사 23문항 답 (S-1~9, P-1~7, M-1~7 순서)
  worseStreaks?: Streak[]; // 2주 이상 이어진 나빠짐 (재훈 dashboard · 채은 12/14) — 연계 카드·장기요양 버튼에 써요
  marks?: ElderMark[]; // 실제 태그 근거 (서버). 없으면 예시 모드라서 임시 태그를 써요
  neglectSignals?: NeglectSignal[]; // 자기방임 의심 신호 최근 4주 (재훈 dashboard · 채은 12/14) — 판정 아님
  tests?: Record<string, string>; // 마지막 검사일 {우울, 기억력, 낙상} "2026-08-12" · 하반기 검사 안 한 분 (채은 12/14)
  visitTodos?: { date: string; text: string; topic?: string; missed?: string }[]; // 방문 전 알림: 지난 기록에서 "다음 방문 확인"으로 남긴 할 일 (진짜 연결은 GET /api/caregiver-todos · missed: 그 뒤 확인 못 한 날)
  weekPlan?: { 방문?: number; 전화?: number } | null; // 주마다 안부확인 횟수 (제공계획 · 더미 일반 방문1+전화2 / 중점 방문2+전화1) — 생활지원사 첫 화면 "이번 주"
  lat?: number | null; // 지도로 보기: 더미데이터의 가짜 위치 (위도)
  lng?: number | null; // (경도)
  samples?: { label: string; text: string }[]; // 견본 메모 (재훈 data/E-001.json)
  worker: string; // 담당 생활지원사 (가상)
  group: CareGroup;
  dong: string; // 행정동
  records: VisitRecord[];
  lastNote: string; // 방문 전 알림 예시
  cause: string | null; // 생활지원사가 "이유 묻기"에서 답한 원인
  yesterdayRank: number | null;
  gu?: string; // 구 (더미데이터는 모두 달서구)
  svc?: ServiceStatus; // 서비스 상태 (없으면 서비스중) — B 요구사항 0절 표
  svcNote?: string; // 상태 옆 짧은 설명 예: "입원, ~12/30"
  start?: string; // 서비스 시작일 "11/30" — 새 대상자 꼬리표 (떼는 시점은 2단계 미정)
  m5?: string; // 지난 선정조사 M-5 자살생각 결과 한 줄 (더미)
  special?: boolean; // 특화지원 받는 중
  reports?: { date: string; text: string }[]; // 체크해야 할 점 "전담복지사 보고" (예: 한 번만 나온 큰소리) — 긴급은 아님
};

/** 연계 추천 [채택]·[거절 · 이미 받고 계심] 뒤 상세에 남는 줄 (B 요구사항 버전 2 D-8) */
export type LinkRec = { kind: string; org?: string; date: string; state: "진행" | "이미" };

/** 서비스 상태 (B 요구사항 0절) */
export type ServiceStatus = "서비스중" | "처리 중(입원)" | "서비스 중지" | "사후관리";

/** C. 중지·사후관리 소식 한 줄 (순위 없음) */
export type News = {
  id: string;
  elderId: string;
  kind: "할 일 있음" | "확인만";
  text: string; // 소식과 할 일 짧게
  due?: string; // 기한 "12/13"
  date: string; // 들어온 날
  fromEm?: string; // [입원·사고 처리함]으로 생긴 줄이면 그 긴급 id
  missWeek?: string; // 중지·처리 중 분 주 1회 전화가 안 됨 → "이번 주 연락 안 됨" (B 요구사항 버전 2 B)
};

/** 비서(에이전트) 활동 기록 한 줄 — 화면에서 "AI가 일하는 모습"을 보여 주려고 남겨요 (시연은 예시 결과) */
export type AgentLog = {
  id: string;
  at: string; // "10:42"
  who: "01" | "02" | "03" | "사람"; // Agent 01 기록 정리 · 02 우선순위 · 03 연계 · 전담복지사
  text: string;
  elderId?: string;
  em?: string; // 이 줄로 생긴 긴급 id
  pop?: boolean; // 생활지원사 메모로 들어온 긴급: 화면에 크게 알려요
};

/** 연락 안 됨: 1시간 뒤 다시 시도도 실패하면 오늘의 목록 맨 위 (B 요구사항 B) */
export type NoContact = { elderId: string; tries: string[]; done?: string; last?: string }; // last: 지난 간접 확인 결과 (예: "12/11 간접 확인함 (이웃)")

/** 이유 묻기: 질문과 버튼은 에이전트 A가 정해서 줘요 */
export type Ask = { question: string; options: string[] };

/** POST /api/memo 응답 */
export type MemoResult = {
  text: string;
  tags: { meal: Meal | null; state: string; change: string; check: string };
  ask: Ask | null;
  emergency: { type: string } | null;
  worklog: string;
};

/** POST /api/records 요청 */
export type SaveRecordInput = {
  elderId: string;
  text: string;
  reason: string | null;
  tags: MemoResult["tags"];
  worklog: string;
  emergency: { type: string } | null;
  todos?: string[]; // 이번 기록의 "다음 방문 확인" 할 일 → 다음 방문 전 알림 (B 요구사항 버전 3 UI-8-2)
  way?: "방문" | "전화"; // 방문인지 전화인지 (생활지원사 첫 화면 "이번 주 방문·전화" 세기)
  direct?: boolean; // 긴급을 생활지원사가 태그 확인 화면에서 직접 골랐어요 (체크해야 할 점 직접_표시, 은혜 12/11)
};

export type EmergencyStatus = "입원·사고 처리함" | "종결" | "서비스 중지" | "계속+관찰 강화" | "오분류"; // B 요구사항 A (12/11, 5개)

export type Form13 = {
  sido: string; sigungu: string; org: string;
  name: string; birth: string; sex: string; addr: string; recv: string; start: string;
  grp: string; special: string; env: string; contact: string;
  types: string[];
  place: string; placeEtc: string; at: string; cause: string; found: string; finder: string;
  detail: string; action: string; note: string;
};

export type Emergency = {
  id: string;
  elderId: string;
  type: string;
  also?: string[]; // 한 기록에서 같이 나온 다른 긴급 종류
  at: string; // "12/11 10:42"
  text: string;
  status: EmergencyStatus | null;
  decidedAt: string;
  form13: Form13 | null;
  checked: boolean;
  isNew: boolean;
  assumed: boolean; // 예전 값 (12/11 은혜: 긴급은 AI가 붙여요 → 화면의 "가정" 배지는 뗌)
  evidence?: string[]; // 함께 볼 기록: 같은 종류의 앞뒤 기록 (lib/emergencyEvidence.ts)
  compared?: string; // 큰소리 반복으로 붙은 학대 의심: 비교한 지난 기록 날짜
  reportedBy?: string; // 학대 의심 [신고함]: 누른 사람 (예: S-01)
  reportedAt?: string; // 학대 의심 [신고함]: 누른 시각
  registrar?: string; // [긴급 직접 등록]: 등록한 전담복지사 (예: S-01). 비어 있으면 생활지원사 메모에서 온 카드
  direct?: boolean; // 생활지원사가 직접 고른 긴급 (직접_표시). 없으면 AI가 찾은 것 ([네, 긴급이에요] 확인도 AI 쪽)
  scene?: EmergencyScene; // 직접 등록 때 전담복지사가 적은 발생·발견 정보 (제13호에 들어가요)
};

/** 발생·발견 정보: 생활지원사 화면에서 받지 않고 전담복지사가 채워요 (B 요구사항 A, 12/11) */
// atDay·foundDay: "2026-12-14" (채은 12/14 "날짜 선택도"). 날짜만 알고 시각을 모르면 시각은 빈 글자
export type EmergencyScene = { atDay?: string; at: string; foundDay?: string; found: string; place: "" | "집 안" | "집 밖"; finder: string };

/** [긴급 직접 등록] 입력 */
export type RegisterInput = { elderId: string; type: string; note: string } & EmergencyScene;

/** 오늘의 목록 한 줄 — 기록이 들어올 때마다 그 어르신만 다시 계산해요 (B 요구사항 버전 2 B) */
export type TodayItem = {
  elderId: string;
  rank: number;
  score: number | null; // 점수 (작은 수, 예: 2주 연속 9점) · null = 첫 주라 "다음 주부터"
  reason: string; // 정해진 틀 문장 (AI가 쓰지 않음)
  evidence: string; // 근거: 그 이유의 가장 최근 기록 1개
  yesterdayRank: number | null; // (버전 1 칸 · 버전 2부터 화면에 어제 대비는 안 써요)
  prevRank?: number | null; // 다시 계산하기 전 순위 (DB 오늘의목록 "이전순위" 칸)
  up?: string; // "↑ 방금 올라옴 (09:40 기록)"의 시각 — [확인함] 누를 때까지 남아요
  fresh?: string; // "● 새로 들어옴" 시각
  back?: string; // "● 다시 들어옴 (12/11 확인함)"의 확인한 날
  item?: string; // 이유의 항목 (예: "기분·정서") — 목록 그래프가 이 항목을 그려요
  proof?: number; // 근거 기록이 records 의 몇 번째인지 (예시 모드)
  tie?: { worse: number; order: number; first: string }; // 점수가 같을 때 순서 (예시 모드, score.ts 와 같은 기준)
  ai?: string; // AI 한 줄 (DB 오늘의목록 "AI한줄" JSON에서 문장만 · 25자 안팎 · 비면 숨김 · 채은 12/14)
};

export type FeedbackKind = "확인" | "수정" | "무시";
// 화면 이름: 확인 = [확인함] · 수정 = [순서 바꿈] · 무시 = [이번 주 제외] (DB 값은 그대로, B 요구사항 버전 2 B)
export type Feedback = { kind: FeedbackKind; date: string; why?: string; note?: string; rank?: number; at?: string; until?: string; alert?: string }; // alert: 피드백 표 "알림" 칸 (예: "돌봄군 전환") · 오늘의 목록에서 누른 것은 비워요 (채은 12/14)
/** 알림 줄의 [확인함]·[해당 없음] (사례 일정 알림 · 돌봄군 전환 후보). 열쇠 "알림|어르신id" */
export type AlertCheck = { kind: "확인" | "무시"; date: string };
/** 상담 준비: 만나서 여쭤볼 질문 (저장하지 않아요 · 채은 12/14) */
export type VisitQuestion = { q: string; why: string };
/** 돌봄군 전환 후보 (일반 → 중점만 · 매주 월요일 계산) */
export type GroupCandidate = { elderId: string; item: string; date: string; phrase: string };
export type CheckRequest = { elderId: string; topic: string; note: string; date: string };

export type Dashboard = {
  builtAt: string; // "12/11 08:00"
  elders: Elder[];
  emergencies: Emergency[];
  today: TodayItem[];
  feedback: Record<string, Feedback>;
  requests: Record<string, CheckRequest>;
  news: News[];
  noContact: NoContact[];
  log: AgentLog[]; // 오래된 것부터
  answers?: Record<string, { date: string; at?: string; text: string }>; // 확인 요청에 온 답 ("어르신id|주제") · at: 답한 시각
  alertChecks?: Record<string, AlertCheck>;
  usualChanges?: { elderId: string; before: string; after: string; date: string }[]; // 이번 주 평소 정보가 바뀐 분 (평소 고치는 화면은 이번엔 안 만듦 → 예시에선 비어 있어요)
};
