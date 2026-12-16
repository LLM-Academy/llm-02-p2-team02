// 업무일지(서식 제10호) 칸을 AI가 메모로 채워요. 태그를 나눌 때 같이 물어봐요. 칸과 쓰는 법은 여기 적지 않고 config/fields.json 에만 적어요.
import { appearsIn, squash } from "./validate.ts";

/** AI: 쓰는 법. 없으면 AI가 손대지 않는 칸이에요. 필요낱말: 메모에 이 낱말이 없으면 그 보기를 고르지 않아요. */
export type FieldDef = {
  이름: string; 종류: "글" | "긴글" | "시각" | "고르기" | "여러개";
  보기?: string[]; 필요낱말?: Record<string, string[]>; 자동?: "소요시간"; AI?: string;
};
export type FieldGroup = { 이름: string; 서식: string; 칸: FieldDef[] };
/** 받기만_하는_칸: 우리 화면에서는 채우지 않지만, 다른 화면(권혜림님 긴급 칸)이 보내면 그대로 저장해요 */
export type FieldConfig = { 출처: string; 공통_규칙: string[]; 받기만_하는_칸: string[]; 묶음: FieldGroup[] };

export type FieldValue = { 값: string | string[]; 출처: "" | "AI" | "계산" | "직접 씀"; 근거?: string; 확인필요?: boolean };
export type Fields = Record<string, FieldValue>;

export const pickFields = (config: FieldConfig) => config.묶음.flatMap((g) => g.칸);

const MIN_QUOTE = 4; // 이보다 짧은 근거는 우연히 맞을 수 있어서 근거로 치지 않아요
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const HOURS = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열한", "열두"];
const SPOKEN_TIME = /(오전|오후)?\s*(\d{1,2}|열한|열두|열|한|두|세|네|다섯|여섯|일곱|여덟|아홉)\s*(?::(\d{2})|시(?!간)\s*(?:(\d{1,2}|[일이삼사오육칠팔구십]+)\s*분|(반))?)/g;

/** "삼십오" → 35 */
function sino(word: string) {
  const [tens, ones] = word.includes("십") ? word.split("십") : ["", word];
  const digit = (s: string) => Math.max(0, "영일이삼사오육칠팔구".indexOf(s || "영"));
  return (word.includes("십") ? (tens ? digit(tens) : 1) * 10 : 0) + digit(ones);
}

/** 근거 문장에 나온 시각들. 오전·오후를 말하지 않았으면 둘 다 넣어요. */
function spokenTimes(quote: string) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [...quote.matchAll(SPOKEN_TIME)].flatMap(([, half, hour, clock, minute, isHalf]) => {
    const h = /\d/.test(hour) ? Number(hour) : HOURS.indexOf(hour);
    const m = isHalf ? 30 : clock ? Number(clock) : !minute ? 0 : /\d/.test(minute) ? Number(minute) : sino(minute);
    const hours = h > 12 || (clock && hour.length === 2 && hour.startsWith("0")) ? [h] : half === "오전" ? [h % 12] : half === "오후" ? [(h % 12) + 12] : [h % 12, (h % 12) + 12];
    return hours.map((x) => `${pad(x)}:${pad(m)}`);
  });
}

/** 이어진 두 글자라도 메모에 나오는지 봐요. 하나도 없으면 메모와 상관없는 글일 수 있어요. */
const sharesWord = (value: string, memo: string) =>
  value.split(/[^\p{L}\p{N}]+/u).some((w) => [...w].some((c, i) => i > 0 && memo.includes(w[i - 1] + c)));

/** 칸 하나에 쓸 수 있는 가장 긴 글 */
export const MAX_TEXT = 5000;

export const asText = (v: FieldValue | undefined) => (Array.isArray(v?.값) ? v.값.join(", ") : (v?.값 ?? ""));

export function duration(start: string, end: string) {
  if (!TIME.test(start) || !TIME.test(end)) return "";
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return min(end) > min(start) ? `${min(end) - min(start)}분` : "";
}

/** 시작·종료시간을 보고 소요시간 칸을 다시 계산해요. */
export function withDuration(defs: FieldDef[], fields: Fields): Fields {
  const def = defs.find((d) => d.자동 === "소요시간");
  if (!def) return fields;
  const 값 = duration(asText(fields.시작시간), asText(fields.종료시간));
  return { ...fields, [def.이름]: { 값, 출처: 값 ? "계산" : "" } };
}

/** 저장하기 전에 아는 칸과 알맞은 모양만 남겨요. */
export function cleanFields(raw: unknown, config: FieldConfig): Fields {
  const ok = (v: unknown) => typeof v === "string" && v.length <= MAX_TEXT;
  const all = (raw ?? {}) as Fields;
  return Object.fromEntries([...pickFields(config).map((d) => d.이름), ...config.받기만_하는_칸].map((name) => [name, all[name]] as const)
    .filter(([, v]) => ok(v?.값) || (Array.isArray(v?.값) && v.값.length <= 50 && v.값.every(ok))));
}

const aiFields = (defs: FieldDef[]) => defs.filter((d) => d.AI);

/** 업무일지 칸에 대한 AI 답의 모양 */
export function buildFieldSchema(defs: FieldDef[]) {
  const str = { type: "string" };
  const options = [...new Set(aiFields(defs).flatMap((c) => c.보기 ?? []))];
  const row = {
    이름: { type: "string", enum: aiFields(defs).map((c) => c.이름) },
    글: { type: "array", items: str },
    고른것: { type: "array", items: options.length ? { type: "string", enum: options } : str },
    근거: str,
  };
  return { type: "array", items: { type: "object", properties: row, required: Object.keys(row) } };
}

const HOW = { 글: "짧은 글", 긴글: "글", 시각: "HH:MM", 고르기: "보기 중 하나", 여러개: "보기 중 여러 개" };

/** 업무일지 칸을 채우는 지시문. 태그 지시문 뒤에 붙여요. */
export function buildFieldPrompt(config: FieldConfig, defs: FieldDef[]) {
  const fields = aiFields(defs).map((c) => `- ${c.이름} (${HOW[c.종류]}): ${c.AI}${c.보기 ? ` | 보기: ${c.보기.join(", ")}` : ""}`);
  return `# 업무일지_칸
${config.공통_규칙.map((r) => `- ${r}`).join("\n")}
- 채울 칸마다 이름, 글, 고른것, 근거를 쓴다. 보기에서 고르는 칸은 '고른것'에 쓰고 '글'은 빈 목록으로, 나머지 칸은 '글'에 쓰고 '고른것'은 빈 목록으로 둔다.
채울 칸:
${fields.join("\n")}`;
}

/** AI 답을 검사해서 칸에 넣어요. 어떤 답이 와도 멈추지 않아요. */
export function fillFields(defs: FieldDef[], raw: unknown, { memo }: { memo: string }) {
  const issues: string[] = [];
  const fields: Fields = Object.fromEntries(defs.map((d): [string, FieldValue] => [d.이름, { 값: d.종류 === "여러개" ? [] : "", 출처: "" }]));
  const list = (raw as { 업무일지_칸?: unknown } | null)?.업무일지_칸;
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  for (const row of Array.isArray(list) ? list : []) {
    if (typeof row !== "object" || row === null) continue;
    const name = text(row.이름);
    const def = defs.find((c) => c.이름 === name && c.AI);
    if (!def) {
      issues.push(`AI가 맡지 않은 칸 "${name}"을(를) 뺐어요.`);
      continue;
    }
    const quote = text(row.근거);
    // 떨어진 문장을 이어 붙이는 일이 있어서 문장마다 메모에 있는지 봐요
    const parts = quote.split(/[.!?\n]+/).filter((p) => squash(p));
    const grounded = squash(quote).length >= MIN_QUOTE && parts.every((p) => appearsIn(p, memo));

    if (def.종류 === "여러개" || def.종류 === "고르기") {
      const picked = (Array.isArray(row.고른것) ? row.고른것 : []).map(text).filter(Boolean).filter((o: string) => {
        const words = def.필요낱말?.[o];
        const why = !def.보기?.includes(o) ? "없는 보기라서" : !grounded ? "메모에 근거가 없어서"
          : words && !words.some((w) => memo.includes(w)) ? "메모에 그런 말이 없어서" : "";
        if (why) issues.push(`${name}: ${why} "${o}" 체크를 뺐어요.`);
        return !why;
      });
      if (!picked.length) continue;
      const 값 = def.종류 === "고르기" ? picked[0] : [...new Set(picked)];
      fields[name] = { 값, 출처: "AI", 근거: quote };
      continue;
    }

    const value = (Array.isArray(row.글) ? row.글 : [row.글]).map(text).filter(Boolean).join("\n");
    if (!value) continue;
    if (def.종류 === "시각") {
      if (!grounded || !TIME.test(value) || !spokenTimes(quote).includes(value)) issues.push(`${name}: 메모에서 시각을 확인하지 못해 비워 뒀어요.`);
      else {
        // 오전·오후를 말하지 않았는데 새벽이나 밤이면 사람이 봐야 해요
        const unclear = spokenTimes(quote).length > 1 && (value < "07:00" || value >= "19:00");
        fields[name] = { 값: value, 출처: "AI", 근거: quote, ...(unclear && !/오전|오후/.test(quote) && { 확인필요: true }) };
      }
      continue;
    }
    const doubtful = !grounded || !sharesWord(value, memo);
    fields[name] = { 값: value.slice(0, MAX_TEXT), 출처: "AI", 근거: quote, ...(doubtful && { 확인필요: true }) };
  }
  return { fields: withDuration(defs, fields), issues };
}
