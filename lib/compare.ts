// 지난 기록과 비교해서 정하는 것들. AI에게 맡기지 않고 코드로 정해요 (태그 구조 3절·4절).
import { itemNames, reasonsFor, type Change, type Check, type TagConfig, type TagResult } from "./tags.ts";

/** 지난 기록 하나. 오래된 것부터 넘겨요. */
export type Past = { 방문일: string; 방식?: string | null; 메모?: string } & Partial<Pick<TagResult, "식사량" | "상태" | "변화한_점" | "체크해야_할_점">>;

const WORSE = "나빠짐", BETTER = "좋아짐", SAME = "달라짐";
const FIRST = "처음", AGAIN = "다시 나타남", STILL = "그대로", WORSENED = "더 나빠짐", EASING = "나아지는 중";
const UNCHECKED = "이번에 확인 안 됨";

/** 이 기록의 메모에 그 항목 이야기가 나왔나요? */
function mentions(r: Pick<Past, "식사량" | "상태" | "변화한_점">, item: string, none: string) {
  const said = (v?: { 값?: string }) => !!v?.값 && v.값 !== none;
  return !!r.변화한_점?.some((c) => c.항목 === item) || (item === "식사량" ? Object.values(r.식사량 ?? {}).some(said) : said(r.상태?.[item]));
}

/** 이 기록에 집안 큰소리가 있었나요? 태그가 있으면 태그도 함께 봐요 */
function wasLoud({ 메모 = "", 상태, 체크해야_할_점 }: Past, tags: TagConfig) {
  const { 낱말, 집안_낱말, 항목, 긴급 } = tags.큰소리;
  if (!낱말.some((w) => 메모.includes(w))) return false;
  return Object.keys(상태 ?? {}).length
    ? 상태![항목]?.값 === tags.상태.보고할_값 || !!체크해야_할_점?.some((c) => c.긴급?.includes(긴급))
    : 집안_낱말.some((w) => 메모.includes(w));
}

const findLast = <T>(list: T[], ok: (x: T) => boolean) => [...list].reverse().find(ok);

/** 검사를 마친 태그에 "지난 방문과 비교", 이어지는 이유, "확인 안 됨"을 더해요. 원래 값은 바꾸지 않아요. */
export function compareWithPast(result: TagResult, past: Past[], method: string, tags: TagConfig): TagResult {
  const { 이유_모를때: unknown } = tags.변화한_점;
  const rows = past.flatMap((r) => (r.변화한_점 ?? []).map((c) => ({ ...c, 날: r.방문일 })));

  const 변화한_점 = result.변화한_점.map((c): Change => {
    const before = rows.filter((x) => x.항목 === c.항목 && x.방향 !== SAME);
    const last = before.at(-1);
    if (c.방향 === SAME || !last || (c.방향 === WORSE && !before.some((x) => x.방향 === WORSE))) return { ...c, 지난_방문과_비교: FIRST };
    const ongoing = last.방향 === WORSE;
    const said = c.지난_방문과_비교;
    const 지난_방문과_비교 = c.방향 === BETTER ? (said === STILL ? STILL : EASING)
      : !ongoing ? AGAIN : [STILL, WORSENED, EASING].includes(said) ? said : STILL;
    // 나빠진 상태가 이어지는 동안은 지난번에 들은 이유를 이어 써요
    const heard = c.방향 === WORSE && ongoing && c.이유.join() === unknown && last.이유?.length && last.이유.join() !== unknown;
    return { ...c, 지난_방문과_비교, 지난: `${last.날} ${last.내용}`.trim(), ...(heard && { 이유: last.이유, 이유_원문: last.이유_원문, 이유_이어씀: true }) };
  });

  // 신호를 지난 기록과 견주어 붙였다면, 그 날짜의 기록이 정말 있어야 해요
  const 체크해야_할_점 = result.체크해야_할_점.map((c) =>
    c.비교한_기록 && !past.some((r) => r.방문일 === c.비교한_기록) ? { ...c, 비교한_기록: "", 확인필요: true } : c);

  // 집안 큰소리가 전에도 있었으면 긴급이에요. 바로 앞 기록이 아니라 큰소리가 마지막으로 나온 기록과 비교해요
  const { 큰소리: shout, 체크해야_할_점: cfg } = tags;
  const before = result.큰소리 && findLast(past, (r) => wasLoud(r, tags));
  if (before) {
    const i = 체크해야_할_점.findIndex((c) => c.항목 === shout.항목 && c.누가 === cfg.긴급이면_누가 && !c.비교한_기록);
    const row: Check = i < 0 ? { 항목: shout.항목, 할_일: `${shout.긴급}: 집안 큰소리가 되풀이됨`, 누가: cfg.긴급이면_누가, 긴급: [], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: result.큰소리! } : 체크해야_할_점[i];
    체크해야_할_점.splice(i < 0 ? 0 : i, i < 0 ? 0 : 1, { ...row, 긴급: [...new Set([...row.긴급, shout.긴급])], 비교한_기록: before.방문일 });
  }

  // 지난번에 나빠졌는데 이번 방문 메모에 이야기가 없으면 "확인 안 됨"을 남겨요. 전화에서는 안 해요
  if (method === "방문" && result.통화_상대 !== tags.통화_상대.연락_안됨)
    for (const item of itemNames(tags)) {
      if (mentions(result, item, tags.비어있을때)) continue;
      const lastTalk = findLast(past, (r) => mentions(r, item, tags.비어있을때));
      const bad = lastTalk?.변화한_점?.find((c) => c.항목 === item && c.방향 === WORSE);
      if (!lastTalk || !bad) continue;
      // 이미 한 번 남겼으면 그 이야기가 다시 나올 때까지 또 만들지 않아요
      const later = past.slice(past.lastIndexOf(lastTalk) + 1);
      if (later.some((r) => r.체크해야_할_점?.some((c) => c.항목 === item && c.할_일.includes(UNCHECKED)))) continue;
      체크해야_할_점.push({
        항목: item, 할_일: `지난번(${lastTalk.방문일}) ${bad.내용 || `${item} ${WORSE}`} → ${UNCHECKED}`, 누가: tags.체크해야_할_점.누가[0].값,
        긴급: [], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "",
      });
    }
  return { ...result, 변화한_점, 체크해야_할_점 };
}

/** 되묻기 한 줄 (API 결과 JSON 예시 1). "이유": 이유 버튼, "같나요": 지난 이유가 그대로인지 확인 */
export type Ask = { 항목: string; 종류: "이유" | "같나요"; 질문: string; 버튼: string[]; 여러_개_선택: true; 한마디_더: string[]; 직접_말하기: true; 지난_이유?: string[]; 지난_이유_원문?: string };

/** 이유를 물어볼 항목 모두 (태그 구조 5절, 2026-12-11 결정). 나빠졌는데 메모에 이유가 없는 것은 모두 물어요.
 *  지난 이유를 이어 쓴 항목은 "이번에도 같나요?"로 확인만 해요. 순서: 나쁨 → 처음·다시 나타남 → 식사량. 물을 것이 없으면 빈 목록 */
export function reasonsToAsk(result: TagResult, tags: TagConfig): Ask[] {
  const { 이유_모를때: unknown, 더_물을_이유 } = tags.변화한_점;
  const score = (c: Change) =>
    (result.상태[c.항목]?.값 === tags.상태.보고할_값 ? 4 : 0) + ([FIRST, AGAIN].includes(c.지난_방문과_비교) ? 2 : 0) + (c.항목 === "식사량" ? 1 : 0);
  const list = result.변화한_점.filter((c) => c.방향 === WORSE && (c.이유_이어씀 || (c.이유.join() === unknown && !c.이유_원문)));
  return list.sort((a, b) => score(b) - score(a)).map((c) => {
    const 버튼 = reasonsFor(tags, c.항목).filter((r) => r !== tags.변화한_점.이유_그밖);
    const same = c.이유_이어씀 && { 지난_이유: c.이유, 지난_이유_원문: c.이유_원문 };
    return {
      항목: c.항목, 종류: same ? "같나요" : "이유", 버튼, 여러_개_선택: true, 한마디_더: 더_물을_이유.filter((r) => 버튼.includes(r)), 직접_말하기: true,
      질문: same ? `지난번엔 '${c.이유.map((r) => (r === tags.변화한_점.이유_그밖 && c.이유_원문) || r).join("', '")}'였어요. 이번에도 같나요?` : `${c.내용 || `${c.항목} 나빠짐`}. 어르신이 이유를 말씀하셨나요?`,
      ...same,
    };
  });
}

/** 예전 모양(하나만): 가장 먼저 물을 항목. 물을 것이 없으면 null */
export const reasonToAsk = (result: TagResult, tags: TagConfig): string | null => reasonsToAsk(result, tags)[0]?.항목 ?? null;
