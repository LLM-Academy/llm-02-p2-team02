"use client";
// 동네 한눈에 (12/11 · UI·UX 권혜림): 동마다 "방"을 하나씩 만들고, 그 동의 가상 어르신 캐릭터가 방 안에 앉아 있어요.
// 보여 주는 것은 어르신 수와 이미 있는 신호(긴급·오늘의 목록)뿐이에요. 동별 위험 점수는 매기지 않아요 (project.md: 동별 위험지수 분석은 하지 않음).
// 데이터는 모두 가상이에요. 방 그림은 이 파일의 SVG로 직접 그렸어요.
import Image from "next/image";
import "./town.css";
import { avatarOf, lastRecord, nameOf } from "@/lib/mock";
import type { Elder, Emergency, TodayItem } from "@/lib/types";

type Props = {
  elders: Elder[];
  emergencies: Emergency[];
  today: TodayItem[]; // 오늘의 목록 중 아직 처리하지 않은 분
  room: string | null; // 지금 들어가 있는 방 (null이면 동 목록) — 상세에서 "방으로 돌아가기"를 누르면 같은 방으로 와요
  onRoom: (dong: string | null) => void;
  onChoose: (id: string, dong: string) => void; // 캐릭터를 누르면 "오늘" 화면 상세로
};

// 방 안 자리 (방 그림 1600×900 기준 좌표 · 캐릭터 얼굴 가운데). 앞에 있을수록 눈에 잘 띄는 자리예요.
const SEATS: [number, number][] = [
  [330, 500], [510, 500], [1130, 520], [640, 690], [960, 690],
  [470, 790], [1130, 790], [1370, 610], [800, 585], [160, 700],
];
const WALLS = ["#FBF1E4", "#EEF4FB", "#F3EEFB", "#EEF8F1"]; // 동마다 벽지 색만 살짝 달라요

export default function TownRooms({ elders, emergencies, today, room, onRoom: setRoom, onChoose }: Props) {

  const dongs = [...new Set(elders.map((e) => e.dong))];
  const emOpen = (id: string) => emergencies.some((x) => x.elderId === id && !x.status);
  const rankOf = (id: string) => today.find((t) => t.elderId === id)?.rank ?? null;
  const workers = (list: Elder[]) => {
    const m = new Map<string, number>();
    list.forEach((e) => m.set(e.worker, (m.get(e.worker) ?? 0) + 1));
    return [...m.entries()];
  };
  // 긴급 → 오늘의 목록 순위 → 나머지 순서로 앞자리에 앉혀요
  const order = (list: Elder[]) => [...list].sort((a, b) => {
    const k = (e: Elder) => (emOpen(e.id) ? 0 : rankOf(e.id) ? rankOf(e.id)! : 99);
    return k(a) - k(b) || a.id.localeCompare(b.id);
  });

  const allWorkers = new Set(elders.map((e) => e.worker)).size;
  const head = (
    <div className="tr-sum">
      <span><b>{elders.length}</b>명 가상 어르신</span>
      <span><b>{dongs.length}</b>곳 동</span>
      <span><b>{allWorkers}</b>명 담당 생활지원사</span>
      <span><b>{elders.filter((e) => e.group === "중점").length}</b>명 중점돌봄군</span>
      <small className="muted">모두 가상 데이터 · 동별 위험 점수는 매기지 않아요 (project.md)</small>
    </div>
  );

  /* ---------- 동 목록: 방 문 카드 ---------- */
  if (!room) return (
    <div className="panel board-one town">
      <div className="ph"><h3>동네 한눈에</h3><span className="muted">동을 누르면 그 동 어르신들이 모인 방으로 들어가요</span></div>
      {head}
      <div className="tr-doors">
        {dongs.map((d, i) => {
          const list = order(elders.filter((e) => e.dong === d));
          const em = list.filter((e) => emOpen(e.id)).length;
          const td = list.filter((e) => rankOf(e.id)).length;
          return (
            <button key={d} className={`tr-door ${em ? "has-em" : ""}`} onClick={() => setRoom(d)} aria-label={`${d} 방 들어가기 · 어르신 ${list.length}명${em ? ` · 긴급 ${em}건` : ""}`}>
              <span className="tr-mini" style={{ background: `linear-gradient(${WALLS[i % WALLS.length]} 0 62%, #E9C9A0 62%)` }}>
                <span className="tr-roof" aria-hidden="true" />
                <span className="tr-faces">
                  {list.slice(0, 6).map((e) => (
                    <Image key={e.id} className={emOpen(e.id) ? "em" : ""} src={avatarOf(e.id)} alt="" width={56} height={56} unoptimized />
                  ))}
                  {list.length > 6 && <i>+{list.length - 6}</i>}
                </span>
                {em > 0 && <span className="tr-emdot">긴급 {em}</span>}
              </span>
              <span className="tr-dinfo">
                <b>{d}</b>
                <span className="tr-cnt"><b>{list.length}</b>명</span>
                <span className="tr-chips">
                  {td > 0 && <span className="badge brand">오늘의 목록 {td}명</span>}
                  <span className="badge gray">중점 {list.filter((e) => e.group === "중점").length}명</span>
                  <span className="muted">생활지원사 {workers(list).map(([w, n]) => `${w} ${n}`).join(" · ")}</span>
                </span>
                <span className="tr-enter">방 들어가기 →</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  /* ---------- 방 안 ---------- */
  const idx = Math.max(0, dongs.indexOf(room));
  const list = order(elders.filter((e) => e.dong === room));
  const seated = list.slice(0, SEATS.length), rest = list.slice(SEATS.length);
  return (
    <div className="panel board-one town">
      <div className="ph tr-rh">
        <button className="ghost" onClick={() => setRoom(null)}>← 동 목록</button>
        <h3>{room} 방</h3>
        <span className="muted">어르신 {list.length}명 · 생활지원사 {workers(list).map(([w, n]) => `${w} ${n}명`).join(" · ")}</span>
        <span className="tr-switch" role="tablist" aria-label="다른 동">
          {dongs.map((d) => <button key={d} role="tab" aria-selected={d === room} className={d === room ? "on" : ""} onClick={() => setRoom(d)}>{d}</button>)}
        </span>
      </div>
      <div className="tr-legend">
        <span><i className="lg em" />긴급 처리 전</span><span><i className="lg td" />오늘의 목록</span><span><i className="lg pl" />그 밖의 분</span>
        <span className="muted">캐릭터를 누르면 오늘 화면에서 그 어르신 상세가 열려요</span>
      </div>
      <div className="tr-stage">
        <div className="tr-room">
          <RoomArt wall={WALLS[idx % WALLS.length]} />
          {seated.map((e, i) => {
            const [x, y] = SEATS[i];
            const em = emOpen(e.id), rk = rankOf(e.id), last = lastRecord(e);
            return (
              <button key={e.id} className={`tr-who ${em ? "em" : rk ? "td" : ""}`} style={{ left: `${x / 16}%`, top: `${y / 9}%` }}
                onClick={() => onChoose(e.id, e.dong)} aria-label={`${nameOf(e.id)}${em ? " · 긴급 처리 전" : ""}${rk ? ` · 오늘의 목록 ${rk}위` : ""} · 상세 보기`}>
                <span className="tr-tags">
                  {em && <span className="tg em">긴급</span>}
                  {rk && <span className="tg td">오늘 {rk}위</span>}
                </span>
                <Image className="tr-av" src={avatarOf(e.id)} alt="" width={120} height={120} unoptimized />
                <span className="tr-name"><b>{nameOf(e.id)}</b>{e.group === "중점" && <i>중점</i>}</span>
                <span className="tr-last">{last ? `기록 ${last.date}` : "기록 없음"} · 생활지원사 {e.worker}</span>
              </button>
            );
          })}
        </div>
      </div>
      {rest.length > 0 && <div className="muted tr-rest">방이 꽉 차서 아래에 따로 보여요: {rest.map((e) => <button key={e.id} className="link" onClick={() => onChoose(e.id, e.dong)}>{nameOf(e.id)}</button>)}</div>}
    </div>
  );
}

/* 방 그림 (1600×900): 벽·창문·액자·시계·책장·소파·안락의자·탁자·러그·방석·화분 — 직접 그린 단순한 평면 그림 */
function RoomArt({ wall }: { wall: string }) {
  return (
    <svg className="tr-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <pattern id="tr-stripe" width="56" height="560" patternUnits="userSpaceOnUse"><rect width="28" height="560" fill="#fff" opacity=".35" /></pattern>
      </defs>
      {/* 벽 */}
      <rect width="1600" height="560" fill={wall} />
      <rect width="1600" height="470" fill="url(#tr-stripe)" />
      <rect y="470" width="1600" height="90" fill="#F1DCC4" />
      <rect y="466" width="1600" height="8" fill="#E3C3A0" />
      {/* 바닥 */}
      <rect y="560" width="1600" height="340" fill="#E9C9A0" />
      <g stroke="#D9B286" strokeWidth="3">
        <line x1="0" y1="628" x2="1600" y2="628" /><line x1="0" y1="706" x2="1600" y2="706" /><line x1="0" y1="796" x2="1600" y2="796" />
        <line x1="260" y1="560" x2="260" y2="628" /><line x1="820" y1="560" x2="820" y2="628" /><line x1="1340" y1="560" x2="1340" y2="628" />
        <line x1="520" y1="628" x2="520" y2="706" /><line x1="1100" y1="628" x2="1100" y2="706" />
        <line x1="180" y1="706" x2="180" y2="796" /><line x1="760" y1="706" x2="760" y2="796" /><line x1="1400" y1="706" x2="1400" y2="796" />
        <line x1="440" y1="796" x2="440" y2="900" /><line x1="1040" y1="796" x2="1040" y2="900" />
      </g>
      <rect y="552" width="1600" height="16" fill="#D7AE82" />
      {/* 창문 + 커튼 */}
      <rect x="150" y="96" width="300" height="240" rx="14" fill="#D6ECF7" stroke="#B98B62" strokeWidth="10" />
      <path d="M300 96v240M150 216h300" stroke="#B98B62" strokeWidth="8" />
      <circle cx="390" cy="150" r="26" fill="#FFF3C4" />
      <path d="M118 80h364" stroke="#B98B62" strokeWidth="10" strokeLinecap="round" />
      <path d="M124 84c40 90 10 200 30 270h-38z" fill="#F6B9C6" /><path d="M476 84c-40 90-10 200-30 270h38z" fill="#F6B9C6" />
      <rect x="138" y="336" width="324" height="16" rx="6" fill="#C99A6E" />
      {/* 액자 · 시계 */}
      <rect x="700" y="140" width="150" height="110" rx="8" fill="#fff" stroke="#C99A6E" strokeWidth="9" />
      <path d="M712 236l40-46 30 30 22-20 34 36z" fill="#A9D3A3" /><circle cx="815" cy="170" r="12" fill="#FFD27A" />
      <rect x="880" y="168" width="96" height="76" rx="8" fill="#fff" stroke="#C99A6E" strokeWidth="8" />
      <path d="M906 226c8-26 36-26 44 0z" fill="#F4A9B8" /><circle cx="928" cy="196" r="10" fill="#F4A9B8" />
      <circle cx="1080" cy="150" r="44" fill="#fff" stroke="#9C7BD0" strokeWidth="9" />
      <path d="M1080 150v-26M1080 150l18 12" stroke="#5B4036" strokeWidth="6" strokeLinecap="round" />
      {/* 책장 */}
      <rect x="1250" y="150" width="240" height="410" rx="10" fill="#C9925F" />
      <rect x="1266" y="166" width="208" height="378" fill="#B47E4E" />
      <g fill="#C9925F"><rect x="1266" y="256" width="208" height="12" /><rect x="1266" y="356" width="208" height="12" /><rect x="1266" y="456" width="208" height="12" /></g>
      <g>
        <rect x="1276" y="196" width="22" height="60" fill="#F4A9B8" /><rect x="1300" y="186" width="18" height="70" fill="#9FC7E8" /><rect x="1320" y="200" width="24" height="56" fill="#FFD27A" /><rect x="1350" y="190" width="20" height="66" fill="#A9D3A3" /><rect x="1400" y="226" width="54" height="30" rx="6" fill="#E9DDF8" />
        <rect x="1280" y="296" width="20" height="60" fill="#B9A3E3" /><rect x="1302" y="306" width="24" height="50" fill="#F6B9C6" /><circle cx="1420" cy="330" r="22" fill="#A9D3A3" /><rect x="1408" y="336" width="24" height="20" fill="#E3A77A" />
        <rect x="1278" y="396" width="26" height="60" fill="#FFD27A" /><rect x="1306" y="404" width="20" height="52" fill="#9FC7E8" /><rect x="1328" y="392" width="22" height="64" fill="#F4A9B8" /><rect x="1380" y="420" width="70" height="36" rx="6" fill="#fff" opacity=".8" />
      </g>
      {/* 화분 (왼쪽 구석) */}
      <ellipse cx="120" cy="560" rx="60" ry="76" fill="#8CC48A" /><ellipse cx="80" cy="610" rx="40" ry="52" fill="#76B474" /><ellipse cx="160" cy="606" rx="40" ry="50" fill="#9CD09A" />
      <path d="M78 640h84l-12 70h-60z" fill="#E3A77A" />
      {/* 러그 */}
      <ellipse cx="800" cy="770" rx="470" ry="112" fill="#F3D6E0" />
      <ellipse cx="800" cy="770" rx="430" ry="92" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="18 14" />
      {/* 소파 */}
      <rect x="236" y="430" width="368" height="110" rx="34" fill="#F4A9B8" />
      <rect x="214" y="520" width="412" height="86" rx="26" fill="#F7BCC8" />
      <rect x="196" y="480" width="56" height="130" rx="24" fill="#EE9AAC" /><rect x="588" y="480" width="56" height="130" rx="24" fill="#EE9AAC" />
      <rect x="236" y="604" width="20" height="26" rx="6" fill="#B98B62" /><rect x="584" y="604" width="20" height="26" rx="6" fill="#B98B62" />
      {/* 스탠드 */}
      <rect x="684" y="330" width="10" height="290" fill="#9C7BD0" /><path d="M640 330h98l-22-70h-54z" fill="#E9DDF8" stroke="#9C7BD0" strokeWidth="6" /><ellipse cx="689" cy="622" rx="40" ry="10" fill="#9C7BD0" />
      {/* 안락의자 */}
      <rect x="1040" y="450" width="180" height="104" rx="34" fill="#A8D1BA" />
      <rect x="1024" y="534" width="212" height="76" rx="24" fill="#BBDDC9" />
      <rect x="1006" y="500" width="46" height="112" rx="20" fill="#95C5AA" /><rect x="1208" y="500" width="46" height="112" rx="20" fill="#95C5AA" />
      {/* 탁자 */}
      <rect x="690" y="700" width="18" height="70" fill="#B98B62" /><rect x="892" y="700" width="18" height="70" fill="#B98B62" />
      <ellipse cx="800" cy="700" rx="160" ry="42" fill="#D7A574" /><ellipse cx="800" cy="692" rx="160" ry="40" fill="#E4B886" />
      <path d="M744 664h40v18a20 20 0 0 1-40 0z" fill="#fff" /><path d="M784 670h10a8 8 0 0 1 0 16h-8" fill="none" stroke="#fff" strokeWidth="5" />
      <ellipse cx="856" cy="680" rx="38" ry="12" fill="#F6B9C6" /><circle cx="842" cy="668" r="11" fill="#F28C6E" /><circle cx="864" cy="666" r="11" fill="#FFD27A" /><circle cx="854" cy="660" r="10" fill="#A9D3A3" />
      {/* 방석 */}
      <ellipse cx="470" cy="842" rx="96" ry="26" fill="#FFD98A" /><ellipse cx="1130" cy="842" rx="96" ry="26" fill="#FFD98A" />
      <ellipse cx="160" cy="752" rx="80" ry="22" fill="#C9E4F5" /><ellipse cx="1370" cy="660" rx="80" ry="22" fill="#E9DDF8" />
    </svg>
  );
}
