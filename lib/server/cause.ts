// 어르신의 "원인"(연계 추천의 시작)을 하나로 정해요 (채은 12/14 부탁) — DB를 부르지 않는 계산만 있어요
// - 변화한점(식사량)의 이유와 확인 요청(식사량) 답 중 더 최근 것을 써요. 날짜로 견주고, 같은 날이면 저장한 시각까지 봐요.
// - "모르겠어요"·"모름"은 이미 아는 이유를 덮지 않아요. 아는 이유가 하나도 없을 때만 "모르겠어요"예요.
// - 이유를 여러 개 골랐으면 쉼표로 이은 한 줄이에요 (확인 요청 답과 같은 모양). 나누는 것은 lib/links.ts splitCause
const UNKNOWN = ["모르겠어요", "모름"];

/** 변화한점 한 줄: 이유는 ";"로 이어져 있고, "기타"면 이유_원문을 써요. 저장시각 = 그 기록을 저장한 때 (모르면 비워요) */
export type ReasonRow = { 일자: string; 이유: string | null; 이유_원문: string | null; 저장시각?: string };
export type AnswerRow = { 답변: string | null; 답변시각: string | null };

export function pickCause(reasons: ReasonRow[], answers: AnswerRow[], dayOf: (iso: string) => string): string | null {
  type Said = { day: string; at: string; text: string };
  const said: Said[] = [
    ...reasons.filter((r) => r.이유).map((r) => ({
      // 지난 날짜의 기록을 나중에 한꺼번에 올린 것이면 저장시각을 믿지 않고 날짜만 봐요
      day: r.일자, at: r.저장시각 && dayOf(r.저장시각) === r.일자 ? r.저장시각 : "",
      text: [...new Set(r.이유!.split(";").map((x) => x.trim()).filter((x) => x && !UNKNOWN.includes(x)).map((x) => (x === "기타" ? r.이유_원문?.trim() || x : x)))].join(", "),
    })),
    ...answers.filter((a) => a.답변).map((a) => ({ day: dayOf(a.답변시각 ?? ""), at: a.답변시각 ?? "", text: UNKNOWN.includes(a.답변!.trim()) ? "" : a.답변!.trim() })),
  ];
  const known = said.filter((x) => x.text).sort((a, b) => a.day.localeCompare(b.day) || a.at.localeCompare(b.at)).at(-1);
  return known ? known.text : said.length ? "모르겠어요" : null;
}
