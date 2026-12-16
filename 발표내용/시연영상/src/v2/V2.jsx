import React from 'react';
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import tl from './timeline.json';

// ───────── 공통 ─────────
const C = { bg: '#FFF8F3', ink: '#2A2236', sub: '#7A6E80', orange: '#D9662A', purple: '#7B4FB8', red: '#C8344D', card: '#FFFFFF', line: '#EEDFD5' };
const FONT = "'Pretendard','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
const FPS = tl.fps;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ease = (f, a, b) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
const sec = (s) => Math.round(s * FPS);
const lineAt = (scene, i) => sec(scene.lines[i].start - 0.2);

// 캐릭터 한 장: 나타났다가(at) 사라져요(out). 숨 쉬듯 살짝 움직여요.
const Char = ({ src, x, y, h, at = 0, out = 99999, from = 'up', bob = true, flip = false }) => {
  const f = useCurrentFrame();
  const o = ease(f, at, at + 12) * (1 - ease(f, out, out + 10));
  if (o <= 0) return null;
  const dy = from === 'up' ? (1 - ease(f, at, at + 14)) * 30 : 0;
  const dx = from === 'left' ? (1 - ease(f, at, at + 16)) * -80 : from === 'right' ? (1 - ease(f, at, at + 16)) * 80 : 0;
  const b = bob ? Math.sin((f - at) / 14) * 3 : 0;
  return (
    <Img src={staticFile(`char/${src}.png`)} style={{ position: 'absolute', left: x, top: y, height: h, opacity: o,
      transform: `translate(${dx}px, ${dy + b}px) ${flip ? 'scaleX(-1)' : ''}`, transformOrigin: 'bottom center' }} />
  );
};

const Chip = ({ children, color, style }) => (
  <div style={{ display: 'inline-block', background: color, color: '#fff', fontWeight: 800, fontSize: 30, padding: '10px 26px', borderRadius: 40, ...style }}>{children}</div>
);

const Bubble = ({ x, y, w, at, out = 99999, children, tail = 'left', border = C.orange }) => {
  const f = useCurrentFrame();
  const o = ease(f, at, at + 10) * (1 - ease(f, out, out + 8));
  if (o <= 0) return null;
  const s = 0.85 + 0.15 * ease(f, at, at + 12);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: o, transform: `scale(${s})`, transformOrigin: tail === 'left' ? 'bottom left' : 'bottom right',
      background: C.card, border: `4px solid ${border}`, borderRadius: 28, padding: '20px 26px', fontSize: 32, fontWeight: 700, color: C.ink, boxShadow: '0 10px 30px rgba(120,70,40,.12)' }}>
      {children}
    </div>
  );
};

const Source = ({ children, at }) => {
  const f = useCurrentFrame();
  if (!children) return null;
  return <div style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', top: 1080 - 52, fontSize: 24, color: C.sub, opacity: ease(f, at, at + 12) }}>출처 · {children}</div>;
};

// 해설 음성과 화면 아래 자막
const Voice = ({ scene }) => scene.lines.map((l, i) => (
  <Sequence key={i} from={sec(l.start)} durationInFrames={sec(l.dur + 0.4)}><Audio src={staticFile(l.audio)} /></Sequence>
));
const CAP = { s3_memo: { left: 640, right: 20 }, s4_arrive: { left: 560, right: 0 }, s5_urgent: { left: 560, right: 0 }, s6_link: { left: 0, right: 0 } };
const Caption = ({ scene }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const cur = scene.lines.find((l) => t >= l.start - 0.1 && t < l.start + l.dur + 0.35);
  if (!cur || scene.id === 's8_end') return null; // 8장면은 큰 글씨가 자막을 대신해요
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, ...(scene.id === 's5_urgent' && f < 84 ? {} : CAP[scene.id] || {}), bottom: 74, display: 'flex', justifyContent: 'center', opacity: ease(f, sec(cur.start - 0.1), sec(cur.start + 0.1)) }}>
      <div style={{ maxWidth: 1600, background: 'rgba(42,34,54,.86)', color: '#fff', fontSize: 40, fontWeight: 600, lineHeight: 1.35, padding: '14px 38px', borderRadius: 22, textAlign: 'center', wordBreak: 'keep-all' }}>{cur.text}</div>
    </div>
  );
};

const Bg = ({ children }) => (
  <AbsoluteFill style={{ background: `radial-gradient(1500px 900px at 50% 30%, #FFFFFF 0%, ${C.bg} 75%)`, fontFamily: FONT, color: C.ink, wordBreak: 'keep-all' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 760, height: 320, background: 'linear-gradient(#FAEFE7, #F6E8DE)' }} />
    {children}
  </AbsoluteFill>
);

// ───────── 장면 1. 지금 (As-is) ─────────
const S1 = ({ scene }) => {
  const f = useCurrentFrame();
  const A = lineAt(scene, 0), B = lineAt(scene, 1), L2 = lineAt(scene, 2), L3 = lineAt(scene, 3);
  const mid = L2 + sec(2.6);            // 관리자가 받아 적기 시작
  const wave = interpolate(f, [L2 + 10, L2 + 60], [0, 1], clamp);
  const head = f < B ? ['생활지원사의 하루', ''] : f < L2 ? ['방문이 끝나면, ', '기록이 시작돼요'] : f < L3 - 6 ? ['같은 내용을, ', '두 번 적어요'] : ['전담복지사 한 명이 챙기는 ', '어르신'];
  const hk = (t) => ease(f, t, t + 10);
  const hIn = f < B ? hk(4) : f < L2 ? hk(B) : f < L3 - 6 ? hk(L2) : hk(L3 - 6);
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 80, top: 56 }}>
        <Chip color="#5D5368">지금 · As-is</Chip>
        <div style={{ fontSize: 66, fontWeight: 900, marginTop: 18, letterSpacing: '-0.03em', opacity: hIn, transform: `translateY(${(1 - hIn) * 12}px)` }}>
          {head[0]}<span style={{ color: C.orange }}>{head[1]}</span>
        </div>
      </div>

      {/* 0) 하루 5시간 · 평균 4집 */}
      <Char src="worker_1" x={260} y={300} h={500} at={6} out={L2 - 6} />
      {f < B + 10 && (
        <div style={{ position: 'absolute', left: 820, top: 250, opacity: hk(A + 10) * (1 - ease(f, B - 6, B + 4)) }}>
          <div style={{ display: 'flex', gap: 26 }}>
            {[0, 1, 2, 3].map((i) => {
              const k = ease(f, A + 22 + i * 9, A + 32 + i * 9);
              return <div key={i} style={{ width: 170, height: 170, borderRadius: 30, background: C.card, boxShadow: '0 14px 30px rgba(90,50,30,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 92, opacity: k, transform: `translateY(${(1 - k) * 26}px)` }}>🏠</div>;
            })}
          </div>
          <div style={{ display: 'flex', gap: 60, marginTop: 40, alignItems: 'baseline' }}>
            <div><span style={{ fontSize: 120, fontWeight: 900, color: C.orange }}>5</span><span style={{ fontSize: 44, fontWeight: 800 }}>시간</span><div style={{ fontSize: 28, color: C.sub, fontWeight: 700 }}>하루 근무</div></div>
            <div><span style={{ fontSize: 44, fontWeight: 800 }}>평균 </span><span style={{ fontSize: 120, fontWeight: 900, color: C.orange }}>4</span><span style={{ fontSize: 44, fontWeight: 800 }}>집</span><div style={{ fontSize: 28, color: C.sub, fontWeight: 700 }}>하루 방문 (대구, 보도)</div></div>
          </div>
        </div>
      )}

      {/* 1) 어르신 댁 방문 → 기록 */}
      <Char src="bae_1" x={-60} y={330} h={470} at={B} out={L2 - 6} from="left" />
      <Bubble x={900} y={300} w={560} at={B + sec(0.8)} out={L2 - 6}>
        ☑ 항목을 체크하고<br />⌨️ 업무일지는 직접 타이핑
      </Bubble>

      {/* 3) 전화로 다시 전하고 → 다시 받아 적기 */}
      <Char src="worker_3" x={230} y={320} h={470} at={L2} out={L3 - 6} from="left" />
      <Char src="manager_1" x={1240} y={330} h={450} at={L2 + 6} out={mid + sec(2.2)} from="right" />
      <Char src="manager_2" x={1190} y={330} h={450} at={mid + sec(2.2)} out={L3 - 6} bob={false} />
      {f >= L2 && f < L3 && (
        <svg style={{ position: 'absolute', left: 590, top: 300, overflow: 'visible', opacity: 1 - ease(f, L3 - 8, L3) }} width="680" height="240" viewBox="0 0 680 240">
          <path d="M40 160 Q340 90 640 160" fill="none" stroke={C.orange} strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" opacity={ease(f, L2 + 6, L2 + 16)} />
          <text x={40 + 600 * wave} y={178 - 50 * Math.sin(Math.PI * wave)} fontSize="54" textAnchor="middle" opacity={wave > 0 && wave < 1 ? 1 : 0}>📞</text>
        </svg>
      )}
      <Bubble x={1270} y={180} w={470} at={mid} out={L3 - 6} tail="right" border={C.purple}>
        들은 내용을 그대로<br />다시 기록해요 ✍️
      </Bubble>
      {f >= mid + sec(2.4) && f < L3 && (
        <div style={{ position: 'absolute', left: 700, top: 600, opacity: ease(f, mid + sec(2.4), mid + sec(2.8)) * (1 - ease(f, L3 - 8, L3)) }}>
          <Chip color={C.red} style={{ fontSize: 34 }}>같은 내용 · 두 번 기록</Chip>
        </div>
      )}

      {/* 4) 전담복지사 1명 → 어르신 약 240명 */}
      <Char src="manager_3" x={200} y={290} h={540} at={L3} from="left" />
      {f >= L3 - 4 && (
        <div style={{ position: 'absolute', left: 720, top: 255, opacity: hk(L3) }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(24, 30px)', gap: 7 }}>
            {Array.from({ length: 240 }, (_, i) => {
              const k = ease(f, L3 + 6 + i * 0.22, L3 + 10 + i * 0.22);
              return <div key={i} style={{ width: 30, height: 30, borderRadius: 15, background: i % 15 === 0 ? C.purple : '#E7DAF3', opacity: k, transform: `scale(${0.4 + 0.6 * k})` }} />;
            })}
          </div>
          <div style={{ marginTop: 26, display: 'flex', alignItems: 'baseline', gap: 20, opacity: hk(L3 + 30) }}>
            <span style={{ fontSize: 52, fontWeight: 800 }}>약</span><span style={{ fontSize: 150, fontWeight: 900, color: C.purple, lineHeight: 1 }}>240</span><span style={{ fontSize: 52, fontWeight: 800 }}>명</span>
            <span style={{ fontSize: 30, color: C.sub, fontWeight: 700, marginLeft: 24 }}>생활지원사 평균 16명 × 어르신 평균 15명</span>
          </div>
        </div>
      )}

      <Source at={A + 20}>
        {f < B ? '하루 5시간: 사업안내 87·99쪽 · 평균 4집: 한국일보 2021-11-10 보도(오래된 자료)'
          : f < L2 ? ''
          : f < L3 ? '대구 기관 A 전담사회복지사 서면 인터뷰 (2026-12-09) · 12곳 연락, 3곳 응답'
          : '사업안내 76·78쪽 · 16 × 15 = 240 (직접 계산) · 수성구 약 241명 (수성구의회 검토보고서)'}
      </Source>
    </Bg>
  );
};

// ───────── 장면 2. 오늘 상황 (배끝분 어르신) ─────────
// 밥그릇 하나: fill(0~1)만큼 밥이 차 있어요
const Bowl = ({ fill, label, at, warn }) => {
  const f = useCurrentFrame();
  const o = ease(f, at, at + 10), lv = fill * o;
  return (
    <div style={{ textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 20}px)` }}>
      <svg width="170" height="130" viewBox="0 0 170 130">
        {/* 밥: 양만큼 봉긋하게 */}
        <ellipse cx="85" cy="62" rx={66} ry={Math.max(2, 44 * lv)} fill="#FFFFFF" stroke="#E8DCC8" strokeWidth="2" />
        {lv > 0.3 && <g fill="#F2EADB">{[[60, 50], [85, 42], [108, 52], [72, 58], [98, 60]].map(([x, y], i) => <ellipse key={i} cx={x} cy={62 - (62 - y) * lv} rx="5" ry="3" />)}</g>}
        {/* 그릇 */}
        <path d="M14 62 Q85 150 156 62 Z" fill="#D7AE84" />
        <path d="M14 62 Q85 150 156 62" fill="none" stroke="#B88A5E" strokeWidth="4" />
        <rect x="62" y="112" width="46" height="10" rx="4" fill="#B88A5E" />
      </svg>
      <div style={{ fontSize: 26, fontWeight: 700, color: warn ? C.red : C.sub, marginTop: 4 }}>{label}</div>
    </div>
  );
};

const S2 = ({ scene }) => {
  const f = useCurrentFrame();
  const L1 = lineAt(scene, 1);
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 80, top: 60 }}>
        <Chip color={C.purple}>오늘</Chip>
        <div style={{ fontSize: 58, fontWeight: 800, marginTop: 18, letterSpacing: '-0.02em', opacity: ease(f, 4, 18) }}>
          배끝분 어르신 <span style={{ fontSize: 36, fontWeight: 600, color: C.sub }}>83세 · 달서구 성당동 · 가상 인물</span>
        </div>
      </div>

      {/* 1) 방문 */}
      <Char src="bae_1" x={300} y={330} h={470} at={6} out={L1 - 4} />
      <Char src="worker_1" x={860} y={330} h={460} at={14} out={L1 - 4} from="right" />

      {/* 2) 식사량이 줄어요 */}
      <Char src="bae_2" x={170} y={330} h={460} at={L1} bob={false} />
      {f >= L1 && (
        <div style={{ position: 'absolute', left: 760, top: 300, background: C.card, borderRadius: 30, padding: '30px 40px 26px', boxShadow: '0 14px 40px rgba(120,70,40,.10)', border: `2px solid ${C.line}`, opacity: ease(f, L1, L1 + 10) }}>
          <div style={{ fontSize: 32, fontWeight: 800, marginBottom: 14 }}>식사량 · 최근 4주</div>
          <div style={{ display: 'flex', gap: 22, alignItems: 'flex-end' }}>
            <Bowl fill={0.95} label="4주 전" at={L1 + 6} />
            <Bowl fill={0.7} label="3주 전" at={L1 + 14} />
            <Bowl fill={0.45} label="2주 전" at={L1 + 22} />
            <Bowl fill={0.2} label="이번 주" at={L1 + 30} warn />
          </div>
          <div style={{ fontSize: 26, color: C.red, fontWeight: 700, marginTop: 14, opacity: ease(f, L1 + 40, L1 + 52) }}>▼ 4주 연속 줄었어요</div>
        </div>
      )}
      <Source at={L1 + 30}>가상 어르신의 더미 기록 (달서구 더미데이터 E-001)</Source>
    </Bg>
  );
};

// ───────── 앱 화면 장면 공통 ─────────
// 장면 시각(초) → 녹화 시각(초). 문장마다 녹화의 한 구간을 정해진 속도로 틀어요.
const recAt = (scene, t) => {
  const L = scene.lines; let i = 0;
  for (let j = 0; j < L.length; j++) if (t >= L[j].slot) i = j;
  const l = L[i];
  return l.seg[0] + (t - l.slot) * l.rate;
};
// 화면 속 녹화: 첫 문장 앞부분(빈 화면)도 녹화로 채워요
// 녹화 시각은 언제나 recAt과 같아야 박스가 맞아요. 녹화 앞보다 이르면 첫 장면에서 멈춰 기다려요.
const Rec = ({ scene, src, w, h }) => {
  const st = { width: w, height: h, position: 'absolute', left: 0, top: 0 };
  const l0 = scene.lines[0], pre = l0.seg[0] - l0.slot * l0.rate; // 0초 때의 녹화 시각
  const wait = pre < 0 ? Math.round(-pre / l0.rate * FPS) : 0;     // 녹화 0초까지 기다릴 프레임
  return (
    <>
      {wait > 0 && (
        <Sequence from={0} durationInFrames={wait} layout="none">
          <Freeze frame={0}><OffthreadVideo src={staticFile(src)} muted style={st} /></Freeze>
        </Sequence>
      )}
      {scene.lines.map((l, i) => (
        <Sequence key={i} from={i ? sec(l.slot) : wait} durationInFrames={sec(l.slotDur) + (i ? 0 : sec(l.slot) - wait) + (i === scene.lines.length - 1 ? sec(3) : 0)} layout="none">
          <OffthreadVideo src={staticFile(src)} startFrom={sec(i ? l.seg[0] : Math.max(0, pre))} playbackRate={l.rate} muted style={st} />
        </Sequence>
      ))}
    </>
  );
};
// 튜토리얼처럼: 쓰는 곳만 밝게, 둘레는 어둡게, 이름표를 붙여요
const Spot = ({ scene, pg, sc, W, H }) => {
  const f = useCurrentFrame();
  const r = recAt(scene, f / FPS);
  const sp = scene.spots || [];
  let k = -1;
  for (let j = 0; j < sp.length; j++) { if (sp[j].t <= r) k = j; else break; }
  if (k < 0 || !sp[k].box || sp[k].pg !== pg) return null;
  const cur = sp[k], lab = cur.label;
  let s0 = k; while (s0 > 0 && sp[s0 - 1].label === lab && sp[s0 - 1].pg === pg) s0--;
  let s1 = k; while (s1 < sp.length - 1 && sp[s1 + 1].label === lab && sp[s1 + 1].pg === pg) s1++;
  const nx = sp[k + 1] && sp[k + 1].label === lab && sp[k + 1].box ? sp[k + 1] : cur;
  const u = nx === cur ? 0 : Math.min(1, (r - cur.t) / (nx.t - cur.t || 1));
  const bx = ['x', 'y', 'w', 'h'].reduce((o, q) => ({ ...o, [q]: cur.box[q] + (nx.box[q] - cur.box[q]) * u }), {});
  const a = Math.min(1, (r - sp[s0].t) / 0.35, (sp[s1].t + 0.066 - r) / 0.2 + 0.2);
  const pad = 6, x = bx.x * sc - pad, y = Math.max(2, bx.y * sc - pad), w = bx.w * sc + pad * 2, h = Math.min(H - y - 2, bx.h * sc + pad * 2);
  const above = y > 70;
  return (
    <>
      <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 14, border: `5px solid ${C.orange}`, boxShadow: `0 0 0 4000px rgba(24,14,34,${0.45 * a}), 0 0 26px 6px rgba(217,102,42,${0.55 * a})`, opacity: a, transform: `scale(${1 + 0.04 * (1 - a)})` }} />
      <div style={{ position: 'absolute', left: Math.max(8, Math.min(x, W - 470)), top: above ? y - 62 : y + h + 10, maxWidth: W - 16, padding: '8px 18px', borderRadius: 14, background: C.orange, color: '#fff', fontSize: pg === 'sw' ? 30 : 27, fontWeight: 800, whiteSpace: 'nowrap', opacity: a, boxShadow: '0 8px 20px rgba(0,0,0,.25)' }}>{lab}</div>
    </>
  );
};
const Phone = ({ scene, src, x, y, h, pg = 'cg' }) => {
  const w = Math.round(h * 430 / 900);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w + 28, height: h + 28, borderRadius: 54, background: '#1E1A26', padding: 14, boxShadow: '0 30px 60px rgba(60,30,20,.25)' }}>
      <div style={{ width: w, height: h, borderRadius: 42, overflow: 'hidden', background: '#fff', position: 'relative' }}>
        <Rec scene={scene} src={src} w={w} h={h} />
        <Spot scene={scene} pg={pg} sc={h / 900} W={w} H={h} />
      </div>
    </div>
  );
};
// 강조 박스가 켜진 동안의 상태 (Spot과 같은 계산): 박스 위치와 진하기 a
const spotAt = (scene, pg, r) => {
  const sp = scene.spots || [];
  let k = -1;
  for (let j = 0; j < sp.length; j++) { if (sp[j].t <= r) k = j; else break; }
  if (k < 0 || !sp[k].box || sp[k].pg !== pg) return null;
  const lab = sp[k].label;
  let s0 = k; while (s0 > 0 && sp[s0 - 1].label === lab && sp[s0 - 1].pg === pg) s0--;
  let s1 = k; while (s1 < sp.length - 1 && sp[s1 + 1].label === lab && sp[s1 + 1].pg === pg) s1++;
  const a = Math.max(0, Math.min(1, (r - sp[s0].t) / 0.35, (sp[s1].t + 0.066 - r) / 0.2 + 0.2));
  return { box: sp[k].box, a };
};
// 모니터: 강조 박스가 켜지면 그 부분을 부드럽게 크게 보여 줘요 (글씨가 읽히도록)
const ZMAX = 1.75;
const zoomAt = (scene, q, w, h) => {
  const st = spotAt(scene, 'sw', recAt(scene, q / FPS));
  if (!st) return { z: 1, tx: 0, ty: 0 };
  const sc = w / 1440, b = st.box;
  const Z = Math.max(1, Math.min(ZMAX, 0.8 * w / (b.w * sc), 0.75 * h / (b.h * sc)));
  const z = 1 + (Z - 1) * st.a;
  const cx = (b.x + b.w / 2) * sc, cy = (b.y + b.h / 2) * sc;
  const tx = Math.min(0, Math.max(w - w * z, w / 2 - cx * z)), ty = Math.min(0, Math.max(h - h * z, h / 2 - cy * z));
  return { z, tx, ty };
};
const Monitor = ({ scene, src, x, y, w }) => {
  const f = useCurrentFrame();
  const h = Math.round(w * 900 / 1440);
  // 앞뒤 14프레임을 평균해서 확대·이동이 출렁이지 않게 해요
  const N = 14; let z = 0, tx = 0, ty = 0;
  for (let q = f - N; q <= f; q++) { const v = zoomAt(scene, Math.max(0, q), w, h); z += v.z; tx += v.tx; ty += v.ty; }
  z /= N + 1; tx /= N + 1; ty /= N + 1;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w + 28, height: h + 28, borderRadius: 22, background: '#1E1A26', padding: 14, boxShadow: '0 30px 60px rgba(60,30,20,.22)' }}>
      <div style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', background: '#fff', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: `translate(${tx}px, ${ty}px) scale(${z})`, transformOrigin: '0 0' }}>
          <Rec scene={scene} src={src} w={w} h={h} />
          <Spot scene={scene} pg="sw" sc={w / 1440} W={w} H={h} />
        </div>
      </div>
    </div>
  );
};
const Steps = ({ scene, items, x, y, tag }) => {
  const f = useCurrentFrame();
  const cur = scene.lines.reduce((a, l, i) => (f >= sec(l.slot) ? i : a), 0);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 760 }}>
      <div style={{ opacity: ease(f, 0, 12) }}>{tag}</div>
      <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {items.map(([t, s], i) => {
          const on = i === cur, done = i < cur;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 24, background: on ? C.card : 'transparent', boxShadow: on ? '0 12px 34px rgba(120,70,40,.12)' : 'none', border: `2px solid ${on ? C.orange : 'transparent'}`, opacity: on ? 1 : done ? 0.55 : 0.35 }}>
              <div style={{ width: 54, height: 54, borderRadius: 27, background: on || done ? C.orange : '#D9CFC8', color: '#fff', fontSize: 28, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{done ? '✓' : '•'}</div>
              <div><div style={{ fontSize: 38, fontWeight: 800 }}>{t}</div><div style={{ fontSize: 26, color: C.sub, marginTop: 2 }}>{s}</div></div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ───────── 장면 3. 말하면 업무일지 초안 ─────────
const S3 = ({ scene }) => (
  <Bg>
    <Phone scene={scene} src={scene.video} x={70} y={22} h={1008} />
    <Steps scene={scene} x={720} y={130}
      tag={<><Chip color={C.orange}>Agent 01 · 생활지원사 업무지원</Chip><div style={{ fontSize: 54, fontWeight: 800, marginTop: 18, letterSpacing: '-0.02em' }}>퇴근 뒤 타이핑, 말로 바꿔요</div></>}
      items={[['01  말로 30초', '직접 타이핑 → 말하면 글로 채워져요'], ['02  AI가 이유를 물어요', '빠진 이유 → 골라서 답하면 끝'], ['03  근거와 함께 확인', '바뀐 점마다 어르신 말씀이 근거로'], ['04  업무일지 초안', '빈 서식 → 제10호 초안이 채워져요']]} />
    <Char src="worker_4" x={1560} y={590} h={300} at={8} />
  </Bg>
);

// ───────── 장면 4. 저장하면 전담복지사 화면에 바로 도착 ─────────
const S4 = ({ scene }) => {
  const f = useCurrentFrame();
  const TOP = 190, PH = 790, MX = 560, MW = Math.round(PH * 1440 / 900);
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 28, textAlign: 'center', opacity: ease(f, 0, 12) }}>
        <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em' }}>생활지원사가 남긴 기록이, <span style={{ color: C.purple }}>바로 전담복지사 화면으로</span></div>
      </div>
      <div style={{ position: 'absolute', left: 110, top: 116 }}><Chip color={C.orange}>📱 생활지원사</Chip></div>
      <div style={{ position: 'absolute', left: MX + 10, top: 116 }}><Chip color={C.purple}>🖥️ 전담복지사</Chip></div>
      <div style={{ position: 'absolute', left: 503, top: TOP + PH / 2 - 30, fontSize: 50, color: C.orange, fontWeight: 900 }}>➜</div>
      <Phone scene={scene} src={scene.video} x={100} y={TOP - 14} h={PH} />
      <Monitor scene={scene} src={scene.video2} x={MX} y={TOP - 14} w={MW} />
    </Bg>
  );
};

// ───────── 장면 5. 넘어짐 → 긴급 ─────────
const S5 = ({ scene }) => {
  const f = useCurrentFrame();
  const IN = 84; // 넘어지는 그림 뒤에 앱 화면이 나와요
  const pose = Math.min(3, Math.floor(f / 16));
  const outA = 1 - ease(f, IN - 8, IN + 4), devA = ease(f, IN - 4, IN + 10);
  const TOP = 190, PH = 790, MX = 560, MW = Math.round(PH * 1440 / 900);
  return (
    <Bg>
      <div style={{ opacity: outA }}>
        {[1, 2, 3, 4].map((k) => (
          <Img key={k} src={staticFile(`char/kwon_${k}.png`)} style={{ position: 'absolute', left: 760 - (k - 1) * 30, top: 930 - 560, height: 560, transform: 'translateY(-' + (k === 4 ? 0 : 20) + 'px)', opacity: pose === k - 1 ? 1 : 0 }} />
        ))}
        <div style={{ position: 'absolute', left: 1180, top: 330, fontSize: 120, fontWeight: 900, color: C.red, opacity: ease(f, 44, 50), transform: `scale(${0.6 + 0.4 * ease(f, 44, 54)})` }}>!</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 100, textAlign: 'center' }}><div style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-0.02em' }}>같은 날 오후, 다른 어르신 댁</div><div style={{ fontSize: 32, color: C.sub, fontWeight: 600, marginTop: 10 }}>권순옥 어르신 · 가상 인물</div></div>
      </div>
      <div style={{ opacity: devA }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 28, textAlign: 'center' }}>
          <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em' }}><span style={{ color: C.red }}>긴급</span> · 권순옥 어르신 <span style={{ fontSize: 32, color: C.sub, fontWeight: 600 }}>가상 인물</span></div>
        </div>
        <div style={{ position: 'absolute', left: 110, top: 116 }}><Chip color={C.orange}>📱 생활지원사</Chip></div>
        <div style={{ position: 'absolute', left: MX + 10, top: 116 }}><Chip color={C.purple}>🖥️ 전담복지사</Chip></div>
        <div style={{ position: 'absolute', left: 503, top: TOP + PH / 2 - 30, fontSize: 50, color: C.orange, fontWeight: 900 }}>➜</div>
        <Phone scene={scene} src={scene.video} x={100} y={TOP - 14} h={PH} />
        <Monitor scene={scene} src={scene.video2} x={MX} y={TOP - 14} w={MW} />
      </div>
      <UrgentWrap scene={scene} />
    </Bg>
  );
};
// 5장면 끝맺음: 앱(규칙·AI)이 하는 일과 사람이 하는 일을 나눠 보여 줘요
const UrgentWrap = ({ scene }) => {
  const f = useCurrentFrame();
  const L = scene.lines[scene.lines.length - 1];
  const t0 = sec(L.start + L.dur + 0.15);
  const a = ease(f, t0, t0 + 10);
  if (a <= 0) return null;
  const Col = ({ title, sub, color, items, d, x }) => {
    const k = ease(f, t0 + d, t0 + d + 10);
    return (
      <div style={{ position: 'absolute', left: x, top: 220, width: 740, height: 640, padding: '50px 52px', borderRadius: 36, background: C.card, border: `5px solid ${color}`, boxShadow: '0 24px 50px rgba(80,40,20,.14)', opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
        <div style={{ fontSize: 54, fontWeight: 800, color }}>{title}</div>
        <div style={{ fontSize: 30, color: C.sub, marginTop: 4 }}>{sub}</div>
        <div style={{ height: 3, background: color, opacity: 0.25, margin: '28px 0 10px' }} />
        {items.map(([ic, t], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 41, fontWeight: 700, marginTop: 46, whiteSpace: 'nowrap', opacity: ease(f, t0 + d + 6 + i * 6, t0 + d + 14 + i * 6) }}>
            <span style={{ width: 64, height: 64, borderRadius: 32, background: color, color: '#fff', fontSize: 34, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>{t}
          </div>
        ))}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Bg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 80, textAlign: 'center', fontSize: 72, fontWeight: 800, letterSpacing: '-0.02em' }}>긴급일 때, <span style={{ color: C.orange }}>나눠서</span> 해요</div>
        <Col x={60} title="아우리" sub="규칙 · AI" color={C.orange} d={4} items={[['⚡', '긴급을 맨 위에 올려요'], ['⏱', '보고 기한을 계산해요'], ['📝', '서식 제13호 초안을 채워요']]} />
        <Col x={840} title="전담복지사" sub="사람" color={C.purple} d={16} items={[['☎', '119·112 신고와 보호자 연락'], ['✓', '초안 확인 · 고치기'], ['📤', '기관 절차대로 제출']]} />
        <Char src="manager_4" x={1610} y={260} h={600} at={t0 + 20} />
      </Bg>
    </AbsoluteFill>
  );
};

// ───────── 장면 6. 쌓인 변화 → 연계 제안 → 채택 ─────────
const S6 = ({ scene }) => {
  const f = useCurrentFrame();
  const MW = 1500, MX = (1920 - MW - 28) / 2;
  let t1 = -1; for (let q = 0; q <= f; q++) if (recAt(scene, q / FPS) >= 28.4) { t1 = q; break; }
  const IN = 60; // 다시 배끝분 어르신 이야기로 돌아와요 (2초)
  const outA = 1 - ease(f, IN - 8, IN + 4), devA = ease(f, IN - 4, IN + 10);
  return (
    <Bg>
      <div style={{ opacity: outA }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 100, textAlign: 'center', opacity: ease(f, 0, 10) }}><div style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-0.02em' }}>다시, 배끝분 어르신</div><div style={{ fontSize: 32, color: C.sub, fontWeight: 600, marginTop: 10 }}>전담복지사가 쌓인 기록을 봐요 · 가상 인물</div></div>
        <Char src="bae_4" x={600} y={420} h={480} at={2} />
        <Char src="manager_3" x={1080} y={330} h={570} at={8} />
      </div>
      <div style={{ opacity: devA }}>
      <div style={{ position: 'absolute', left: MX, top: 24 }}><Chip color={C.purple}>🖥️ 전담복지사 · Agent 02 · 03</Chip></div>
      <Monitor scene={scene} src={scene.video} x={MX} y={96} w={MW} />
      </div>
      {t1 >= 0 && (
        <div style={{ position: 'absolute', right: MX + 60, top: 520, padding: '22px 34px', borderRadius: 24, background: C.purple, color: '#fff', fontSize: 44, fontWeight: 800, boxShadow: '0 20px 40px rgba(60,30,90,.3)', opacity: ease(f, t1, t1 + 8), transform: `scale(${0.9 + 0.1 * ease(f, t1, t1 + 10)})` }}>✓ 전담복지사가 채택했어요</div>
      )}
    </Bg>
  );
};

// ───────── 장면 7. To-be: 이렇게 바뀌어요 ─────────
const S7 = ({ scene }) => {
  const f = useCurrentFrame();
  const cur = scene.lines.reduce((a, l, i) => (f >= lineAt(scene, i) ? i : a), -1);
  const T = [
    ['worker_4', '말하고, 확인만', '⌨️ 타이핑  →  🎤 30초 말하기', C.orange],
    ['manager_3', '다시 적지 않아요', '📞 받아 적기  →  화면에 바로 도착', C.purple],
    ['bae_4', '더 일찍 챙겨요', '4주 변화를 근거와 함께', C.orange],
    ['manager_2', '인수인계도 쉽게', '쌓인 기록이 그대로 이어져요', C.purple],
  ];
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 90, top: 50, opacity: ease(f, 0, 12) }}><Chip color={C.purple}>앞으로 · To-be</Chip></div>
      <div style={{ position: 'absolute', left: 90, top: 118, fontSize: 58, fontWeight: 800, letterSpacing: '-0.02em', opacity: ease(f, 0, 12) }}>이렇게 바뀌어요</div>
      {T.map(([img, h, sub, col], i) => {
        const x = 90 + (i % 2) * 880, y = 230 + Math.floor(i / 2) * 370;
        const at = lineAt(scene, i), on = i === cur, k = ease(f, at, at + 12);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: 860, height: 340, borderRadius: 32, background: C.card, border: `4px solid ${on ? col : 'transparent'}`, boxShadow: on ? '0 24px 50px rgba(90,50,30,.18)' : '0 10px 24px rgba(90,50,30,.08)', opacity: 0.25 + 0.75 * k, transform: `scale(${on ? 1 + 0.02 * k : 1})`, overflow: 'hidden' }}>
            <Img src={staticFile(`char/${img}.png`)} style={{ position: 'absolute', left: 20, bottom: -10, height: 330, width: 260, objectFit: 'contain', objectPosition: 'bottom' }} />
            <div style={{ position: 'absolute', left: 300, top: 70, right: 30 }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: col }}>0{i + 1}</div>
              <div style={{ fontSize: 54, fontWeight: 800, marginTop: 6, letterSpacing: '-0.02em' }}>{h}</div>
              <div style={{ fontSize: 32, color: C.sub, marginTop: 16 }}>{sub}</div>
            </div>
          </div>
        );
      })}
      <Handover at={lineAt(scene, 3)} />
    </Bg>
  );
};

// 7장면 넷째 줄: 인수인계 그림 두 장을 크게 보여 줘요 (해나가 그린 그림)
const Handover = ({ at }) => {
  const f = useCurrentFrame();
  const a = ease(f, at, at + 10);
  if (a <= 0) return null;
  const Pic = ({ src, x, title, col, d }) => {
    const k = ease(f, at + d, at + d + 12);
    return (
      <div style={{ position: 'absolute', left: x, top: 250, width: 880, opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
        <Img src={staticFile(`char/${src}.jpg`)} style={{ width: 880, height: 560, objectFit: 'cover', borderRadius: 28, border: `5px solid ${col}`, boxShadow: '0 22px 44px rgba(90,50,30,.16)' }} />
        <div style={{ marginTop: 22, textAlign: 'center', fontSize: 40, fontWeight: 800, color: col }}>{title}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: a, background: C.bg }}>
      <div style={{ position: 'absolute', left: 90, top: 50 }}><Chip color={C.purple}>앞으로 · To-be</Chip></div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontSize: 62, fontWeight: 800, letterSpacing: '-0.02em' }}>담당자가 바뀌어도, <span style={{ color: C.purple }}>기록은 이어져요</span></div>
      <Pic src="handover_sw" x={60} title="전담복지사 인수인계" col={C.purple} d={4} />
      <Pic src="handover_cg" x={980} title="생활지원사 인수인계" col={C.orange} d={12} />
    </AbsoluteFill>
  );
};

// ───────── 장면 8. 마무리 ─────────
const S8 = ({ scene }) => {
  const f = useCurrentFrame();
  const at = lineAt(scene, 0);
  return (
    <Bg>
      <Char src="worker_1" x={420} y={330} h={570} at={4} />
      <Char src="bae_4" x={850} y={430} h={470} at={10} />
      <Char src="manager_4" x={1300} y={320} h={580} at={16} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', opacity: ease(f, at, at + 14), transform: `translateY(${(1 - ease(f, at, at + 14)) * 20}px)` }}>
        <div style={{ fontSize: 80, fontWeight: 800, letterSpacing: '-0.03em' }}>기록은 <span style={{ color: C.orange }}>가볍게</span>, 돌봄은 <span style={{ color: C.purple }}>깊게</span></div>
        <div style={{ fontSize: 36, fontWeight: 600, color: C.sub, marginTop: 18, opacity: ease(f, at + 18, at + 30) }}>판단과 결정은 언제나 사람이 해요.</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 60, textAlign: 'center', fontSize: 28, color: C.sub, opacity: ease(f, at + 30, at + 44) }}>시연에 나온 어르신과 기록은 모두 가상 데이터예요 · 해설 음성은 AI 합성 음성(Microsoft Edge TTS)이에요</div>
    </Bg>
  );
};

const VIEW = { s1_asis: S1, s2_today: S2, s3_memo: S3, s4_arrive: S4, s5_urgent: S5, s6_link: S6, s7_tobe: S7, s8_end: S8 };

export const V2 = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    {tl.scenes.map((s) => {
      const V = VIEW[s.id];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.frames}>
          <V scene={s} />
          <Voice scene={s} />
          <Caption scene={s} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
