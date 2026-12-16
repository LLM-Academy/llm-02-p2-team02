"use client";
// 지도로 보기 (12/14 · UI·UX 권혜림) — "동네 한눈에"(방 그림)를 바꾼 것이에요.
// 피드백: 방으로만 나누면 의미가 적고, 위치와 함께 분포를 볼 수 있으면 좋겠다.
// - 어르신마다 더미데이터의 가짜 위치(위도·경도)에 점을 찍고, 점 색은 "지금 상태"만 보여 줘요 (긴급 / 오늘의 목록 / 중지·사후관리 / 그 밖).
// - 동별 점수나 동을 색칠하는 것은 하지 않아요 (project.md: 동별 위험지수 분석은 하지 않음).
// - 배경 지도는 쓰지 않아요 (무료·키 없이). 동 이름은 그 동 어르신 점들의 가운데에 적어요.
import { useState } from "react";
import Image from "next/image";
import { avatarOf, nameOf, svcOf } from "@/lib/mock";
import type { Elder, Emergency, TodayItem } from "@/lib/types";

type Kind = "em" | "list" | "stop" | "rest";
type Props = {
  elders: Elder[];
  emergencies: Emergency[];
  today: TodayItem[]; // 오늘의 목록 중 아직 확인하지 않은 분 (화면 순서대로)
  dong: string | null; // 고른 동 (상세에서 돌아오면 그대로)
  onDong: (dong: string | null) => void;
  onChoose: (id: string, dong: string) => void;
};

const KIND: Record<Kind, [string, string]> = { em: ["긴급 · 처리 전", "em"], list: ["오늘의 목록", "list"], stop: ["중지·처리 중·사후관리", "stop"], rest: ["그 밖의 어르신", "rest"] };
const W = 1000, PAD = 40;

export default function TownMap({ elders, emergencies, today, dong, onDong, onChoose }: Props) {
  const [only, setOnly] = useState<Kind | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const pts = elders.filter((e) => e.lat != null && e.lng != null);
  const lat0 = Math.min(...pts.map((e) => e.lat!)), lat1 = Math.max(...pts.map((e) => e.lat!));
  const lng0 = Math.min(...pts.map((e) => e.lng!)), lng1 = Math.max(...pts.map((e) => e.lng!));
  const kx = Math.cos(((lat0 + lat1) / 2) * Math.PI / 180); // 경도 1도는 위도 1도보다 짧아요 (대구 약 0.81배)
  const sc = (W - PAD * 2) / ((lng1 - lng0) * kx), H = Math.round((lat1 - lat0) * sc + PAD * 2);
  const xy = (e: Elder): [number, number] => [PAD + (e.lng! - lng0) * kx * sc, PAD + (lat1 - e.lat!) * sc];
  const km = sc / 111.32; // 1km 가 몇 칸인지 (위도 1도 ≈ 111km)

  const rank = (id: string) => { const i = today.findIndex((t) => t.elderId === id); return i < 0 ? null : i + 1; };
  const kindOf = (e: Elder): Kind => emergencies.some((x) => x.elderId === e.id && !x.status) ? "em" : rank(e.id) ? "list" : svcOf(e) !== "서비스중" ? "stop" : "rest";
  const order: Kind[] = ["rest", "stop", "list", "em"]; // 중요한 점이 위에 그려지게
  const sorted = [...pts].sort((a, b) => order.indexOf(kindOf(a)) - order.indexOf(kindOf(b)));
  const count = (k: Kind) => pts.filter((e) => kindOf(e) === k).length;

  const dongs = [...new Set(pts.map((e) => e.dong))].map((d) => {
    const es = pts.filter((e) => e.dong === d), c = es.map(xy);
    return { d, n: es.length, x: c.reduce((s, p) => s + p[0], 0) / c.length, y: c.reduce((s, p) => s + p[1], 0) / c.length };
  });
  const shown = (e: Elder) => (!only || kindOf(e) === only) && (!dong || e.dong === dong);
  const list = pts.filter(shown).sort((a, b) => order.indexOf(kindOf(b)) - order.indexOf(kindOf(a)) || (rank(a.id) ?? 999) - (rank(b.id) ?? 999) || a.id.localeCompare(b.id));
  const hv = hover ? pts.find((e) => e.id === hover) : null;
  const why = (e: Elder) => {
    const k = kindOf(e);
    if (k === "em") return `긴급 ${emergencies.find((x) => x.elderId === e.id && !x.status)?.type ?? ""}`;
    if (k === "list") return `오늘의 목록 ${rank(e.id)}위 · ${today.find((t) => t.elderId === e.id)?.reason ?? ""}`;
    if (k === "stop") return `${svcOf(e)}${e.svcNote ? ` (${e.svcNote})` : ""}`;
    return "지금 올라온 신호 없음";
  };

  // 위치가 하나도 없으면 (실제 DB에 위도·경도 칸이 아직 없을 때 · 재훈 12/14) 지도 대신 안내만
  if (!pts.length) return (
    <div className="panel board-one tmap">
      <div className="ph"><h3>지도로 보기</h3></div>
      <p className="muted" style={{ padding: "8px 16px 16px" }}>어르신 위치 정보가 아직 없어요. 위에 있는 &ldquo;어르신 찾기&rdquo;로 이름·번호·동을 찾아 주세요.</p>
    </div>
  );
  return (
    <div className="panel board-one tmap">
      <div className="ph"><h3>지도로 보기</h3>
        <span className="muted">어르신 위치에 지금 상태를 점으로 보여 줘요 · 위치는 더미데이터의 가짜 위치 · 동별 점수는 매기지 않아요</span></div>
      <div className="tm-bar">
        <button className={`chip sm ${!only ? "on" : ""}`} onClick={() => setOnly(null)}>전체 {pts.length}명</button>
        {(["em", "list", "stop", "rest"] as Kind[]).map((k) => (
          <button key={k} className={`chip sm ${only === k ? "on" : ""}`} onClick={() => setOnly(only === k ? null : k)}><i className={`tm-dot ${KIND[k][1]}`} />{KIND[k][0]} {count(k)}명</button>
        ))}
        {dong && <button className="chip sm on" onClick={() => onDong(null)}>{dong} ✕</button>}
      </div>
      <div className="tm-body">
        <div className="tm-map">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`어르신 ${pts.length}명 위치 지도 (가짜 위치)`}>
            <rect x="0" y="0" width={W} height={H} rx="16" className="tm-bg" />
            {dongs.map((g) => (
              <g key={g.d} className={`tm-dong ${dong === g.d ? "on" : ""}`} onClick={() => onDong(dong === g.d ? null : g.d)}>
                <circle cx={g.x} cy={g.y} r={30} />
                <text x={g.x} y={g.y + 4} textAnchor="middle">{g.d}</text>
              </g>
            ))}
            {sorted.map((e) => {
              const [x, y] = xy(e), k = kindOf(e), r = k === "em" ? 10 : k === "list" ? 8 : k === "stop" ? 6.5 : 5;
              return (
                <g key={e.id} className={`tm-pt ${k} ${shown(e) ? "" : "dim"} ${hover === e.id ? "hv" : ""}`} transform={`translate(${x} ${y})`}
                  onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} onClick={() => onChoose(e.id, e.dong)}>
                  {k === "em" && <circle r={18} className="pulse" />}
                  <circle r={r} />
                  {k === "list" && rank(e.id)! <= 8 && <text y={3.5} textAnchor="middle">{rank(e.id)}</text>}
                  <title>{`${nameOf(e.id)} · ${e.dong} · ${why(e)}`}</title>
                </g>
              );
            })}
            <g transform={`translate(${W - PAD - km} ${H - 18})`} className="tm-scale"><line x1="0" x2={km} y1="0" y2="0" /><text x={km / 2} y="-6" textAnchor="middle">1km</text></g>
            <text x={W - 24} y={30} className="tm-n" textAnchor="middle">N ↑</text>
          </svg>
          {hv && <div className="tm-tip"><b>{nameOf(hv.id)}</b> {hv.dong} · {why(hv)}</div>}
        </div>
        <div className="tm-side">
          <div className="tm-side-h"><b>{dong ?? "전체"}{only ? ` · ${KIND[only][0]}` : ""}</b><span className="muted">{list.length}명 · 누르면 상세로</span></div>
          <div className="tm-list cscroll">
            {list.slice(0, 60).map((e) => (
              <button key={e.id} className={`tm-row ${hover === e.id ? "hv" : ""}`} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)} onClick={() => onChoose(e.id, e.dong)}>
                <i className={`tm-dot ${KIND[kindOf(e)][1]}`} />
                <Image className="pf" src={avatarOf(e.id)} alt="" width={28} height={28} unoptimized />
                <span><b>{nameOf(e.id)}</b><small>{e.dong} · {why(e)}</small></span>
              </button>
            ))}
            {list.length > 60 && <div className="muted tm-more">위 60명만 보여 줘요 · 동이나 상태를 골라 좁혀 보세요</div>}
            {!list.length && <div className="muted tm-more">고른 조건에 맞는 어르신이 없어요</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
