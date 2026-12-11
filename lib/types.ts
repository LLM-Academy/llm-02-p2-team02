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

/** 가상 어르신 (실제 개인정보 아님) */
export type Elder = {
  id: string;
  name?: string; // 가명 (모두 가상 인물 · 해나 더미데이터 / 재훈 음성 에이전트)
  sex?: string; // 성별 (더미데이터)
  age?: number; // 나이 (더미데이터)
  usual?: string; // 평소 모습 한 줄 (더미데이터 "평소")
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
export type NoContact = { elderId: string; tries: string[]; done?: string };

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
  at: string; // "12/11 10:42"
  text: string;
  status: EmergencyStatus | null;
  decidedAt: string;
  form13: Form13 | null;
  checked: boolean;
  isNew: boolean;
  assumed: boolean; // 예전 값 (12/11 은혜: 긴급은 AI가 붙여요 → 화면의 "가정" 배지는 뗌)
  compared?: string; // 큰소리 반복으로 붙은 학대 의심: 비교한 지난 기록 날짜
  reportedBy?: string; // 학대 의심 [신고함]: 누른 사람 (예: S-01)
  reportedAt?: string; // 학대 의심 [신고함]: 누른 시각
  registrar?: string; // [긴급 직접 등록]: 등록한 전담복지사 (예: S-01). 비어 있으면 생활지원사 메모에서 온 카드
  scene?: EmergencyScene; // 직접 등록 때 전담복지사가 적은 발생·발견 정보 (제13호에 들어가요)
};

/** 발생·발견 정보: 생활지원사 화면에서 받지 않고 전담복지사가 채워요 (B 요구사항 A, 12/11) */
export type EmergencyScene = { at: string; found: string; place: "" | "집 안" | "집 밖"; finder: string };

/** [긴급 직접 등록] 입력 */
export type RegisterInput = { elderId: string; type: string; note: string } & EmergencyScene;

/** 오늘의 목록 한 줄 (매일 아침 한 번 만들고 하루 고정) */
export type TodayItem = {
  elderId: string;
  rank: number;
  score: number | null; // 점수 계산 방식 미정 (2단계)
  reason: string;
  evidence: string;
  yesterdayRank: number | null;
};

export type FeedbackKind = "확인" | "수정" | "무시";
export type Feedback = { kind: FeedbackKind; date: string; why?: string; note?: string };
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
};
