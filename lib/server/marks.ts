// 어르신 상세에 보내는 태그 근거 (재훈 12/15): 비서 1이 붙인 태그(D1)를 화면의 ItemMark 모양으로 바꿔요
// 화면은 이 값이 있으면 임시 태그(lib/tempTags.ts, 예시 모드용) 대신 써요
import type { ElderMark } from "../types.ts";
import type { ChangeEv, Ev, FallEv, NeglectEv } from "./score.ts";

export type OkEv = Ev & { item: string }; // 상태 "양호" 한 줄
export const NEGLECT_ITEM = "자기방임 의심";

/** recIds = 화면에 보내는 기록 번호 (records 와 같은 순서). 화면에 없는 기록의 태그는 빼요 */
export function elderMarks(recIds: string[], sig: { changes: ChangeEv[]; falls: FallEv[]; neglect: NeglectEv[]; oks?: OkEv[] }): ElderMark[] {
  const at = new Map(recIds.map((id, i) => [id, i]));
  const out: ElderMark[] = [];
  const find = (rec: number, item?: string) => out.find((m) => m.rec === rec && m.dir === "나빠짐" && (!item || m.item === item));
  for (const c of sig.changes) {
    const rec = at.get(c.recId);
    if (rec !== undefined) out.push({ rec, item: c.item, dir: c.dir === "좋아짐" ? "좋아짐" : "나빠짐", quote: c.quote, extra: c.cmp === "더 나빠짐" ? ["더"] : [] });
  }
  for (const f of sig.falls) {
    const rec = at.get(f.recId); if (rec === undefined) continue;
    const extra = f.kind === "휘청" ? "휘청" : f.injured ? "다친넘어짐" : "넘어짐", same = find(rec, "거동·낙상");
    if (same) same.extra.push(extra); else out.push({ rec, item: "거동·낙상", dir: "나빠짐", quote: f.quote, extra: [extra] });
  }
  for (const n of sig.neglect) { // 판정이 아니라 "확인 필요" 표시예요
    const rec = at.get(n.recId); if (rec === undefined) continue;
    const same = find(rec);
    if (same) { if (!same.extra.includes("확인")) same.extra.push("확인"); } else out.push({ rec, item: NEGLECT_ITEM, dir: "나빠짐", quote: n.quote, extra: ["확인"] });
  }
  for (const o of sig.oks ?? []) {
    const rec = at.get(o.recId);
    if (rec !== undefined && !out.some((m) => m.rec === rec && m.item === o.item)) out.push({ rec, item: o.item, dir: "괜찮음", quote: o.quote, extra: [] });
  }
  return out.sort((a, b) => a.rec - b.rec);
}
