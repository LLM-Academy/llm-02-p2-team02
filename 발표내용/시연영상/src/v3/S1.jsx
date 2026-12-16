// 1장면 · 문제 상황 (As-is) · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 그림은 참고그림/1장면 3장을 컷별로 오린 것이에요 (public/s1/).
// 움직임 시각은 "문장 길이의 몇 %"로 적어서, 클로바 음성으로 바꿔도 저절로 맞아요.
import React from 'react';
import { AbsoluteFill, Img, staticFile, interpolate } from 'remotion';
import { Bg, C, Source, ease, useLine } from './공통.jsx';

// 2번(차 안·밤) 뒤는 가장 힘든 장면이라 조금 더 머물러요. 끝에는 240명을 조용히 보여 줘요
export const timing = { lead: 0.3, gaps: [0.15, 0.2, 0.9, 0.3], tail: 1.2 };

const FLOOR = 884; // 발이 닿는 높이. 900 아래는 자막 자리예요
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

/** 발을 바닥에 맞춘 그림. cx는 그림 가운데 */
const Pic = ({ src, cx, h, p = 1, dx = 0, scale = 1, style }) => (
  <div style={{ position: 'absolute', left: cx, top: FLOOR - h, height: h, opacity: p, transform: `translateX(-50%) translateX(${dx}px) scale(${scale})`, transformOrigin: '50% 100%', ...style }}>
    <Img src={staticFile(`s1/${src}.png`)} style={{ height: '100%', display: 'block' }} />
  </div>
);
const Shadow = ({ cx, w, o = 0.16 }) => <div style={{ position: 'absolute', left: cx - w / 2, top: FLOOR - 20, width: w, height: 32, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(40,20,30,${o}), transparent)` }} />;

/* ---------- 1. 하루 5시간, 평균 4집 ---------- */
const House = ({ p }) => (
  <svg width="140" height="132" viewBox="0 0 140 132" style={{ transform: `scale(${0.6 + 0.4 * p})`, opacity: 0.18 + 0.82 * p }}>
    <path d="M70 8 L132 62 H116 V124 H24 V62 H8 Z" fill={p > 0.02 ? C.cg : '#CFC6C9'} strokeLinejoin="round" />
    <rect x="56" y="78" width="28" height="46" rx="4" fill="#fff" />
  </svg>
);
const Visits = ({ t, d, s2, d2 }) => {
  // 첫 문장(d)은 5시간, 둘째 문장(s2에서 시작, 길이 d2)은 4집
  const a = d * 0.7, b = s2 + d2 * 0.5; // 첫 집 → 뛰기 → 다음 집
  const cut = t < a ? 0 : t < b ? 1 : 2;
  const inn = (s) => 1 - ease(t, s, s + 8); // 오른쪽에서 빠르게 들어와요
  const run = cut === 1;
  return (
    <>
      <Bg color={run ? '#FFE3CC' : C.warm} />
      {run && <div style={{ position: 'absolute', left: 820, top: 0, width: 1100, height: 900, overflow: 'hidden' }}>{Array.from({ length: 11 }, (_, k) => {
        const y = 130 + k * 68, w = 220 + ((k * 137) % 260);
        return <div key={k} style={{ position: 'absolute', top: y, left: 1160 - ((t * 78 + k * 397) % 1500), width: w, height: 9, borderRadius: 9, background: C.cg, opacity: 0.22 }} />;
      })}</div>}
      <div style={{ position: 'absolute', left: 130, top: 170 }}>
        <div style={{ fontSize: 46, fontWeight: 800, color: C.sub }}>생활지원사</div>
        <div style={{ fontSize: 124, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, opacity: ease(t, d * 0.3, d * 0.3 + 8) }}>하루 <span style={{ color: C.cg }}>5시간</span></div>
        <div style={{ marginTop: 26, opacity: ease(t, s2, s2 + 8) }}>
          <div style={{ fontSize: 46, fontWeight: 800, color: C.sub }}>대구의 한 생활지원사</div>
          <div style={{ fontSize: 124, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, opacity: ease(t, s2 + d2 * 0.4, s2 + d2 * 0.4 + 8) }}>평균 <span style={{ color: C.cg }}>4집</span></div>
          <div style={{ display: 'flex', gap: 14, marginTop: 22 }}>{[0, 1, 2, 3].map((k) => <House key={k} p={ease(t, s2 + d2 * (0.46 + k * 0.07), s2 + d2 * (0.46 + k * 0.07) + 6)} />)}</div>
        </div>
      </div>
      <Shadow cx={1370} w={run ? 520 : 700} />
      {cut === 0 && <Pic src="visit1" cx={1370} h={790} />}
      {run && <Pic src="walk" cx={1370} h={820} dx={inn(a) * 620 - (t - a) * 1.2} style={{ marginTop: -Math.abs(Math.sin((t - a) * 0.42)) * 16 }} />}
      {cut === 2 && <Pic src="visit2" cx={1370} h={775} dx={inn(b) * 620} />}
      <Source>하루 5시간: 2026 사업안내 87쪽 · 평균 4집: 대구의 한 생활지원사 이야기 (한국일보 2021-11-10 보도)</Source>
    </>
  );
};

/* ---------- 2. 차 안에서, 밤에 집에서도 기록 ---------- */
const Records = ({ t, d, all }) => {
  const c = d * 0.46, night = ease(t, c - 6, c + 12), home = t >= c;
  const slow = (a) => interpolate(t, [a, a + all], [0.95, 1.02], clamp); // 천천히 다가가요
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#DCE6EE 0%,#F3E7DC 78%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#0F0D20 0%,#1E1B33 70%,#2A2238 100%)', opacity: night }} />
      {!home && <>
        <Shadow cx={1290} w={760} o={0.28} />
        <Pic src="car" cx={1290} h={800} scale={slow(0)} />
        <Place t={t} at={4} small="점심시간엔" big="차 안에서" />
      </>}
      {home && <>
        {/* 스탠드 불빛만 남아요 */}
        <div style={{ position: 'absolute', left: 840, top: 20, width: 1080, height: 900, background: 'radial-gradient(closest-side at 62% 44%, rgba(255,196,110,.5), rgba(255,170,80,.16) 55%, transparent)', opacity: night }} />
        {/* 지친 얼굴 쪽으로 다가가요. 책상 아래는 어둠 속으로 흐려져서 자막을 가리지 않아요 */}
        <AbsoluteFill style={{ WebkitMaskImage: 'linear-gradient(#000 0, #000 770px, transparent 900px)', maskImage: 'linear-gradient(#000 0, #000 770px, transparent 900px)' }}>
          <Pic src="desk" cx={1310} h={800} p={ease(t, c, c + 10)} scale={interpolate(t, [c, all], [1.02, 1.28], clamp)} style={{ filter: 'brightness(.9)', transformOrigin: '50% 24%' }} />
        </AbsoluteFill>
        <Place t={t} at={c + 4} small="퇴근하고" big="집에서도" light />
      </>}
      <Source color={home ? '#B9B2CC' : C.sub}>대구의 한 수행기관 생활지원사 서면 인터뷰 (2026-12-09)</Source>
    </>
  );
};
const Place = ({ t, at, small, big, light }) => {
  const p = ease(t, at, at + 10);
  return (
    <div style={{ position: 'absolute', left: 130, top: 270, color: light ? '#fff' : C.ink, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
      <div style={{ fontSize: 58, fontWeight: 800, color: light ? '#FFC98A' : C.sub }}>{small}</div>
      <div style={{ fontSize: 136, fontWeight: 900, letterSpacing: -6, lineHeight: 1.2 }}>{big}</div>
      <div style={{ fontSize: 58, fontWeight: 800, marginTop: 10 }}>기록해요</div>
    </div>
  );
};

/* ---------- 3. 같은 내용을, 두 번 적어요 ---------- */
const SAME = '점심을 반쯤 남기셨어요'; // 보여 주기 위한 예시 문장 (가상)
const Row = ({ t, at, who, act, color, hot, typed = SAME }) => {
  const p = ease(t, at, at + 8);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 30, height: 158, padding: '0 38px', borderRadius: 28, background: '#fff', border: `5px solid ${hot ? C.red : 'transparent'}`, boxShadow: '0 12px 34px rgba(60,30,60,.13)', opacity: p, transform: `translateX(${(1 - p) * 70}px)` }}>
      <div style={{ width: 232, flexShrink: 0 }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: C.sub }}>{who}</div>
        <div style={{ fontSize: 44, fontWeight: 900, color, letterSpacing: -1 }}>{act}</div>
      </div>
      <div style={{ fontSize: 48, fontWeight: 800, letterSpacing: -2, whiteSpace: 'nowrap' }}>“{typed}”</div>
    </div>
  );
};
const Twice = ({ t, d }) => {
  const b = d * 0.5, c = d * 0.76;
  const n = Math.floor(interpolate(t, [b + 6, c + 6], [0, SAME.length], clamp));
  return (
    <>
      <Bg color="#F3EAF7" />
      <div style={{ position: 'absolute', left: 860, top: 84, fontSize: 84, fontWeight: 900, letterSpacing: -4, whiteSpace: 'nowrap' }}>같은 내용을, <span style={{ color: C.red }}>두 번</span> 적어요</div>
      <Shadow cx={460} w={680} />
      <Pic src={t < b ? 'sw1' : t < c ? 'sw2' : 'sw3'} cx={460} h={790} />
      <div style={{ position: 'absolute', left: 860, top: 262, width: 960, display: 'grid', gap: 36 }}>
        <Row t={t} at={2} who="생활지원사" act="적고" color={C.cg} />
        <Row t={t} at={d * 0.16} who="전화로" act="전하고" color={C.ink} />
        <Row t={t} at={b} who="전담복지사" act="또 적어요" color={C.red} hot typed={SAME.slice(0, n)} />
      </div>
      <Source>대구의 한 수행기관 전담복지사 서면 인터뷰 (2026-12-09) · 따옴표 속 문장은 예시예요</Source>
    </>
  );
};

/* ---------- 4. 전담복지사 한 명이 약 240명 ---------- */
const Elder = ({ o }) => <svg width="46" height="46" viewBox="0 0 46 46" style={{ opacity: o }}><circle cx="23" cy="14" r="10" fill={C.sw} /><path d="M4 44 C4 30 12 26 23 26 C34 26 42 30 42 44 Z" fill={C.sw} /></svg>;
const Many = ({ t, d }) => {
  const stop = d * 0.86; // "이백사십 명"에서 딱 멈춰요
  const n = Math.round(interpolate(t, [d * 0.12, stop], [1, 240], { ...clamp, easing: (x) => x * x }));
  const hit = t >= stop ? 1 + 0.1 * (1 - ease(t, stop, stop + 8)) : 1;
  return (
    <>
      <Bg color="#EDE4F3" />
      <Shadow cx={460} w={680} />
      <Pic src="sw3" cx={460} h={790} />
      <div style={{ position: 'absolute', left: 860, top: 52, width: 960, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2 }}>전담복지사 <span style={{ color: C.red }}>1명</span>이</div>
        <div style={{ fontSize: 124, fontWeight: 900, letterSpacing: -6, lineHeight: 1.2, color: C.red, transform: `scale(${hit})`, transformOrigin: '100% 80%' }}>{t >= stop ? '약 ' : ''}{n}명</div>
      </div>
      <div style={{ position: 'absolute', left: 860, top: 236, width: 960, display: 'grid', gridTemplateColumns: 'repeat(20, 48px)', rowGap: 8 }}>
        {Array.from({ length: 240 }, (_, k) => <Elder key={k} o={k < n ? 1 : 0.07} />)}
      </div>
      <Source>2026 사업안내 76·78쪽 · 생활지원사 평균 16명 × 어르신 평균 15명 (직접 계산)</Source>
    </>
  );
};

export default function S1({ lines, frames }) {
  const { f, i, t } = useLine(lines);
  if (i < 2) return <Visits t={Math.max(0, f - lines[0].from)} d={lines[0].to - lines[0].from} s2={lines[1].from - lines[0].from} d2={lines[1].to - lines[1].from} />;
  const d = lines[i].to - lines[i].from;
  const all = (lines[i + 1]?.from ?? frames) - lines[i].from;
  const Cut = [Records, Twice, Many][i - 2];
  return <Cut t={Math.max(0, t)} d={d} all={all} />;
}
