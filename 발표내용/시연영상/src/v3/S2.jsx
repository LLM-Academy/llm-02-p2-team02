// 2장면 · 오늘, 배끝분 어르신 · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 움직임 시각은 "문장 길이의 몇 %"로 적어서, 음성이 바뀌어도 저절로 맞아요.
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, Source, ease, useLine } from './공통.jsx';

// 초는 1배 기준이에요. 끝은 밥그릇 네 개를 읽을 시간이에요
export const timing = { lead: 0.3, gaps: [0.2], tail: 1.8 };

// 캐릭터 그림 둘레가 하얘서, 그림 뒤는 하얗게 둬요
const Back = ({ x }) => <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}% 50%, #fff 38%, #EBE1FC 100%)` }} />; // 서비스 소개와 같은 연보라
const Pic = ({ src, cx, h, dx = 0 }) => <Img src={staticFile(`char/${src}.png`)} style={{ position: 'absolute', left: cx, top: 892 - h, height: h, transform: `translateX(-50%) translateX(${dx}px)` }} />;

/* ---------- 1. 오늘 다녀왔어요 ---------- */
const Today = ({ t, d }) => {
  const name = ease(t, d * 0.28, d * 0.28 + 8), info = ease(t, d * 0.5, d * 0.5 + 8);
  return (
    <>
      <Back x={68} color="#FFE9D6" />
      {/* 두 사람이 처음부터 함께 있고, 천천히 밝아져요 (옆에서 튀어나오면 무서워 보여요) */}
      <AbsoluteFill style={{ opacity: 0.15 + 0.85 * ease(t, 0, 16) }}><Pic src="bae_4" cx={1070} h={730} /><Pic src="worker_1" cx={1560} h={790} /></AbsoluteFill>
      <div style={{ position: 'absolute', left: 130, top: 210 }}>
        <div style={{ display: 'inline-block', background: C.cg, color: '#fff', fontSize: 44, fontWeight: 800, padding: '10px 32px', borderRadius: 99 }}>오늘 방문</div>
        <div style={{ opacity: name, transform: `translateY(${(1 - name) * 24}px)`, marginTop: 30, lineHeight: 1.16 }}>
          <div style={{ fontSize: 148, fontWeight: 900, letterSpacing: -6 }}>배끝분</div>
          <div style={{ fontSize: 84, fontWeight: 900, letterSpacing: -3 }}>어르신</div>
        </div>
        <div style={{ opacity: info, marginTop: 26, fontSize: 50, fontWeight: 800, color: C.sub }}>83세 · 혼자 사세요</div>
      </div>
      <Source>팀이 만든 가상 데이터 (실제 인물이 아니에요)</Source>
    </>
  );
};

/* ---------- 2. 식사량이 줄고 있어요 ---------- */
// 주마다 가장 최근 방문: 평소와 비슷 → 서너 숟갈 남김 → 거의 그대로 → 거의 안 드심 (가상 방문기록 E-001)
const WEEKS = [['3주 전', 0.92, false], ['2주 전', 0.66, true], ['지난주', 0.36, true], ['이번 주', 0.14, true]];
const Bowl = ({ id, level, bad, p }) => {
  const y = 34 + (1 - level * p) * 112; // 밥이 담긴 높이
  return (
    <svg width="216" height="176" viewBox="0 0 216 176">
      <defs><clipPath id={id}><path d="M12 34 H204 C202 104 168 148 108 148 C48 148 14 104 12 34 Z" /></clipPath></defs>
      <path d="M12 34 H204 C202 104 168 148 108 148 C48 148 14 104 12 34 Z" fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <rect x="0" y={y} width="216" height="160" fill={bad ? '#F3A6A0' : '#F7C98B'} />
        </g>
      {/* 봉긋한 밥. 적을수록 작아져요 */}
      <ellipse cx="108" cy={y + 2} rx={26 + 62 * Math.sqrt(level * p)} ry={8 + 18 * level * p} fill={bad ? '#F3A6A0' : '#F7C98B'} />
      {[-42, -16, 12, 38].map((x, k) => <ellipse key={x} cx={108 + x * Math.sqrt(level * p)} cy={y - (k % 2 ? 9 : 3) * level} rx="9" ry="4.5" fill="#fff" opacity=".6" />)}
      <path d="M12 34 H204 C202 104 168 148 108 148 C48 148 14 104 12 34 Z" fill="none" stroke={bad ? C.red : '#B98B52'} strokeWidth="8" strokeLinejoin="round" />
      <rect x="74" y="148" width="68" height="16" rx="6" fill={bad ? C.red : '#B98B52'} />
    </svg>
  );
};
const Meals = ({ t, d }) => {
  const head = ease(t, 0, 6), sum = ease(t, d * 0.84, d * 0.84 + 8);
  return (
    <>
      <Back x={24} color="#FBE6E4" />
      <Pic src="bae_2" cx={460} h={800} />
      <div style={{ position: 'absolute', left: 850, top: 120, width: 980, opacity: head, transform: `translateY(${(1 - head) * 24}px)`, fontSize: 100, fontWeight: 900, letterSpacing: -5, whiteSpace: 'nowrap' }}>식사량이 <span style={{ color: C.red }}>줄고 있어요</span></div>
      <div style={{ position: 'absolute', left: 850, top: 330, width: 980, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', justifyItems: 'center' }}>
        {WEEKS.map(([w, level, bad], k) => {
          const s = d * (0.16 + k * 0.16), p = ease(t, s, s + 8);
          return (
            <div key={w} style={{ textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
              <Bowl id={`s2b${k}`} level={level} bad={bad} p={p} />
              <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6, color: k === 3 ? C.red : C.ink }}>{w}</div>
              <div style={{ fontSize: 34, fontWeight: 800, height: 44, color: C.red }}>{bad ? '▼ 나빠짐' : ''}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 850, top: 690, width: 980, textAlign: 'center', opacity: sum, transform: `scale(${0.92 + 0.08 * sum})` }}>
        <div style={{ display: 'inline-block', background: C.red, color: '#fff', fontSize: 62, fontWeight: 900, letterSpacing: -2, padding: '20px 54px', borderRadius: 26 }}>최근 4주 중 3주 나빠졌어요</div>
      </div>
      <Source>팀이 만든 가상 방문 기록 · 밥그릇은 흐름을 보여 주는 그림이에요 (양을 잰 값이 아니에요)</Source>
    </>
  );
};

export default function S2({ lines }) {
  const { i, t } = useLine(lines);
  const Cut = [Today, Meals][i];
  return <Cut t={Math.max(0, t)} d={lines[i].to - lines[i].from} />;
}
