"use client";
// 전담복지사 화면의 "업무일지" 조각 (신은혜 12/15) — 왼쪽에서 어르신을 고르면 오른쪽에 그 어르신의 한 달 치 서식 제10호 표가 나와요
// - 쓰는 법: <ServiceLogDesk elders={어르신 목록} todayIso="2026-12-15" /> 한 줄을 "업무일지" 메뉴(탭) 자리에 넣으면 돼요.
//   이 파일은 SocialWorkerApp.tsx 를 고치지 않아요. 메뉴에 넣고 연결하는 것은 화면 담당이 해요.
// - 표는 생활지원사 화면과 같은 것이에요 (components/ServiceLogSheet.tsx). 여기서는 보기만 해요 — 수정 버튼이 없어요 (은혜 결정).
// - 꾸밈은 service-log-desk.css 에만 있어요. 바깥 화면의 꾸밈에 기대지 않아요.
// - 진짜 연결: GET /api/service-logs/view 로 DB "방문기록"에서 읽어요. 예시 모드: 화면이 가진 예시 기록으로 만들어요.
// - 정부 시스템 입력을 대신하지 않아요.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "./service-log-desk.css";
import * as api from "@/lib/api";
import { avatarOf } from "@/lib/mock";
import type { Elder } from "@/lib/types";
import { IconReport } from "@/components/icons";
import ServiceLogSheet, { demoRows, elderName, shiftMonth, type LogRow } from "@/components/ServiceLogSheet";

const PAGE = 10; // 목록은 10명씩, 끝까지 내리면 10명 더 (혜림 12/16)

async function load(elderId: string, month: string): Promise<LogRow[]> {
  let res: Response;
  try { res = await fetch(`/api/service-logs/view?elderId=${encodeURIComponent(elderId)}&month=${encodeURIComponent(month)}`, { cache: "no-store" }); }
  catch { throw new Error("서버에 연결하지 못했어요. 인터넷을 확인해 주세요."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "서버에서 오류가 났어요.");
  return Array.isArray(data.rows) ? data.rows : [];
}

export default function ServiceLogDesk({ elders, todayIso }: { elders: Elder[]; todayIso: string }) {
  const thisMonth = todayIso.slice(0, 7);
  const [who, setWho] = useState<string | null>(elders[0]?.id ?? null);
  const [month, setMonth] = useState(thisMonth);
  const [find, setFind] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const list = useRef<HTMLUListElement>(null), end = useRef<HTMLLIElement>(null);
  const [got, setGot] = useState<{ key: string; rows: LogRow[]; err: string } | null>(null);
  const e = elders.find((x) => x.id === who) ?? null;
  const key = `${who}|${month}`;
  const q = find.trim(), Q = q.toUpperCase();
  const shown = q ? elders.filter((x) => (x.name ?? "").includes(q) || x.id.includes(Q) || x.dong.includes(q) || x.worker.toUpperCase().includes(Q)) : elders;
  const noOf = new Map(elders.map((x, i) => [x.id, i + 1])); // 일련번호는 전체 목록 기준. 찾기를 해도 바뀌지 않아요
  const rest = shown.length - limit;

  useEffect(() => {
    if (rest <= 0 || !end.current) return;
    const seen = new IntersectionObserver(([x]) => { if (x.isIntersecting) setLimit((n) => n + PAGE); }, { root: list.current });
    seen.observe(end.current);
    return () => seen.disconnect();
  }, [rest, q]);

  useEffect(() => {
    if (!e) return;
    let off = false;
    const k = `${e.id}|${month}`;
    (api.USE_MOCK ? Promise.resolve(demoRows(e, month)) : load(e.id, month))
      .then((rows) => { if (!off) setGot({ key: k, rows, err: "" }); })
      .catch((x: unknown) => { if (!off) setGot({ key: k, rows: [], err: x instanceof Error ? x.message : "불러오지 못했어요." }); });
    return () => { off = true; };
  }, [e, month]);

  const sub = (x: Elder) => [x.dong, `생활지원사 ${x.worker}`].filter(Boolean).join(" · ");
  const ready = got?.key === key ? got : null;
  return (
    <div className="sld">
      <section className="sld-box" aria-label="어르신 목록">
        <h2>업무일지 <span className="sld-count">{elders.length}명</span></h2>
        <input className="sld-find" value={find} onChange={(ev) => { setFind(ev.target.value); setLimit(PAGE); list.current?.scrollTo(0, 0); }} placeholder="이름, 번호, 동, 생활지원사로 찾기" aria-label="어르신 찾기" />
        <ul className="sld-list" ref={list}>
          {shown.slice(0, limit).map((x) => (
            <li key={x.id}><button className={x.id === who ? "on" : ""} aria-current={x.id === who ? "true" : undefined} title={sub(x)} onClick={() => { setWho(x.id); setMonth(thisMonth); }}>
              <i className="sld-no">{noOf.get(x.id)}</i>
              <Image src={avatarOf(x.id)} alt="" width={52} height={52} unoptimized />
              <b>{elderName(x)} 어르신</b>
            </button></li>
          ))}
          {rest > 0 && <li ref={end} className="sld-more"><button onClick={() => setLimit(limit + PAGE)}>▼ 내리면 {Math.min(PAGE, rest)}명 더 · {limit} / {shown.length}명</button></li>}
          {!shown.length && <li className="sld-note">찾는 어르신이 없어요</li>}
        </ul>
      </section>
      <section className="sld-box" aria-label="서비스 제공 결과">
        {e ? <>
          <div className="sld-nav">
            <button className="sld-btn" onClick={() => setMonth(shiftMonth(month, -1))}>← 지난달</button>
            {/* 몇 월 | 누구 띠 (혜림 12/16 · 참고 그림 모양) */}
            <div className="sld-t" aria-live="polite"><div>
              <span className="sld-tm"><b>{+month.slice(5)}월</b><small>{month.slice(0, 4)}년</small></span>
              <IconReport />
              <span className="sld-tn"><b>{elderName(e)} 어르신</b><small>{sub(e)}</small></span>
            </div></div>
            <button className="sld-btn" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))}>다음 달 →</button>
          </div>
          <ServiceLogSheet key={key} elder={e} month={month} rows={ready ? ready.rows : null} error={ready?.err} />
          <p className="sld-note">생활지원사가 남긴 서비스 제공 결과예요. 여기서는 보기만 해요. 고치는 것은 생활지원사 화면에서 해요.</p>
          <p className="sld-note">정부 시스템을 대체하지 않아요.{api.USE_MOCK ? " 지금은 예시 화면이라 지난 예시 기록에는 업무내용 요약·종료시간이 없어요." : ""}</p>
        </> : <p className="sld-note">왼쪽에서 어르신을 골라 주세요</p>}
      </section>
    </div>
  );
}
