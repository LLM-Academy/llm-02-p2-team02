// config/tags.json 의 모양. 태그 내용은 여기 적지 않고 tags.json 에만 적어요.

export type ValueDef = { 값: string; 뜻: string; 주의?: boolean };
/** 필요낱말: 근거에 이 중 하나도 없으면 그 칸과 상관없는 말로 보고 "언급 없음"으로 둬요 */
export type FieldDef = { 이름: string; 뜻: string; 필요낱말?: string[]; 값: ValueDef[] };
export type SubTagDef = { 이름: string; 예: string; 필요낱말?: string[]; 문항: string[]; 추가칸?: FieldDef[] };
/** 항목: 사람이 긴급이 맞다고 했을 때 "체크해야 할 점"의 어느 항목에 남길지 */
export type UrgentDef = ValueDef & { 항목: string; AI가_붙임: boolean; 낱말: string[] };

export type TagConfig = {
  버전: string;
  공통_규칙: string[];
  비어있을때: string;
  식사량: { 칸: FieldDef[]; 규칙: string[] };
  상태: { 값: ValueDef[]; 소분류: SubTagDef[] };
  문항_뜻: Record<string, string>;
  변화한_점: {
    방향: ValueDef[];
    이유_보기: Record<string, string[]>;
    이유_모를때: string;
    이유_그밖: string;
    규칙: string[];
  };
  체크해야_할_점: {
    누가: ValueDef[];
    긴급이면_누가: string;
    긴급: UrgentDef[];
    규칙: string[];
  };
  업무내용: { 칸: string; 규칙: string[]; 예: string[] };
  음성인식_낱말: string[];
};

/** 변화한 점·체크해야 할 점의 "항목"에 들어갈 수 있는 값: 식사량 + 상태 소분류 전부 */
export const itemNames = (tags: TagConfig) => ["식사량", ...tags.상태.소분류.map((s) => s.이름)];

/** 그 항목에서 고를 수 있는 이유: 정해진 보기 + 모름 + 기타 */
export const reasonsFor = (tags: TagConfig, item: string) => [
  ...(tags.변화한_점.이유_보기[item] ?? []),
  tags.변화한_점.이유_모를때,
  tags.변화한_점.이유_그밖,
];

// 저장되는 기록의 모양 (태그 구조 임시본 7절)
export type TagValue = { 값: string; 근거?: string; 문항?: string[]; 확인필요?: boolean };
export type StateValue = TagValue & { 추가칸?: Record<string, TagValue> };
export type Change = {
  항목: string; 방향: string; 내용: string; 근거: string; 이유: string[]; 이유_원문: string; 확인필요?: boolean;
};
export type Check = {
  항목: string; 할_일: string; 누가: string; 긴급: string[]; 근거: string; 확인필요?: boolean;
};
export type TagResult = {
  식사량: Record<string, TagValue>;
  상태: Record<string, StateValue>;
  변화한_점: Change[];
  체크해야_할_점: Check[];
  업무내용: string;
};

/** 화면에서 온 태그에 다섯 부분이 모두 있는지 봐요. */
export const isComplete = (value: unknown): value is TagResult => {
  const r = value as Partial<TagResult> | null | undefined;
  return Boolean(r?.식사량 && r.상태 && Array.isArray(r.변화한_점) && Array.isArray(r.체크해야_할_점) && typeof r.업무내용 === "string");
};
