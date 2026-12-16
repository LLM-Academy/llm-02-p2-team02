// config/tags.json 의 모양. 태그 내용은 여기 적지 않고 tags.json 에만 적어요.

/** 상태값: 이 값이 붙으면 상태 소분류의 값도 적어도 이만큼 걱정되는 값으로 올려요 (예: 넘어짐 → 나쁨) */
export type ValueDef = { 값: string; 뜻: string; 주의?: boolean; 상태값?: string };
/** 필요낱말: 근거에 이 중 하나도 없으면 그 칸과 상관없는 말로 보고 "언급 없음"으로 둬요 */
export type FieldDef = { 이름: string; 뜻: string; 필요낱말?: string[]; 값: ValueDef[] };
export type SubTagDef = { 이름: string; 예: string; 필요낱말?: string[]; 문항: string[]; 추가칸?: FieldDef[] };
/** 항목: 사람이 긴급이 맞다고 했을 때 "체크해야 할 점"의 어느 항목에 남길지 */
/** 메모에 아닌_낱말이 있고 확실_낱말이 없으면, AI가 붙인 긴급을 바로 믿지 않고 사람에게 물어봐요 */
export type UrgentDef = ValueDef & { 항목: string; AI가_붙임: boolean; 낱말: string[]; 아닌_낱말?: string[]; 확실_낱말?: string[] };

export type TagConfig = {
  버전: string;
  공통_규칙: string[];
  비어있을때: string;
  /** 메모에 만난_낱말이 있으면 AI가 "연락 안 됨"이라고 해도 어르신을 만난 것으로 봐요 */
  통화_상대: { 값: ValueDef[]; 연락_안됨: string; 만난_낱말: string[]; 연락_안되면_할일: string };
  식사량: {
    칸: FieldDef[]; 규칙: string[];
    /** 드셨다는 말만 있고 양이 안 나오면 양을 "보통"으로 채워요. 덜 드셨다는 낱말이 있으면 채우지 않아요 */
    드셨으면: { 보는_칸: string; 값: string; 채울_칸: string; 채울_값: string; 덜_드신_낱말: string[] };
  };
  상태: { 값: ValueDef[]; 규칙: string[]; 보고할_값: string; 소분류: SubTagDef[] };
  문항_뜻: Record<string, string>;
  변화한_점: {
    방향: ValueDef[]; // 걱정되는 것부터
    비교: ValueDef[];
    이유_보기: Record<string, string[]>;
    이유_낱말: Record<string, string[]>; // 이 낱말이 이유 원문에 있어야 그 보기를 믿어요
    더_물을_이유: string[];
    이유_모를때: string;
    이유_그밖: string;
    규칙: string[];
  };
  체크해야_할_점: {
    누가: ValueDef[];
    긴급이면_누가: string;
    그밖_항목: string;
    긴급: UrgentDef[];
    신호: ValueDef[];
    소식: ValueDef[];
    규칙: string[];
  };
  /** 집안 큰소리: 처음이면 긴급 없이 "나쁨", 지난 기록에도 있으면 긴급. 지난 기록은 낱말로 찾아요 */
  큰소리: { 뜻: string; 항목: string; 긴급: string; 묻지_않을_긴급: string[]; 낱말: string[]; 집안_낱말: string[]; 다른_학대_낱말: string[] };
  업무내용: { 칸: string; 규칙: string[]; 예: string[] };
  음성인식_낱말: string[];
};

/** 변화한 점·체크해야 할 점의 "항목"에 들어갈 수 있는 값: 식사량 + 상태 소분류 전부 */
export const itemNames = (tags: TagConfig) => ["식사량", ...tags.상태.소분류.map((s) => s.이름)];

/** "체크해야 할 점"에는 어느 항목에도 안 맞는 "기타"도 있어요 */
export const checkItems = (tags: TagConfig) => [...itemNames(tags), tags.체크해야_할_점.그밖_항목];

/** 그 항목에서 고를 수 있는 이유: 정해진 보기 + 모름 + 기타 */
export const reasonsFor = (tags: TagConfig, item: string) => [
  ...(tags.변화한_점.이유_보기[item] ?? []),
  tags.변화한_점.이유_모를때,
  tags.변화한_점.이유_그밖,
];

// 저장되는 기록의 모양 (태그 구조 7절)
export type TagValue = { 값: string; 근거?: string; 문항?: string[]; 확인필요?: boolean };
export type StateValue = TagValue & { 추가칸?: Record<string, TagValue> };
export type Change = {
  항목: string; 방향: string; 지난_방문과_비교: string; 내용: string; 근거: string; 이유: string[]; 이유_원문: string; 확인필요?: boolean;
  /** 화면에서 보여 줄 지난 기록 (언제, 무슨 내용). "처음"이면 없어요 */
  지난?: string;
  /** 화면에서만: 이유를 지난 기록에서 이어 썼어요. "이번에도 같나요?"로 확인해요 */
  이유_이어씀?: boolean;
  /** 화면에서만: "이번에도 같나요?"에 고른 답 */
  이유_확인?: "같아요" | "달라요";
};
export type Check = {
  항목: string; 할_일: string; 누가: string; 긴급: string[];
  /** 생활지원사가 직접 표시한 긴급. 버튼을 만들기 전까지 늘 비어 있어요 */
  직접_표시: string[];
  신호: string; 비교한_기록: string; 소식: string; 근거: string; 확인필요?: boolean;
};
export type TagResult = {
  통화_상대: string;
  식사량: Record<string, TagValue>;
  상태: Record<string, StateValue>;
  변화한_점: Change[];
  체크해야_할_점: Check[];
  업무내용: string;
  /** 오늘 메모에 나온 집안 큰소리. 비교할 때만 쓰고 저장하지 않아요 */
  큰소리?: string;
};

/** 화면에서 온 태그에 여섯 부분이 모두 있는지 봐요. */
export const isComplete = (value: unknown): value is TagResult => {
  const r = value as Partial<TagResult> | null | undefined;
  return Boolean(typeof r?.통화_상대 === "string" && r.식사량 && r.상태 && Array.isArray(r.변화한_점) && Array.isArray(r.체크해야_할_점) && typeof r.업무내용 === "string");
};
