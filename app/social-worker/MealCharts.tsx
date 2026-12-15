"use client";
// WorseBars: 어르신 상세 그래프 (채은 12/14 "정보가 너무 많아서" → 나빠진 항목만 가로 막대)
// 막대 길이 = 최근 4주 중 나빠진 주 수. 점수와 같은 방법으로 세요. 줄에 마우스를 올리면 그 항목의 메모 원문
// 태그가 없는 분은 식사량만 알 수 있어서 그렇게 적어요. 사이를 짐작해서 채우지 않아요.
import { useState } from "react";
import { daysSince, hasTags, itemMarks, keySentence, worseWeeks } from "@/lib/mock";
import type { Elder, VisitRecord } from "@/lib/types";
import * as api from "@/lib/api";

const SHOW = 5; // 한 번에 보여 줄 항목 수
const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n)}…` : t);

export function WorseBars({ elder, first }: { elder: Elder; first?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const tagged = hasTags(elder), marks = itemMarks(elder);
  // 목록에 올라온 이유가 맨 위, 나머지는 많이 나빠진 순서
  const rows = Object.entries(worseWeeks(elder)).sort((a, b) => Number(b[0] === first) - Number(a[0] === first) || b[1].n - a[1].n);
  // 채은 12/15 "시각화, 글은 줄이기": 줄마다 그 항목의 가장 최근 근거 한 줄. 누르면 메모 원문
  const lastOf = (item: string) => marks.filter((m) => m.item === item && m.dir === "나빠짐" && daysSince(m.r.date) <= 27).at(-1);
  return (
    <div className="wbar">
      {rows.length ? <div className="wbar-h"><span /><span>최근 4주 중 나빠진 주</span><span /><span>{tagged ? <><i className="ai-tag">AI</i>메모에서 찾은 근거{api.USE_MOCK && " · 임시 태그"}</> : "근거 기록"}</span></div> : null}
      {rows.length ? rows.slice(0, SHOW).map(([item, x]) => {
        const m = lastOf(item), n = Math.min(x.n, 4), on = open === item && m;
        const said = m ? (m.quote !== m.r.text ? m.quote : keySentence(elder, m.r, item)).replace(/["“”]/g, "") : "";
        return (
          <div key={item}>
            <button className="wbar-r" aria-expanded={m ? Boolean(on) : undefined} disabled={!m} onClick={() => setOpen(on ? null : item)} aria-label={`${item} 최근 4주 중 ${n}주 나빠짐${m ? `, ${m.r.date} ${said}` : ""}`}>
              <span>{item}</span><i aria-hidden="true"><u style={{ width: `${n * 25}%` }} /></i><b>{n}주</b>
              <q>{m && <><b>{m.r.date}</b>{cut(said, 24)}</>}</q>
            </button>
            {on && <p className="wbar-o"><small>{m.r.date} {m.r.way ?? "기록"} · 생활지원사 {elder.worker}</small>{m.r.text}</p>}
          </div>
        );
      }) : <p className="muted">최근 4주에 나빠진 항목이 없어요</p>}
      {rows.length > SHOW && <p className="muted">그 밖에 {rows.slice(SHOW).map(([k]) => k).join(" · ")}</p>}
      {!tagged && <p className="muted">아직 태그가 없어서 식사량만 봐요</p>}
    </div>
  );
}

/** AI가 메모에서 찾은 것 (채은 12/14): 메모 원문에서 근거가 된 부분을 칠하고, 바로 뒤에 어떤 항목인지 적어요. 괜찮다는 이야기는 칠하지 않아요 */
export function MemoMarks({ elder, record }: { elder: Elder; record: VisitRecord }) {
  const t = record.text ?? "";
  const spans: { from: number; to: number; labels: string[]; bad: boolean }[] = [];
  const found = itemMarks(elder).filter((m) => m.r === record && m.dir !== "괜찮음" && m.quote !== t)
    .map((m) => ({ m, at: t.indexOf(m.quote) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at);
  for (const { m, at } of found) {
    const to = at + m.quote.length, label = `${m.item} ${m.dir}`, prev = spans.at(-1);
    if (prev && at < prev.to) { prev.to = Math.max(prev.to, to); prev.labels.push(label); prev.bad ||= m.dir === "나빠짐"; } // 겹치면 한 덩어리로
    else spans.push({ from: at, to, labels: [label], bad: m.dir === "나빠짐" });
  }
  if (!spans.length) return null;
  return (
    <p className="memo-m">{spans.map((s, i) => <span key={s.from}>{t.slice(i ? spans[i - 1].to : 0, s.from)}<mark className={s.bad ? "" : "good"}>{t.slice(s.from, s.to)}</mark>{[...new Set(s.labels)].map((l) => <b key={l} className={s.bad ? "" : "good"}>{l}</b>)}</span>)}{t.slice(spans.at(-1)!.to)}</p>
  );
}
export const hasMemoMarks = (elder: Elder, record: VisitRecord) => itemMarks(elder).some((m) => m.r === record && m.dir !== "괜찮음" && m.quote !== record.text && (record.text ?? "").includes(m.quote));
