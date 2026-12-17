// 7장면 · 이렇게 바뀌어요 (To-be) · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 1장면의 지친 모습을 작은 사진("지금까지")으로 두고, 달라진 모습을 크게 보여 줘요.
// 움직임 시각은 "문장 길이의 몇 %"로 적어서, 음성이 바뀌어도 저절로 맞아요.
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { AiNote, AiTime, C, Source, ease, useLine } from './공통.jsx';

export const timing = { lead: 0.3, gaps: [0.3, 1.5, 0.3], tail: 1.5 }; // 둘째 문장 뒤 1.5초: 시간 막대를 읽을 시간

// 캐릭터 그림 둘레가 하얘서, 그림 뒤는 하얗게 둬요
const Back = ({ x }) => <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}% 50%, #fff 38%, #EBE1FC 100%)` }} />; // 서비스 소개와 같은 연보라
const Pic = ({ src, cx, h, p = 1 }) => <Img src={staticFile(`${src}.png`)} style={{ position: 'absolute', left: cx, top: 892 - h, height: h, opacity: p, transform: `translateX(-50%) translateY(${(1 - p) * 24}px)` }} />;
const up = (p, y = 24) => ({ opacity: p, transform: `translateY(${(1 - p) * y}px)` });

/** 1장면의 지친 모습 (작은 회색 사진) */
const Before = ({ src, text, p }) => (
  <div style={{ position: 'absolute', left: 1500, top: 70, width: 330, background: '#fff', borderRadius: 20, padding: 14, boxShadow: '0 12px 34px rgba(60,30,60,.2)', opacity: p, transform: `rotate(3deg) scale(${0.9 + 0.1 * p})` }}>
    <div style={{ height: 210, borderRadius: 12, background: '#E9E6EC', overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
      <Img src={staticFile(`s1/${src}.png`)} style={{ height: 300, marginTop: 14, filter: 'grayscale(1)', opacity: 0.8 }} />
    </div>
    <div style={{ textAlign: 'center', marginTop: 10, color: C.sub }}>
      <div style={{ fontSize: 26, fontWeight: 700 }}>지금까지</div>
      <div style={{ fontSize: 32, fontWeight: 900, letterSpacing: -1, whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  </div>
);

/* ---------- 1. 생활지원사: 말하고 확인만 ---------- */
const Mic = () => <svg width="120" height="120" viewBox="0 0 120 120"><rect x="43" y="12" width="34" height="58" rx="17" fill="#fff" /><path d="M28 54 C28 96 92 96 92 54 M60 86 V106 M42 106 H78" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" /></svg>;
const Check = () => <svg width="120" height="120" viewBox="0 0 120 120"><path d="M26 62 L52 88 L96 34" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Step = ({ icon, text, color, p }) => (
  <div style={{ textAlign: 'center', ...up(p, 40) }}>
    <div style={{ width: 220, height: 220, borderRadius: '50%', background: color, display: 'grid', placeItems: 'center', margin: '0 auto' }}>{icon}</div>
    <div style={{ fontSize: 84, fontWeight: 900, letterSpacing: -4, marginTop: 18, color }}>{text}</div>
  </div>
);
const Worker = ({ t, d }) => {
  const a = d * 0.46, b = d * 0.62;
  return (
    <>
      <Back x={22} color="#FFE9D6" />
      <Pic src="char/worker_4" cx={430} h={800} />
      <div style={{ position: 'absolute', left: 790, top: 120 }}>
        <div style={{ fontSize: 50, fontWeight: 800, color: C.cg }}>생활지원사</div>
        <div style={{ fontSize: 92, fontWeight: 900, letterSpacing: -5 }}>방문을 마치면</div>
      </div>
      <Before src="desk" text="집에서도 기록" p={ease(t, 0, 8)} />
      <div style={{ position: 'absolute', left: 800, top: 470, display: 'flex', alignItems: 'flex-start', gap: 60 }}>
        <Step icon={<Mic />} text="말하고" color={C.cg} p={ease(t, a, a + 8)} />
        <div style={{ fontSize: 110, fontWeight: 900, color: C.sub, marginTop: 34, opacity: ease(t, b, b + 6) }}>→</div>
        <Step icon={<Check />} text="확인만" color={C.green} p={ease(t, b, b + 8)} />
      </div>
      <AiTime x={955} y={380} p={ease(t, b, b + 8)} />
      <AiNote x={804} y={826} p={ease(t, b + 4, b + 12)} />
      <Source label="참고">우리 서비스를 쓸 때의 흐름이에요 · 긴급한 일은 지금처럼 전화로 먼저 알려요</Source>
    </>
  );
};

/* ---------- 2. 전담복지사: 적는 횟수 2번 → 1번 ---------- */
const Manager = ({ t, d }) => {
  const b = d * 0.3, c = d * 0.58;
  return (
    <>
      <Back x={22} color="#EEE3F6" />
      <Pic src="char/manager_3" cx={420} h={810} />
      <div style={{ position: 'absolute', left: 790, top: 120 }}>
        <div style={{ fontSize: 50, fontWeight: 800, color: C.sw }}>두 사람이</div>
        <div style={{ fontSize: 92, fontWeight: 900, letterSpacing: -5 }}>같은 내용 적기</div>
      </div>
      <Before src="sw3" text="듣고 또 적기" p={ease(t, 0, 8)} />
      <div style={{ position: 'absolute', left: 790, top: 430, display: 'flex', alignItems: 'baseline', gap: 46, fontWeight: 900, letterSpacing: -6, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 120, color: '#A79FB0', ...up(ease(t, 2, 10)) }}>2번</div>
        <div style={{ fontSize: 110, color: C.sub, opacity: ease(t, b, b + 6) }}>→</div>
        <div style={{ fontSize: 220, lineHeight: 1, color: C.sw, ...up(ease(t, b, b + 8)) }}>1번</div>
      </div>
      <div style={{ position: 'absolute', left: 790, top: 735, background: C.sw, color: '#fff', fontSize: 56, fontWeight: 900, letterSpacing: -2, padding: '20px 44px', borderRadius: 26, whiteSpace: 'nowrap', ...up(ease(t, c, c + 8)) }}>쌓인 변화를 근거와 함께 봐요</div>
      <Source>적는 횟수는 인터뷰 답(대구의 한 수행기관)과 우리 서비스 흐름을 비교했어요 · 정부 시스템 입력은 그대로예요</Source>
    </>
  );
};

/* ---------- 2-나. 기록이 오가는 시간 (해나 모의 측정, 발표내용/검증근거/시간재기_결과_해나.md) ---------- */
// 가상 메모 3건 합. 지금 = ① 기록 242.3 + ② 전화 61.6 + ③ 다시 적기 171.1 = 475.0초 / 아우리 = 165.0 + 긴급 전화 21.6 = 186.6초
const TIME = { now: [[242.3, C.cg, '① 기록'], [61.6, '#F0A36E', '② 전화'], [171.1, C.sw, '③ 다시 적기']], auri: [[165.0, C.green, '말하고 확인'], [21.6, '#F0A36E', '']] };
const FULL = 1000 / 475.0; // 1초 = 몇 px
const Bar = ({ y, label, parts, total, p, q }) => {
  let x = 0; const all = parts.reduce((n, [v]) => n + v * FULL, 0); // 막대 끝까지 p에 맞춰 자라요
  return (
    <div style={{ position: 'absolute', left: 790, top: y }}>
      <div style={{ fontSize: 44, fontWeight: 900, letterSpacing: -2, marginBottom: 12, display: 'flex', gap: 20, alignItems: 'baseline', whiteSpace: 'nowrap' }}>{label}<span style={{ fontSize: 56, opacity: q }}>{total}</span></div>
      <div style={{ position: 'relative', height: 84, width: 1000 }}>
        {parts.map(([v, c, t], k) => { const w = v * FULL, l = x; x += w; const shown = Math.min(w, p * all - l); if (shown <= 0) return null;
          return <div key={k} style={{ position: 'absolute', left: l, width: shown, top: 0, height: 84, background: c, borderRadius: k === 0 ? '18px 0 0 18px' : k === parts.length - 1 ? '0 18px 18px 0' : 0, overflow: 'hidden', color: '#fff', fontSize: 32, fontWeight: 800, display: 'flex', alignItems: 'center', paddingLeft: 18, whiteSpace: 'nowrap' }}>{w > 120 && t}</div>; })}
      </div>
    </div>
  );
};
const Manager2 = ({ t, d }) => {
  const a = ease(t, 2, 24), b = ease(t, d * 0.34, d * 0.34 + 14), c = d * 0.62;
  return (
    <>
      <Back x={22} color="#EEE3F6" />
      <Pic src="char/manager_3" cx={420} h={810} />
      <div style={{ position: 'absolute', left: 790, top: 96 }}>
        <div style={{ fontSize: 46, fontWeight: 800, color: C.sw }}>기록이 오가는 시간</div>
        <div style={{ fontSize: 30, fontWeight: 700, color: C.sub, marginTop: 6 }}>가상 메모 3건 · 팀 모의 측정</div>
      </div>
      <Before src="sw3" text="듣고 또 적기" p={ease(t, 0, 8)} />
      <Bar y={330} label="지금" total="7분 55초" parts={TIME.now} p={a} q={ease(t, 18, 26)} />
      <Bar y={555} label={<span style={{ color: C.green }}>아우리</span>} total={<span style={{ color: C.green }}>3분 7초</span>} parts={TIME.auri} p={b} q={ease(t, d * 0.34 + 10, d * 0.34 + 18)} />
      <div style={{ position: 'absolute', left: 790, top: 770, background: C.sw, color: '#fff', fontSize: 50, fontWeight: 900, letterSpacing: -2, padding: '18px 40px', borderRadius: 26, whiteSpace: 'nowrap', ...up(ease(t, c, c + 8)) }}>같은 내용을 다시 적지 않아요</div>
      <Source>해나 1명이 가상 메모 3건으로 잰 팀 모의 측정이에요 (2026-12-17) · 현장 시간이 아니에요 · 긴급한 일은 전화 포함</Source>
    </>
  );
};

/* ---------- 3. 더 일찍 알아차려, 먼저 챙겨요 ---------- */
const PTS = [[60, 60], [250, 120], [440, 200], [630, 300], [800, 390]];
const path = (a) => a.map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join(' ');
const Early = ({ t, d }) => {
  const line = ease(t, d * 0.04, d * 0.36), bell = ease(t, d * 0.36, d * 0.36 + 8), care = ease(t, d * 0.64, d * 0.64 + 8);
  return (
    <>
      <Back x={74} color="#E1F3EA" />
      <div style={{ position: 'absolute', left: 120, top: 90, fontSize: 92, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, whiteSpace: 'nowrap' }}>나빠지는 신호를<br /><span style={{ color: C.green }}>더 일찍</span></div>
      <svg width="880" height="460" viewBox="0 0 880 460" style={{ position: 'absolute', left: 110, top: 350, overflow: 'visible' }}>
        {/* 그대로 두면 이어졌을 길 (회색 점선) */}
        <path d={path(PTS.slice(2))} fill="none" stroke="#BDB5C6" strokeWidth="10" strokeDasharray="4 24" strokeLinecap="round" opacity={bell} />
        <path d={path(PTS.slice(0, 3))} pathLength="1" fill="none" stroke={C.red} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset={1 - line} />
        {PTS.slice(0, 3).map(([x, y], k) => <circle key={x} cx={x} cy={y} r="17" fill="#fff" stroke={C.red} strokeWidth="10" opacity={line > k * 0.48 ? 1 : 0} />)}
        <g opacity={bell} transform={`translate(440 200) scale(${0.6 + 0.4 * bell})`}>
          <circle r="62" fill={C.green} opacity=".22" /><circle r="44" fill={C.green} />
          <path d="M0 -24 V6" stroke="#fff" strokeWidth="10" strokeLinecap="round" /><circle cy="22" r="6" fill="#fff" />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 640, top: 462, fontSize: 48, fontWeight: 900, color: C.green, whiteSpace: 'nowrap', ...up(bell) }}>여기서 알아차려요</div>
      <div style={{ position: 'absolute', left: 120, top: 720, background: C.green, color: '#fff', fontSize: 62, fontWeight: 900, letterSpacing: -2, padding: '20px 48px', borderRadius: 26, whiteSpace: 'nowrap', ...up(care) }}>먼저 챙겨 드려요</div>
      <Pic src="s1/visit1" cx={1470} h={760} />
      <Source label="참고">우리가 기대하는 효과예요 · 그래프는 이해를 돕는 그림이에요 (잰 값이 아니에요)</Source>
    </>
  );
};

/* ---------- 4. 담당자가 바뀌어도 기록이 이어져요 ---------- */
const Card = ({ src, name, color, p, pos }) => (
  <div style={{ width: 850, opacity: p, transform: `translateY(${(1 - p) * 50}px)` }}>
    <div style={{ height: 590, borderRadius: 30, overflow: 'hidden', border: `8px solid ${color}`, boxSizing: 'border-box' }}>
      <Img src={staticFile(`char/${src}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos }} />
    </div>
    <div style={{ width: 'fit-content', margin: '-36px auto 0', position: 'relative', background: color, color: '#fff', fontSize: 42, fontWeight: 900, padding: '10px 40px', borderRadius: 99 }}>{name}</div>
  </div>
);
const Handover = ({ t, d }) => {
  const h = ease(t, 0, 8), k = ease(t, d * 0.1, d * 0.1 + 10);
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 46%, #fff 40%, #EBE1FC 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 56, textAlign: 'center', fontSize: 92, fontWeight: 900, letterSpacing: -5, ...up(h) }}>담당자가 바뀌어도, <span style={{ color: C.cg }}>기록은 이어져요</span></div>
      <div style={{ position: 'absolute', left: 85, top: 220, display: 'flex', gap: 50 }}>
        <Card src="handover_cg" name="생활지원사" color={C.cg} p={ease(t, 2, 12)} pos="30% 50%" />
        <Card src="handover_sw" name="전담복지사" color={C.sw} p={k} pos="50% 50%" />
      </div>
      <Source label="참고">우리가 기대하는 효과예요</Source>
    </>
  );
};

export default function S7({ lines }) {
  const { i, t } = useLine(lines);
  const Cut = [Worker, Manager2, Early, Handover][i]; // 예시: 시간 막대(Manager2). 예전 화면은 Manager
  return <Cut t={Math.max(0, t)} d={lines[i].to - lines[i].from} />;
}
