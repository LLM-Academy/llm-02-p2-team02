// 두 사람이 함께 쓰는 자막·색·글꼴·앱 화면 틀이에요. 해나만 고쳐요. 바꿀 것이 있으면 해나에게 말해요.
// 화면 1920×1080. 그림과 앱 화면은 위에서 900까지만 써요. 그 아래는 자막(920~1010)과 출처(1030~) 자리예요.
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';

export const FPS = 30;
export const SAFE_BOTTOM = 900;
export const C = { bg: '#FFFFFF', warm: '#FFF6EE', ink: '#231B2E', sub: '#6B6175', cg: '#E0641F', sw: '#7B4FB8', red: '#D2344C', green: '#2E9E6B', night: '#1E1B33' };
export const FONT = "'Pretendard','Malgun Gothic',sans-serif";

/** f가 a~b일 때 0→1로 부드럽게 */
export const ease = (f, a, b) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

/** 지금 읽는 문장 번호(i)와 그 문장이 시작된 뒤 지난 프레임(t). 문장에 맞춰 그림을 바꿀 때 써요 */
export const useLine = (lines) => {
  const f = useCurrentFrame();
  let i = 0;
  lines.forEach((l, k) => { if (f >= l.from) i = k; });
  return { f, i, t: f - lines[i].from };
};

export const Bg = ({ color = C.warm }) => <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, #fff 0%, ${color} 90%)` }} />;

/** 큰 글자. 한 화면에 하나만 써요 */
export const Title = ({ children, at = 0, color = C.ink, top = 60, size = 76 }) => {
  const f = useCurrentFrame(), p = ease(f, at, at + 10);
  return <div style={{ position: 'absolute', top, left: 0, right: 0, textAlign: 'center', fontSize: size, fontWeight: 900, letterSpacing: -2, color, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>{children}</div>;
};

/** 캐릭터 그림: <Char src="worker_1" x={200} h={640} /> · 발이 바닥(bottom)에 닿아요 */
export const Char = ({ src, x = 0, h = 600, bottom = 180, at = 0, style }) => {
  const f = useCurrentFrame(), p = ease(f, at, at + 10);
  return <Img src={staticFile(src.includes('.') ? src : `char/${src}.png`)} style={{ position: 'absolute', left: x, bottom, height: h, opacity: p, transform: `translateY(${(1 - p) * 20}px)`, ...style }} />;
};

/** 자막은 V3.jsx가 해설에 맞춰 저절로 넣어요. 장면 파일에서 부르지 않아요 */
export const Caption = ({ children }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 920, height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ background: 'rgba(30,24,42,.9)', color: '#fff', fontSize: 42, fontWeight: 700, padding: '14px 36px', borderRadius: 18, whiteSpace: 'nowrap' }}>{children}</div>
  </div>
);

/** 근거 출처 (자막 아래 작은 글씨). 출처가 아닌 안내 글은 label="참고" */
export const Source = ({ children, color = C.sub, label = '출처' }) => children ? <div style={{ position: 'absolute', top: 1030, left: 0, right: 0, textAlign: 'center', fontSize: 22, color }}>{label} · {children}</div> : null;

export const Chip = ({ children, color = C.cg, x = 80, y = 60 }) => <div style={{ position: 'absolute', left: x, top: y, background: color, color: '#fff', fontSize: 30, fontWeight: 800, padding: '10px 26px', borderRadius: 99 }}>{children}</div>;

/** 앱 녹화를 보여 주는 틀.
 *  kind  "phone"(녹화 430×900) | "monitor"(녹화 1440×900)
 *  src   "rec/v3_s3_cg.mp4" (public 폴더 기준). 없으면 빈 자리로 보여요
 *  clips [{ at: 장면 프레임, from: 녹화 초, rate: 빠르기 }] 녹화에서 쓸 부분. 다음 clip이 시작하면 앞 clip은 사라져요
 *  boxes [{ from, to, x, y, w, h, label }] from·to는 장면 프레임, 위치는 녹화 화면의 픽셀. 그 창이 떠 있는 동안만 적어요
 *  zoom  [{ from, to, x, y, scale }] 그동안 (x, y)를 가운데로 크게 봐요 */
export const AppFrame = ({ kind = 'monitor', src, clips = [{ at: 0, from: 0, rate: 1 }], boxes = [], zoom = [], x, y = 40, h = 840, color }) => {
  const f = useCurrentFrame();
  const [vw, vh] = kind === 'phone' ? [430, 900] : [1440, 900];
  const k = h / vh, w = vw * k, left = x ?? (1920 - w) / 2, main = color ?? (kind === 'phone' ? C.cg : C.sw);
  let s = 1, cx = vw / 2, cy = vh / 2;
  for (const z of zoom) {
    const a = ease(f, z.from, z.from + 12) * (1 - ease(f, z.to - 12, z.to));
    if (a > 0) { s = 1 + (z.scale - 1) * a; cx = z.x; cy = z.y; }
  }
  const lim = (v, size) => Math.min(0, Math.max(size - size * s, size / 2 - v * s));
  return (
    <div style={{ position: 'absolute', left, top: y, width: w, height: h, borderRadius: kind === 'phone' ? 44 : 18, overflow: 'hidden', border: '10px solid #1B1626', boxShadow: '0 24px 60px rgba(50,30,70,.25)', background: '#fff', boxSizing: 'content-box', marginLeft: -10, marginTop: -10 }}>
      <div style={{ width: vw, height: vh, transformOrigin: '0 0', transform: `scale(${k}) translate(${lim(cx, vw)}px, ${lim(cy, vh)}px) scale(${s})`, position: 'relative' }}>
        {src ? clips.map((c, n) => {
          const end = clips[n + 1]?.at;
          return <Sequence key={n} from={c.at} durationInFrames={end ? end - c.at : undefined} layout="none">
            <OffthreadVideo src={staticFile(src)} startFrom={Math.round(c.from * FPS)} playbackRate={c.rate ?? 1} muted style={{ position: 'absolute', inset: 0, width: vw, height: vh }} />
          </Sequence>;
        }) : <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: kind === 'phone' ? 26 : 44, color: C.sub, background: '#F3EFF8' }}>앱 녹화<br />넣을 자리</div>}
        {boxes.filter((b) => f >= b.from && f < b.to).map((b, n) => (
          <div key={n} style={{ position: 'absolute', left: b.x - 6, top: b.y - 6, width: b.w + 12, height: b.h + 12, border: `5px solid ${main}`, borderRadius: 14, boxSizing: 'border-box', boxShadow: '0 0 0 3000px rgba(30,20,45,.32)' }}>
            {b.label && <div style={{ position: 'absolute', left: -5, [b.y > 60 ? 'bottom' : 'top']: '100%', margin: '6px 0', background: main, color: '#fff', fontSize: 24, fontWeight: 800, padding: '6px 14px', borderRadius: 10, whiteSpace: 'nowrap' }}>{b.label}</div>}
          </div>))}
      </div>
    </div>
  );
};

/** 아직 만들지 않은 장면 표시. 장면을 만들면 지워요 */
export const Todo = ({ n, who, name, list }) => (
  <div style={{ position: 'absolute', top: 190, left: 1060, width: 740, border: `4px dashed ${C.sub}`, borderRadius: 24, padding: '30px 40px', fontSize: 34, lineHeight: 1.6, color: C.ink, background: 'rgba(255,255,255,.8)' }}>
    <b>{n}장면 · {name}</b><div style={{ color: C.sub, fontSize: 28 }}>만드는 사람: {who}</div>
    <ul style={{ margin: '14px 0 0', paddingLeft: 34 }}>{list.map((x) => <li key={x}>{x}</li>)}</ul>
  </div>
);

/** AI 정리 시간 (재훈 측정 2026-12-17, 발표내용/검증근거/시간측정_결과.md). 숫자와 문구를 바꾸지 않아요.
 *  배포된 사이트에서 [메모 완료]를 누른 뒤 AI 답이 올 때까지만 잰 값이에요. 가운데값 3.1초 (2.6~3.5초, 가상 메모 3건) */
const Watch = ({ c }) => <svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="26" r="16" fill="none" stroke={c} strokeWidth="5" /><path d="M23 26 V16 M18 5 H28" stroke={c} strokeWidth="5" strokeLinecap="round" /></svg>;
export const AiTime = ({ x, y, p, color = C.sw }) => <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 14, background: '#fff', border: `5px solid ${color}`, color, fontSize: 46, fontWeight: 900, letterSpacing: -1.5, padding: '10px 34px 10px 24px', borderRadius: 99, whiteSpace: 'nowrap', boxShadow: '0 14px 34px rgba(70,40,130,.18)', opacity: p, transform: `scale(${0.85 + 0.15 * p})` }}><Watch c={color} />AI 정리 약 3초</div>;
export const AiNote = ({ x, y, p, size = 24 }) => <div style={{ position: 'absolute', left: x, top: y, fontSize: size, fontWeight: 600, lineHeight: 1.4, color: C.sub, whiteSpace: 'nowrap', opacity: p }}>팀 모의 측정, 가상 메모 3건, AI 정리 시간만 잰 값이에요.<br />사람이 기록한 시간이나 현장 시간이 아니에요.</div>;
