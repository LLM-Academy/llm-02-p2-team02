"use client";
// 연계 추천 칸 아래: 이 어르신이 받을 수 있을지 확인해 볼 지원 사업 (재훈 조사 12/11 · 혜림 12/16)
import { useState } from "react";
import type { LinkKind } from "@/lib/links";
import { AREAS, NOT_FOR_US, PROGRAM_BASIS, areasFor, careDesk, programsIn, type Area } from "@/lib/programs";
import type { Elder } from "@/lib/types";
import "./links.css";

const FIRST = 3; // 처음에 보여 주는 사업 수

export default function LinkPrograms({ e, kinds, ltc }: { e: Elder; kinds: LinkKind[]; ltc: boolean }) {
  const mine = areasFor(e, kinds);
  const [picked, setPicked] = useState<Area | null>(null), [all, setAll] = useState(false);
  // 장기요양은 거동·위생이 2주 이상 나빠진 분에게만 (채은 12/14 규칙 그대로)
  const areas = [...mine, ...AREAS.filter((a) => !mine.includes(a) && (a !== "장기요양" || ltc))];
  const area = picked && areas.includes(picked) ? picked : areas[0];
  const list = programsIn(area, kinds), shown = all ? list : list.slice(0, FIRST), desk = careDesk(e.dong);
  return (
    <section className="lp" aria-label="확인해 볼 지원 사업">
      <h4>확인해 볼 지원 사업 <small>{PROGRAM_BASIS}</small></h4>
      <div className="lp-tabs" role="group" aria-label="분야 고르기">
        {areas.map((a) => <button key={a} className={a === area ? "on" : ""} aria-pressed={a === area} onClick={() => { setPicked(a); setAll(false); }}>{a}{kinds.length > 0 && mine.includes(a) && <i>추천</i>}</button>)}
      </div>
      <ul>
        {shown.map((p) => (
          <li key={p.name}>
            <p className="lp-n"><b>{p.name}</b><a href={p.url} target="_blank" rel="noreferrer">{p.src ?? "복지로"} ↗</a></p>
            <p>{p.what}</p>
            <dl><dt>누가</dt><dd>{p.who}</dd><dt>신청</dt><dd>{p.how}{area === "통합돌봄" && <> · <b>{desk.name} {desk.tel}</b></>}</dd></dl>
            {p.note && <p className="lp-w">{p.note}</p>}
          </li>
        ))}
      </ul>
      {list.length > FIRST && <button className="more-btn" onClick={() => setAll(!all)}>{all ? "▲ 접기" : `▼ ${area} 사업 ${list.length - FIRST}개 더 보기`}</button>}
      <details className="lp-no"><summary>추천하지 않는 사업 {NOT_FOR_US.length}가지</summary>{NOT_FOR_US.map(([n, why]) => <p key={n}><b>{n}</b> {why}</p>)}</details>
      <p className="lp-f">받을 수 있는지는 신청하는 곳에서 정해요. 소득 자격은 꼭 확인해 주세요</p>
    </section>
  );
}
