import {
  itemNames, reasonsFor,
  type Change, type Check, type FieldDef, type StateValue, type TagConfig, type TagResult, type TagValue, type ValueDef,
} from "./tags.ts";

export type Validated = { result: TagResult; issues: string[]; urgentHints: string[] };

type Raw = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const rows = (v: unknown): Raw[] =>
  Array.isArray(v) ? v.filter((x): x is Raw => typeof x === "object" && x !== null && !Array.isArray(x)) : [];
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

// 글자와 숫자만 남겨서 비교해요 (띄어쓰기·문장부호 차이는 봐줌)
export const squash = (s: string) => s.normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "");
export const appearsIn = (quote: string, memo: string) => {
  const q = squash(quote);
  return q.length > 0 && squash(memo).includes(q);
};

/** 근거에 필요한 낱말이 하나도 없으면 그 칸과 상관없는 말로 봐요. */
const offTopic = (words: string[] | undefined, row: Raw) => !!words && !words.some((w) => text(row.근거).includes(w));

/** 걱정되는 값일수록 큰 수. 같은 칸에 답이 두 개면 큰 쪽을 남겨요. */
const worry = (defs: ValueDef[], value: string) => {
  const i = defs.findIndex((d) => d.값 === value);
  return (defs[i]?.주의 ? 1000 : 0) + i;
};

/** AI 답을 검사해서 저장할 모양으로 바꿔요. 어떤 답이 와도 멈추지 않아요. */
export function validate(raw: unknown, memo: string, tags: TagConfig): Validated {
  const issues: string[] = [];
  const answer: Raw = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Raw) : {};
  const none = (): TagValue => ({ 값: tags.비어있을때 });
  const flag = <T extends { 근거?: string; 확인필요?: boolean }>(v: T): T => {
    if (!appearsIn(v.근거 ?? "", memo)) v.확인필요 = true;
    return v;
  };

  const pick = (defs: ValueDef[], row: Raw, where: string, before: TagValue): TagValue => {
    const value = text(row.값);
    if (value === tags.비어있을때) return before;
    if (!defs.some((d) => d.값 === value)) {
      issues.push(`${where}: 태그 파일에 없는 값 "${value}"을(를) 뺐어요.`);
      return before;
    }
    if (before.값 !== tags.비어있을때 && worry(defs, before.값) >= worry(defs, value)) return before;
    return flag<TagValue>({ 값: value, 근거: text(row.근거) });
  };

  const fields = (defs: FieldDef[], list: Raw[], nameKey: string, where: string) => {
    const out: Record<string, TagValue> = Object.fromEntries(defs.map((f) => [f.이름, none()]));
    for (const row of list) {
      const def = defs.find((f) => f.이름 === text(row[nameKey]));
      if (!def) issues.push(`${where}: 태그 파일에 없는 칸 "${text(row[nameKey])}"을(를) 뺐어요.`);
      else if (offTopic(def.필요낱말, row))
        issues.push(`${where} ${def.이름}: 관련 없는 말을 근거로 댄 "${text(row.값)}"을(를) 뺐어요.`);
      else out[def.이름] = pick(def.값, row, `${where} ${def.이름}`, out[def.이름]);
    }
    return out;
  };

  // 식사량
  const meal = fields(tags.식사량.칸, rows(answer.식사량), "칸", "식사량");

  // 상태
  const state: Record<string, StateValue> = {};
  for (const s of tags.상태.소분류) {
    state[s.이름] = none();
    if (s.추가칸) state[s.이름].추가칸 = fields(s.추가칸, [], "이름", s.이름);
  }
  for (const row of rows(answer.상태)) {
    const name = text(row.소분류);
    const def = tags.상태.소분류.find((s) => s.이름 === name);
    if (!def) {
      issues.push(`상태: 태그 파일에 없는 소분류 "${name}"을(를) 뺐어요.`);
      continue;
    }
    if (offTopic(def.필요낱말, row)) {
      issues.push(`${name}: 관련 없는 말을 근거로 댄 "${text(row.값)}"을(를) 뺐어요.`);
      continue;
    }
    const before = state[name];
    const next = pick(tags.상태.값, row, name, before);
    if (next !== before) {
      const codes = strings(row.문항).filter((c) => def.문항.includes(c));
      state[name] = { ...next, 문항: [...new Set(codes)], ...(before.추가칸 && { 추가칸: before.추가칸 }) };
    }
    const extras = rows(row.추가칸);
    if (def.추가칸 && extras.length) state[name].추가칸 = fields(def.추가칸, extras, "이름", name);
  }

  // 변화한 점
  const items = itemNames(tags);
  const { 이유_모를때: unknown, 이유_그밖: other } = tags.변화한_점;
  const changes: Change[] = [];
  for (const row of rows(answer.변화한_점)) {
    const item = text(row.항목);
    const direction = text(row.방향);
    if (!items.includes(item) || !tags.변화한_점.방향.some((d) => d.값 === direction)) {
      issues.push(`변화한 점: 태그 파일에 없는 "${item} ${direction}"을(를) 뺐어요.`);
      continue;
    }
    const quote = appearsIn(text(row.이유_원문), memo) ? text(row.이유_원문) : "";
    const known = reasonsFor(tags, item).filter((r) => r !== unknown && strings(row.이유).includes(r));
    // 메모에 이유 문장이 없으면 AI가 짐작한 것이라 쓰지 않아요
    const reasons = !quote ? [unknown] : known.length ? known : [other];
    changes.push(flag({ 항목: item, 방향: direction, 내용: text(row.내용), 근거: text(row.근거), 이유: reasons, 이유_원문: quote }));
  }

  // 체크해야 할 점
  const cfg = tags.체크해야_할_점;
  const checks: Check[] = [];
  for (const row of rows(answer.체크해야_할_점)) {
    const item = text(row.항목);
    if (!items.includes(item)) {
      issues.push(`체크해야 할 점: 태그 파일에 없는 항목 "${item}"을(를) 뺐어요.`);
      continue;
    }
    const urgent: string[] = [];
    for (const u of strings(row.긴급)) {
      if (cfg.긴급.some((d) => d.값 === u && d.AI가_붙임)) urgent.push(u);
      else issues.push(`긴급: AI가 붙이지 않는 종류 "${u}"을(를) 뺐어요.`);
    }
    const who = text(row.누가);
    checks.push(flag({
      항목: item,
      할_일: text(row.할_일),
      누가: urgent.length ? cfg.긴급이면_누가 : cfg.누가.some((w) => w.값 === who) ? who : cfg.누가[0].값,
      긴급: [...new Set(urgent)],
      근거: text(row.근거),
    }));
  }

  // AI가 놓쳤을 수 있는 긴급: 메모에 위험한 낱말이 있는지 한 번 더 봐요
  const already = new Set(checks.flatMap((c) => c.긴급));
  const urgentHints = cfg.긴급
    .filter((u) => !already.has(u.값) && u.낱말.some((w) => memo.includes(w)))
    .map((u) => u.값);

  return {
    result: { 식사량: meal, 상태: state, 변화한_점: changes, 체크해야_할_점: checks, 업무내용: text(answer.업무내용) },
    issues,
    urgentHints,
  };
}
