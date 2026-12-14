// 재훈 음성 에이전트(lib/tags.ts 의 TagResult) ↔ 생활지원사 화면(lib/memoTypes.ts, 신은혜 JSON 모양)을 잇는 곳
// - 두 모양은 거의 같고 칸 이름만 조금 달라요: 변화한_점 ↔ 변화한점, 체크해야_할_점 ↔ 체크해야할점, 업무내용 위치, 낙상(추가칸)
// - 이유 묻기 항목 고르기(reasonToAsk)와 긴급 낱말 찾기(findUrgentWords)는 재훈 코드를 그대로 써요.
import tagsJson from "@/config/tags.json";
import { reasonToAsk } from "./compare.ts";
import type { Check, TagConfig, TagResult } from "./tags.ts";
import { findUrgentWords } from "./validate.ts";
import { 상태_소분류 } from "./memoTypes";
import type { 기록, 되묻기, 방식, 상태칸, 상태항목, 체크, 변화 } from "./memoTypes";

export const tags = tagsJson as TagConfig;
const 없음 = tags.비어있을때; // "언급 없음"
const 모름 = tags.변화한_점.이유_모를때; // "모름"

/** 한마디 더 묻는 말. 아프대요는 태그 구조.md 5절, 돈이 부족해 보여요는 혜림 화면 문구 (신은혜 확인 전) */
const 한마디_질문: Record<string, string> = {
  "아프대요": "어디가 어떻게 아프신지 한마디만 더 말씀해 주세요.",
  "돈이 부족해 보여요": "어떤 점이 어려워 보이셨는지 한마디만 더 말씀해 주세요.",
};

/** 재훈 결과 → 화면 모양 */
export function toScreen(r: TagResult, head: { 사례번호: string; 일자: string; 방식: 방식; 기록자: string; 메모: string }): 기록 {
  const 상태 = {} as Record<상태항목, 상태칸>;
  for (const k of 상태_소분류) {
    const v = r.상태[k] ?? { 값: 없음 };
    const 낙상 = v.추가칸?.낙상;
    상태[k] = {
      값: v.값 as 상태칸["값"], 근거: v.근거, 문항: v.문항, 확인필요: v.확인필요,
      ...(낙상 && { 낙상: { 값: 낙상.값 as NonNullable<상태칸["낙상"]>["값"], 근거: 낙상.근거 } }),
    };
  }
  return {
    ...head,
    통화_상대: r.통화_상대 as 기록["통화_상대"],
    식사량: {
      양: { 값: (r.식사량.양?.값 ?? 없음) as 기록["식사량"]["양"]["값"], 근거: r.식사량.양?.근거, 확인필요: r.식사량.양?.확인필요 },
      끼니: { 값: (r.식사량.끼니?.값 ?? 없음) as 기록["식사량"]["끼니"]["값"], 근거: r.식사량.끼니?.근거, 확인필요: r.식사량.끼니?.확인필요 },
    },
    상태,
    변화한점: r.변화한_점.map((c): 변화 => ({
      항목: c.항목, 방향: c.방향 as 변화["방향"], 지난_방문과_비교: (c.지난_방문과_비교 || "처음") as 변화["지난_방문과_비교"],
      내용: c.내용, 근거: c.근거, 이유: c.이유, ...(c.이유_원문 && { 이유_원문: c.이유_원문 }), ...(c.지난 && { 지난: c.지난 }), 확인필요: c.확인필요,
    })),
    체크해야할점: r.체크해야_할_점.map((c): 체크 => ({
      항목: c.항목, 할_일: c.할_일, 누가: c.누가 as 체크["누가"], 긴급: c.긴급 as 체크["긴급"], 신호: c.신호 as 체크["신호"],
      소식: c.소식 as 체크["소식"], 근거: c.근거, ...(c.비교한_기록 && { 비교한_기록: c.비교한_기록 }), 확인필요: c.확인필요,
    })),
  };
}

/** 화면에서 확인·수정한 기록 → 재훈 저장 API 모양 */
export function toTagResult(r: 기록, 업무내용: string): TagResult {
  const 상태: TagResult["상태"] = {};
  for (const [k, v] of Object.entries(r.상태)) {
    const s = k === "거동·낙상"; // 낙상 칸은 재훈 쪽에서 추가칸 안에 있어요
    상태[k] = {
      값: v.값, ...(v.근거 && { 근거: v.근거 }), ...(v.문항 && { 문항: v.문항 }), ...(v.확인필요 && { 확인필요: true }),
      ...(s && { 추가칸: { 낙상: v.낙상 ? { 값: v.낙상.값, ...(v.낙상.근거 && { 근거: v.낙상.근거 }) } : { 값: 없음 } } }),
    };
  }
  return {
    통화_상대: r.통화_상대,
    식사량: { 양: { ...r.식사량.양 }, 끼니: { ...r.식사량.끼니 } },
    상태,
    변화한_점: r.변화한점.map((c) => { const out = { ...c, 이유_원문: c.이유_원문 ?? "" }; delete out.지난; return out; }), // 지난: 화면에만 쓰는 칸
    체크해야_할_점: r.체크해야할점.map((c): Check => ({ 직접_표시: [], ...c, 비교한_기록: c.비교한_기록 ?? "" })), // 직접_표시: 화면 칸이 생기기 전까지 빈 목록
    업무내용,
  };
}

/** 이유 묻기: 나빠졌는데 이유를 모르는 항목 중 가장 걱정되는 하나 (재훈 reasonToAsk) → 신은혜 되묻기 모양 */
export function buildAsk(r: TagResult): 되묻기 | null {
  const item = reasonToAsk(r, tags);
  if (!item) return null;
  const 버튼 = [...(tags.변화한_점.이유_보기[item] ?? []), "모르겠어요"];
  return {
    항목: item,
    질문: item === "식사량" ? "식사량이 줄었네요. 어르신이 이유를 말씀하셨나요?" : `${item} 쪽이 나빠졌네요. 어르신이 이유를 말씀하셨나요?`,
    버튼,
    여러_개_선택: true,
    한마디_더: Object.fromEntries(tags.변화한_점.더_물을_이유.filter((b) => 버튼.includes(b)).map((b) => [b, 한마디_질문[b] ?? "한마디만 더 말씀해 주세요."])),
    직접_말하기: true,
  };
}

/** 글에 위험한 낱말이 있는 긴급 종류 (재훈 findUrgentWords). AI가 놓쳤을 수 있어서 사람에게 물어봐요. */
export const urgentWords = (text: string, already: string[]) => findUrgentWords(text, tags, already);

/** 사람이 "네, 긴급이에요"라고 했을 때 남기는 줄 (재훈 VoiceRecord answerHint 와 같은 모양) */
export function urgentRow(kind: string, 근거: string): 체크 {
  const cfg = tags.체크해야_할_점;
  return {
    항목: cfg.긴급.find((u) => u.값 === kind)?.항목 ?? cfg.그밖_항목, 할_일: `${kind} — 바로 전화로 보고`, 누가: cfg.긴급이면_누가 as 체크["누가"],
    긴급: [kind as 체크["긴급"][number]], 신호: "", 소식: "", 근거,
  };
}

/** 태그 없이 저장할 때 (못 만났어요, 메모만 저장) 쓰는 빈 결과 */
export function emptyResult(만남: boolean): TagResult {
  const 상태 = Object.fromEntries(상태_소분류.map((k) => [k, k === "거동·낙상" ? { 값: 없음, 추가칸: { 낙상: { 값: 없음 } } } : { 값: 없음 }]));
  return {
    통화_상대: 만남 ? "본인" : tags.통화_상대.연락_안됨,
    식사량: { 양: { 값: 없음 }, 끼니: { 값: 없음 } },
    상태,
    변화한_점: [],
    체크해야_할_점: 만남 ? [] : [{ 항목: tags.체크해야_할_점.그밖_항목, 할_일: tags.통화_상대.연락_안되면_할일, 누가: tags.체크해야_할_점.누가[0].값, 긴급: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "", 직접_표시: [] }],
    업무내용: "",
  };
}

export { 모름 as 이유_모름 };
