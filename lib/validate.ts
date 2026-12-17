import { stripOpening } from "./worklog.ts";
import {
  checkItems, itemNames, reasonsFor,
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

/** 글에 위험한 낱말이 있는 긴급 종류. 이미 붙인 것(already)은 빼요. */
export const findUrgentWords = (memo: string, tags: TagConfig, already: string[]) =>
  tags.체크해야_할_점.긴급.filter((u) => !already.includes(u.값) && u.낱말.some((w) => memo.includes(w))).map((u) => u.값);

/** AI 답을 검사해서 저장할 모양으로 바꿔요. 어떤 답이 와도 멈추지 않아요. */
/** "절반쯤이면 소량" (태그 구조 2-1절). AI가 "반 공기만 드셨고"를 보통으로 볼 때가 있어서 근거 글로 다시 봐요.
 *  원래 적게 드시는 분이 평소만큼 드신 것과 "반 공기 더 드심"은 건드리지 않아요 */
const HALF = /절반(?!\s?이상)|(?<!(\d\s?시|[한두세네섯덟홉열]\s시|공기|그릇)\s?)반\s?(공기|그릇|접시|컵|만|쯤|정도)/; // "10시 반쯤", "한 공기 반"은 빼요
const NOT_HALF = /(평소|원래)(?!\s?(의|보다))|(?<!오)늘 |항상|여느|더\s?(드셨|드심|달라)/; // "오늘"의 "늘"은 빼요
export const isHalf = (quote: string) => HALF.test(quote) && !NOT_HALF.test(quote);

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

  const ate = tags.식사량.드셨으면;
  const seen = meal[ate.보는_칸];
  if (seen?.값 === ate.값 && !seen.확인필요 && meal[ate.채울_칸].값 === tags.비어있을때 && !ate.덜_드신_낱말.some((w) => (seen.근거 ?? "").includes(w)))
    meal[ate.채울_칸] = { 값: ate.채울_값, 근거: seen.근거 };
  const amount = meal[ate.채울_칸];
  if (amount.값 === ate.채울_값 && !amount.확인필요 && isHalf(amount.근거 ?? "")) meal[ate.채울_칸] = { ...amount, 값: "소량" };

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
  /** 상태 값을 적어도 이만큼 걱정되는 값으로 올려요. */
  const raise = (name: string, value: string | undefined, 근거: string | undefined) => {
    const s = state[name];
    if (!value || !s) return;
    const now = s.값 === tags.비어있을때 ? -1 : worry(tags.상태.값, s.값);
    if (now < worry(tags.상태.값, value)) state[name] = { ...s, ...flag<TagValue>({ 값: value, 근거 }), 문항: s.문항 ?? [] };
  };
  for (const s of tags.상태.소분류)
    for (const f of s.추가칸 ?? []) {
      const v = state[s.이름].추가칸![f.이름];
      raise(s.이름, f.값.find((d) => d.값 === v.값)?.상태값, v.근거);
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
    // 이유는 짐작하지 않아요. 이유 원문이 메모에 있고, 그 안에 보기와 맞는 낱말이 있을 때만 믿어요
    const why = appearsIn(text(row.이유_원문), memo) ? text(row.이유_원문) : "";
    const fits = (r: string) => tags.변화한_점.이유_낱말[r]?.some((w) => why.includes(w));
    const choices = reasonsFor(tags, item).filter((r) => r !== unknown && r !== other);
    const chosen = choices.filter((r) => strings(row.이유).includes(r) && (fits(r) ?? why));
    const known = chosen.length ? chosen : strings(row.이유).includes(other) ? choices.filter(fits) : [];
    // 맞는 낱말이 없는데 "무슨 일이 있었는지" 적은 문장(근거)의 일부라면 이유가 아니에요
    const reasons = known.length ? known : why && !appearsIn(why, text(row.근거)) ? [other] : [unknown];
    const quote = reasons[0] === unknown ? "" : why;
    const compare = text(row.지난_방문과_비교);
    const next: Change = flag({
      항목: item, 방향: direction, 지난_방문과_비교: tags.변화한_점.비교.some((d) => d.값 === compare) ? compare : "",
      내용: text(row.내용), 근거: text(row.근거), 이유: reasons, 이유_원문: quote,
    });
    // 같은 항목은 한 줄로 모으고, 더 걱정되는 방향을 남겨요
    const i = changes.findIndex((c) => c.항목 === item);
    if (i < 0) changes.push(next);
    else {
      const rank = (c: Change) => tags.변화한_점.방향.findIndex((d) => d.값 === c.방향);
      const [a, b] = rank(next) < rank(changes[i]) ? [next, changes[i]] : [changes[i], next];
      const both = [...new Set([...a.이유, ...b.이유])].filter((r) => r !== unknown);
      changes[i] = { ...a, 내용: [a.내용, b.내용].filter(Boolean).join(" / "), 이유: both.length ? both : [unknown], 이유_원문: a.이유_원문 || b.이유_원문 };
    }
  }

  // 체크해야 할 점
  const cfg = tags.체크해야_할_점;
  const checks: Check[] = [];
  const shout = tags.큰소리;
  let loud = appearsIn(text(answer.집안_큰소리), memo) ? text(answer.집안_큰소리) : "";
  const doubtful: string[] = []; // AI가 붙였지만 사람에게 물어볼 긴급
  for (const row of rows(answer.체크해야_할_점)) {
    const item = text(row.항목);
    if (!checkItems(tags).includes(item)) {
      issues.push(`체크해야 할 점: 태그 파일에 없는 항목 "${item}"을(를) 뺐어요.`);
      continue;
    }
    const urgent: string[] = [];
    for (const u of strings(row.긴급)) {
      const def = cfg.긴급.find((d) => d.값 === u);
      // 큰소리만으로는 긴급이 아니에요. 지난 기록에도 있었는지는 compare.ts 에서 봐요
      const onlyLoud = u === shout.긴급 && (loud || shout.낱말.some((w) => text(row.근거).includes(w))) && !shout.다른_학대_낱말.some((w) => memo.includes(w));
      if (onlyLoud) loud ||= appearsIn(text(row.근거), memo) ? text(row.근거) : "";
      else if (def?.아닌_낱말?.some((w) => memo.includes(w)) && !def.확실_낱말?.some((w) => memo.includes(w))) doubtful.push(u);
      else if (cfg.긴급.some((d) => d.값 === u && d.AI가_붙임)) urgent.push(u);
      else issues.push(`긴급: AI가 붙이지 않는 종류 "${u}"을(를) 뺐어요.`);
    }
    const who = text(row.누가);
    const known = (defs: ValueDef[], v: unknown) => defs.find((d) => d.값 === text(v))?.값 ?? "";
    const signal = known(cfg.신호, row.신호), news = known(cfg.소식, row.소식);
    for (const u of cfg.긴급) if (urgent.includes(u.값)) raise(u.항목, u.상태값, text(row.근거));
    checks.push(flag({
      항목: news ? cfg.그밖_항목 : item,
      할_일: text(row.할_일),
      누가: urgent.length || signal || news ? cfg.긴급이면_누가 : cfg.누가.some((w) => w.값 === who) ? who : cfg.누가[0].값,
      긴급: [...new Set(urgent)],
      직접_표시: [],
      신호: signal,
      비교한_기록: signal ? text(row.비교한_기록) : "",
      소식: news,
      근거: text(row.근거),
    }));
  }

  // 만나지 못했으면 다시 연락할 일을 남겨요
  const { 연락_안됨: missed, 만난_낱말: metWords, 값: people } = tags.통화_상대;
  const said = people.find((d) => d.값 === text(answer.통화_상대))?.값 ?? people[0].값;
  const whom = said === missed && metWords.some((w) => memo.includes(w)) ? people[0].값 : said;
  const own = { 긴급: [], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "" };
  if (whom === missed && !checks.some((c) => c.할_일.includes("다시 연락")))
    checks.push({ ...own, 항목: cfg.그밖_항목, 할_일: tags.통화_상대.연락_안되면_할일, 누가: cfg.누가[0].값, 근거: "" });

  if (loud) raise(shout.항목, tags.상태.보고할_값, loud);

  // 상태가 "나쁨"이면 전담복지사 보고가 꼭 있어야 해요
  for (const [name, v] of Object.entries(state))
    if (v.값 === tags.상태.보고할_값 && !checks.some((c) => c.항목 === name && c.누가 === cfg.긴급이면_누가))
      checks.push({ ...own, 항목: name, 할_일: `${name} 상태를 전담복지사에게 알리기`, 누가: cfg.긴급이면_누가, 근거: v.근거 ?? "", ...(v.확인필요 && { 확인필요: true }) });

  // AI가 놓쳤을 수 있는 긴급: 메모에 위험한 낱말이 있는지 한 번 더 봐요
  const urgentHints = [...new Set([...doubtful, ...findUrgentWords(memo, tags, checks.flatMap((c) => c.긴급)).filter((u) => !loud || !shout.묻지_않을_긴급.includes(u))])];

  return {
    result: { 통화_상대: whom, 식사량: meal, 상태: state, 변화한_점: changes, 체크해야_할_점: checks, 업무내용: stripOpening(text(answer.업무내용)), ...(loud && { 큰소리: loud }) },
    issues,
    urgentHints,
  };
}
