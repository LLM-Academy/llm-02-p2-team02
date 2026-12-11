// 화면과 API가 주고받는 데이터 모양 (제안 · docs/API_계약_초안.md 와 같은 이름)
// 에이전트 팀과 합의하면 이 파일과 문서를 같이 고쳐요.

export type Meal = "소량" | "보통" | "많음"; // 팀 예시 값 (project.md 5-1)
export type CareGroup = "일반" | "중점";

/** 방문 기록 한 건 */
export type VisitRecord = {
  date: string; // "12/2" (데모) — 실제는 ISO 날짜로 바꿀 예정
  meal: Meal | null;
  text: string; // 생활지원사 메모 원문 (없으면 "")
};

/** 가상 어르신 (실제 개인정보 아님) */
export type Elder = {
  id: string;
  name?: string; // 가명 (재훈 음성 에이전트 연결 때만 와요)
  samples?: { label: string; text: string }[]; // 견본 메모 (재훈 data/E-001.json)
  worker: string; // 담당 생활지원사 (가상)
  group: CareGroup;
  dong: string; // 행정동
  records: VisitRecord[];
  lastNote: string; // 방문 전 알림 예시
  cause: string | null; // 생활지원사가 "이유 묻기"에서 답한 원인
  yesterdayRank: number | null;
};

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

export type EmergencyStatus = "종결" | "서비스 중지" | "계속+관찰 강화" | "오분류";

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
  assumed: boolean; // 긴급 분류는 A 확인 필요 (가정)
};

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
};
