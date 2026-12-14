// 업무일지(서식 제10호 업무내용) 한 줄의 시작말과 안전확인 결과. AI가 아니라 코드가 정해요 (태그 구조 7절 끝, 2026-12-11 신은혜 결정).
import tagsConfig from "../config/tags.json" with { type: "json" };
import type { TagResult } from "./tags.ts";

type Method = "방문" | "전화";
const NO_ANSWER = "전화 안 받음", AWAY = "방문했는데 안 계심", LONG_AWAY = "장기부재";

/** [못 만났어요]에서 방식마다 고를 수 있는 값 */
export const MISSED: Record<Method, string[]> = { 방문: [AWAY, LONG_AWAY], 전화: [NO_ANSWER, LONG_AWAY] };
export const isMissedFor = (method: Method, v: unknown): v is string => typeof v === "string" && MISSED[method].includes(v);

/** 안전확인 결과. 메모로 "연락 안 됨"이 들어오면 방식을 보고 채워요. "장기부재"는 [못 만났어요]로만 골라요 */
export const safetyResult = (method: Method, 통화_상대: string) =>
  통화_상대 !== tagsConfig.통화_상대.연락_안됨 ? "연결됨" : method === "전화" ? NO_ANSWER : AWAY;

/** 못 만났을 때의 정해진 문장. retry: 같은 날 앞서 전화를 안 받으신 기록이 있음 */
export function missedLine(result: string, retry = false) {
  if (result === LONG_AWAY) return "안부 확인 못 함. 장기부재.";
  if (result === AWAY) return "방문 안부 확인 시도. 부재.";
  return retry ? "전화 안부 확인 재시도. 받지 않음." : "전화 안부 확인 시도. 받지 않음.";
}

/** 시작말: 방식, 통화 상대, 긴급을 보고 붙여요.
 *  긴급이면 "긴급."만 써요. 안부 확인도, 긴급 종류 이름도 붙이지 않아요 (2026-12-14 신은혜 결정) */
export function opening(method: Method, result: Pick<TagResult, "통화_상대" | "체크해야_할_점">, retry = false) {
  const whom = result.통화_상대;
  if (whom === tagsConfig.통화_상대.연락_안됨) return missedLine(safetyResult(method, whom), retry);
  if (result.체크해야_할_점.some((c) => c.긴급.length)) return "긴급.";
  return method === "방문" ? "안부 확인." : whom === "보호자" || whom === "병원" ? `전화 안부 확인(${whom} 통화).` : "전화 안부 확인.";
}

/** AI가 시작말을 써 버렸으면 떼어 내요 */
export const stripOpening = (text: string) =>
  text.trim().replace(/^((전화\s*)?안부\s*확인(\([^)]*\))?\.\s*|긴급\.\s*)+/, "");

/** 업무일지 한 줄 = 시작말 + 메모에 있는 사실 */
export const workLog = (method: Method, result: Pick<TagResult, "통화_상대" | "체크해야_할_점" | "업무내용">, retry = false) =>
  [opening(method, result, retry), stripOpening(result.업무내용)].filter(Boolean).join(" ");
