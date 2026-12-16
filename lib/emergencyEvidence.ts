// 긴급 카드의 "함께 볼 기록" (2026-12-16 정채은): 같은 종류 긴급을 두 장 띄우지 않고, 앞뒤 기록을 한 카드에 근거로 붙여요.
// DB "긴급"."내용" = 그날 메모 + (있으면) 아래 표시 줄 + 한 줄에 하나씩. 사람이 정한 것만 넣어요
export const EVIDENCE_MARK = "[함께 볼 기록]";

/** 긴급 내용 → 그날 메모와 함께 볼 기록 */
export function splitEvidence(content: string | null): { text: string; evidence: string[] } {
  const [text, ...rest] = (content ?? "").split(EVIDENCE_MARK);
  return { text: text.trim(), evidence: rest.join("\n").split("\n").map((x) => x.trim()).filter(Boolean) };
}
