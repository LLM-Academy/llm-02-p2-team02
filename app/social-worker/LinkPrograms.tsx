"use client";
// 연계 추천 칸 아래: 이 어르신이 받을 수 있을지 확인해 볼 지원 사업 (재훈 조사 12/11 · 혜림 12/16)
import { useRef, useState, type CSSProperties } from "react";
import type { LinkKind } from "@/lib/links";
import { AREAS, NOT_FOR_US, PROGRAM_BASIS, areasFor, careDesk, programsIn, type Area } from "@/lib/programs";
import type { Elder } from "@/lib/types";
import "./links.css";

const PER = 3; // 한 장에 보여 줄 사업 수. 더 있으면 옆으로 넘겨요 (혜림 12/16)

export default function LinkPrograms({ e, kinds, ltc }: { e: Elder; kinds: LinkKind[]; ltc: boolean }) {
  const mine = areasFor(e, kinds);
  const [picked, setPicked] = useState<Area | null>(null), [page, setPage] = useState(0), car = useRef<HTMLDivElement>(null);
  // 장기요양은 거동·위생이 2주 이상 나빠진 분에게만 (채은 12/14 규칙 그대로)
  const areas = [...mine, ...AREAS.filter((a) => !mine.includes(a) && (a !== "장기요양" || ltc))];
  const area = picked && areas.includes(picked) ? picked : areas[0];
  const list = programsIn(area, kinds), desk = careDesk(e.dong);
  const slides = list.flatMap((_, i) => (i % PER ? [] : [list.slice(i, i + PER)])), at = Math.min(page, slides.length - 1);
  const turn = (i: number) => {
    const el = car.current, to = el?.children[i] as HTMLElement | undefined; if (!el || !to) return;
    el.scrollTo({ left: to.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section className="lp" aria-label="확인해 볼 지원 사업">
      <div className="lp-h">
        <h4>확인해 볼 지원 사업 <small>{PROGRAM_BASIS}</small></h4>
        <div className="lp-tabs" role="group" aria-label="분야 고르기">
          {areas.map((a) => <button key={a} className={a === area ? "on" : ""} aria-pressed={a === area} onClick={() => { setPicked(a); setPage(0); }}>{a}{kinds.length > 0 && mine.includes(a) && <i>추천</i>}</button>)}
        </div>
        <div className="tc-nav"><button aria-label="앞 사업" disabled={at === 0} onClick={() => turn(at - 1)}>‹</button><span aria-live="polite">{at + 1} / {slides.length}</span><button aria-label="다음 사업" disabled={at === slides.length - 1} onClick={() => turn(at + 1)}>›</button></div>
      </div>
      <div key={area} className="tc-in lp-in" ref={car} tabIndex={0} onScroll={(ev) => setPage(Math.round(ev.currentTarget.scrollLeft / ev.currentTarget.clientWidth))}>
        {slides.map((s, i) => <ul key={i} style={{ "--n": Math.min(list.length, PER) } as CSSProperties}>{s.map((p) => (
          <li key={p.name}>
            <p className="lp-n"><b>{p.name}</b><a href={p.url} target="_blank" rel="noreferrer">{p.src ?? "복지로"} ↗</a></p>
            <p>{p.what}</p>
            <dl><dt>누가</dt><dd>{p.who}</dd><dt>신청</dt><dd>{p.how}{area === "통합돌봄" && <> · <b>{desk.name} {desk.tel}</b></>}</dd></dl>
            {p.note && <p className="lp-w">{p.note}</p>}
          </li>))}</ul>)}
      </div>
      <div className="lp-b">
        <p className="lp-f">받을 수 있는지는 신청하는 곳에서 정해요. 소득 자격은 꼭 확인해 주세요</p>
        <div className="tc-dots">{slides.map((_, i) => <button key={i} className={i === at ? "on" : ""} aria-label={`${i + 1}번째 장`} aria-current={i === at} onClick={() => turn(i)} />)}</div>
        <details className="lp-no"><summary>추천하지 않는 사업 {NOT_FOR_US.length}가지</summary><div>{NOT_FOR_US.map(([n, why]) => <p key={n}><b>{n}</b> {why}</p>)}</div></details>
      </div>
    </section>
  );
}
