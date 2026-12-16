import React from 'react';
import { AbsoluteFill, Audio, Freeze, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import tl from './timeline.json';
import evN from '../public/rec/normal_events.json';
import evU from '../public/rec/urgent_events.json';

const C = { bg: '#F3F0FB', ink: '#1D1733', sub: '#6B6485', purple: '#6A3FD0', deep: '#2C1A63', red: '#C8344D', line: '#DDD5F3', card: '#FFFFFF', soft: '#EEE8FC' };
const FONT = "'Pretendard','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
const evT = (ev, page, label) => ev.events.find((e) => e.page === page && e.label.startsWith(label)).t;
const IDLE = {
  normal: { sw: evT(evN, 'sw', '다시 읽기') - 0.8, cg: tl.lastFrame.normal_cg },
  urgent: { sw: evT(evU, 'sw', '다시 읽기') - 0.8, cg: tl.lastFrame.urgent_cg },
};

const fadeIn = (f, at = 0, len = 14) => interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
const rise = (f, at = 0, len = 16, d = 26) => ({ opacity: fadeIn(f, at, len), transform: `translateY(${(1 - fadeIn(f, at, len)) * d}px)` });

// 녹화본의 t초 장면을 그대로 보여 줘요
const VideoAt = ({ src, t, style }) => {
  const { fps } = useVideoConfig();
  return (
    <Freeze frame={Math.max(0, Math.round(t * fps))}>
      <OffthreadVideo src={staticFile(src)} muted style={style} />
    </Freeze>
  );
};

// ───────── 자막과 음성 ─────────
const Voice = ({ scene }) => (
  <>
    {scene.lines.map((l, i) => (
      <Sequence key={i} from={Math.round(l.start * tl.fps)} durationInFrames={Math.ceil((l.dur + 0.3) * tl.fps)}>
        <Audio src={staticFile(l.audio)} />
      </Sequence>
    ))}
  </>
);
const Caption = ({ scene }) => {
  const f = useCurrentFrame();
  const t = f / tl.fps;
  const cur = scene.lines.find((l) => t >= l.start - 0.1 && t < l.start + l.dur + 0.28);
  if (!cur) return null;
  const o = Math.min(fadeIn(t * tl.fps, (cur.start - 0.1) * tl.fps, 6), 1);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ maxWidth: 1560, background: 'rgba(24,17,48,.88)', color: '#fff', fontSize: 36, fontWeight: 600, lineHeight: 1.34, padding: '12px 34px', borderRadius: 20, textAlign: 'center', letterSpacing: '-0.01em', wordBreak: 'keep-all', boxShadow: '0 8px 28px rgba(30,20,70,.25)' }}>
        {cur.text}
      </div>
    </div>
  );
};

// ───────── 간단한 그림 (사람 얼굴 없이 도형만) ─────────
const Ico = {
  house: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><path d="M6 23L24 7l18 16" fill="none" stroke={c} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M11 21v19h26V21" fill="#fff" stroke={c} strokeWidth="3.4" strokeLinejoin="round" /><rect x="20" y="28" width="8" height="12" rx="1.5" fill={c} /></svg>),
  phone: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><rect x="14" y="4" width="20" height="40" rx="5" fill="#fff" stroke={c} strokeWidth="3.2" /><rect x="19" y="13" width="10" height="3" rx="1.5" fill={c} opacity=".5" /><rect x="19" y="19" width="10" height="3" rx="1.5" fill={c} opacity=".5" /><circle cx="24" cy="36" r="2.4" fill={c} /></svg>),
  mic: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><rect x="18" y="6" width="12" height="22" rx="6" fill={c} /><path d="M11 23a13 13 0 0026 0M24 36v7M17 43h14" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" /></svg>),
  doc: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><path d="M12 5h17l8 8v30H12z" fill="#fff" stroke={c} strokeWidth="3.2" strokeLinejoin="round" /><path d="M18 21h13M18 28h13M18 35h8" stroke={c} strokeWidth="3" strokeLinecap="round" opacity=".6" /></svg>),
  spark: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><path d="M24 5l4.6 13.4L42 23l-13.4 4.6L24 41l-4.6-13.4L6 23l13.4-4.6z" fill={c} /></svg>),
  monitor: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="25" rx="3.5" fill="#fff" stroke={c} strokeWidth="3.2" /><path d="M18 42h12M24 33v9" stroke={c} strokeWidth="3.2" strokeLinecap="round" /><rect x="11" y="14" width="11" height="3" rx="1.5" fill={c} opacity=".55" /><rect x="11" y="20" width="26" height="3" rx="1.5" fill={c} opacity=".3" /><rect x="11" y="26" width="20" height="3" rx="1.5" fill={c} opacity=".3" /></svg>),
  clock: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#fff" stroke={c} strokeWidth="3.2" /><path d="M24 13v12l8 5" fill="none" stroke={c} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  list: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><rect x="7" y="7" width="34" height="34" rx="6" fill="#fff" stroke={c} strokeWidth="3.2" /><path d="M15 17h3M15 24h3M15 31h3" stroke={c} strokeWidth="3.4" strokeLinecap="round" /><path d="M23 17h10M23 24h10M23 31h10" stroke={c} strokeWidth="3" strokeLinecap="round" opacity=".5" /></svg>),
  link: (s = 120, c = C.purple) => (<svg width={s} height={s} viewBox="0 0 48 48"><circle cx="12" cy="24" r="6" fill="#fff" stroke={c} strokeWidth="3.2" /><circle cx="36" cy="12" r="5" fill={c} /><circle cx="36" cy="36" r="5" fill={c} /><path d="M17.5 21.5L31 14M17.5 26.5L31 34" stroke={c} strokeWidth="3" strokeLinecap="round" /></svg>),
  alert: (s = 120, c = C.red) => (<svg width={s} height={s} viewBox="0 0 48 48"><path d="M24 6l19 34H5z" fill="#fff" stroke={c} strokeWidth="3.4" strokeLinejoin="round" /><path d="M24 19v10" stroke={c} strokeWidth="3.6" strokeLinecap="round" /><circle cx="24" cy="34.5" r="2.2" fill={c} /></svg>),
};
const Arrow = ({ w = 90, c = C.purple, o = 1 }) => (<svg width={w} height="30" viewBox={`0 0 ${w} 30`} style={{ opacity: o }}><path d={`M4 15h${w - 18}`} stroke={c} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" /><path d={`M${w - 20} 5l14 10-14 10`} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>);
const Bg = ({ children, dark }) => (
  <AbsoluteFill style={{ background: dark ? `linear-gradient(135deg, ${C.deep} 0%, #4B2BA8 60%, #6A3FD0 100%)` : `radial-gradient(1200px 700px at 80% 0%, #E5DCFB 0%, ${C.bg} 60%)`, fontFamily: FONT, color: dark ? '#fff' : C.ink, wordBreak: 'keep-all' }}>{children}</AbsoluteFill>
);
const Source = ({ children, f, at = 20 }) => (<div style={{ position: 'absolute', left: 110, bottom: 150, fontSize: 24, color: C.sub, opacity: fadeIn(f, at) }}>출처 · {children}</div>);
const Card = ({ children, style }) => (<div style={{ background: C.card, borderRadius: 28, padding: '34px 40px', boxShadow: '0 14px 40px rgba(70,40,150,.10)', border: `1.5px solid ${C.line}`, ...style }}>{children}</div>);
const lineAt = (scene, i) => Math.round((scene.lines[Math.min(i, scene.lines.length - 1)].start - 0.15) * tl.fps);

// ───────── 앞부분 ─────────
const Intro = ({ scene }) => {
  const f = useCurrentFrame();
  const H = ({ children, at = 4 }) => (<div style={{ fontSize: 64, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25, ...rise(f, at) }}>{children}</div>);
  if (scene.view === 'visit') {
    const b = lineAt(scene, 1);
    return (
      <Bg>
        <div style={{ position: 'absolute', left: 110, top: 120 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: C.purple, marginBottom: 18, ...rise(f, 0) }}>노인맞춤돌봄서비스 · 생활지원사의 하루</div>
          <H>방문이 끝나면,<br />기록이 남아요</H>
        </div>
        <div style={{ position: 'absolute', left: 110, top: 480, display: 'flex', alignItems: 'center', gap: 34 }}>
          <div style={{ ...rise(f, 14) }}><Card style={{ width: 340, textAlign: 'center', whiteSpace: 'nowrap' }}>{Ico.house(130)}<div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>어르신 댁 방문</div></Card></div>
          <Arrow o={fadeIn(f, 26)} />
          <div style={{ ...rise(f, 32) }}><Card style={{ width: 340, textAlign: 'center', whiteSpace: 'nowrap' }}>{Ico.doc(130)}<div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>보고 들은 것 기록</div></Card></div>
        </div>
        <div style={{ position: 'absolute', right: 110, top: 420, ...rise(f, b) }}>
          <Card style={{ width: 640, padding: '44px 50px', whiteSpace: 'nowrap' }}>
            <div style={{ fontSize: 30, color: C.sub, fontWeight: 600 }}>생활지원사 한 사람이 맡는 어르신</div>
            <div style={{ fontSize: 100, fontWeight: 800, color: C.purple, lineHeight: 1.25 }}>평균 약 15명</div>
            <div style={{ display: 'flex', gap: 9, marginTop: 14 }}>{Array.from({ length: 15 }).map((_, i) => (<div key={i} style={{ width: 26, height: 26, borderRadius: 13, background: C.purple, opacity: fadeIn(f, b + 8 + i * 2, 6) * 0.85 }} />))}</div>
          </Card>
        </div>
        <Source f={f} at={b + 10}>보건복지부 2026 노인맞춤돌봄서비스 사업안내 76·78쪽</Source>
      </Bg>
    );
  }
  if (scene.view === 'burden') {
    const q = [
      ['생활지원사', '“대상자 3~5명을 작성하려면 20~30분 걸림”', Ico.clock(64)],
      ['생활지원사', '기록하는 곳 · 점심시간 차 안, 귀가 후 집', Ico.phone(64)],
      ['전담사회복지사', '가장 번거로운 일 · 전화로 들은 내용을 그대로 다시 기록하는 것', Ico.doc(64)],
    ];
    return (
      <Bg>
        <div style={{ position: 'absolute', left: 110, top: 110 }}><H>현장에서 들은 이야기</H></div>
        <div style={{ position: 'absolute', left: 110, right: 110, top: 270, display: 'flex', flexDirection: 'column', gap: 26 }}>
          {q.map(([who, text, ico], i) => (
            <div key={i} style={{ ...rise(f, lineAt(scene, i)) }}>
              <Card style={{ display: 'flex', alignItems: 'center', gap: 30, padding: '30px 40px' }}>
                {ico}
                <div style={{ fontSize: 26, fontWeight: 800, color: '#fff', background: who === '생활지원사' ? C.purple : C.deep, padding: '8px 20px', borderRadius: 30, whiteSpace: 'nowrap' }}>{who}</div>
                <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em' }}>{text}</div>
              </Card>
            </div>
          ))}
        </div>
        <Source f={f} at={30}>대구 소재 기관 A 서면 인터뷰 (2026-12-09) · 한 기관에서 들은 답이에요</Source>
      </Bg>
    );
  }
  const b = lineAt(scene, 1);
  const steps = [[Ico.mic(110), '방문 뒤 짧은 메모', '말하거나 적어요'], [Ico.spark(110), 'AI 비서가 정리', '태그 · 업무일지 초안'], [Ico.monitor(110), '전담사회복지사 화면', '먼저 챙길 분 · 긴급']];
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 110, top: 110 }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: C.purple, marginBottom: 14, ...rise(f, 0) }}>연심 · 이을 연, 마음 심</div>
        <H>메모 한 번으로, 기록과 전달이 함께</H>
      </div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: 360, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {steps.map(([ico, t, s], i) => (
          <React.Fragment key={i}>
            <div style={{ ...rise(f, 16 + i * 16) }}><Card style={{ width: 440, textAlign: 'center', padding: '40px 30px' }}>{ico}<div style={{ fontSize: 36, fontWeight: 800, marginTop: 12 }}>{t}</div><div style={{ fontSize: 26, color: C.sub, marginTop: 6 }}>{s}</div></Card></div>
            {i < 2 && <Arrow w={110} o={fadeIn(f, 26 + i * 16)} />}
          </React.Fragment>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: 760, display: 'flex', gap: 24, justifyContent: 'center', ...rise(f, b) }}>
        {['어르신은 AI를 만나지 않아요', '판단과 결정은 사람이 해요'].map((t) => (<div key={t} style={{ fontSize: 34, fontWeight: 800, color: C.deep, background: C.soft, border: `2px solid ${C.purple}`, padding: '16px 34px', borderRadius: 50 }}>{t}</div>))}
      </div>
    </Bg>
  );
};

const Agents = ({ scene }) => {
  const f = useCurrentFrame();
  const A = [
    ['AI 비서 1', '생활지원사 업무지원', Ico.mic(84), ['메모를 태그로 분류', '업무일지 초안 작성', '빠진 것은 되묻기'], '메모에 있는 말만 · 짐작하지 않아요', '생활지원사 화면'],
    ['AI 비서 2', '돌봄 우선순위 관리', Ico.list(84), ['지난 기록과 오늘 비교', '먼저 챙길 분을 순서대로', '긴급은 바로 맨 위로'], '순서는 정해진 규칙으로 · 근거를 함께', '전담사회복지사 화면'],
    ['AI 비서 3', '지역 복지자원 연계', Ico.link(84), ['필요한 도움 살피기', '대구 지역 기관 후보', '채택하면 연계 진행'], '추천은 후보 · 채택은 사람이', '전담사회복지사 화면'],
  ];
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 110, top: 96, fontSize: 60, fontWeight: 800, letterSpacing: '-0.02em', ...rise(f, 4) }}>AI 비서 셋이 이어서 일해요</div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: 230, display: 'flex', gap: 30 }}>
        {A.map(([n, t, ico, items, rule, where], i) => {
          const at = lineAt(scene, i + 1); const on = f >= at && (i === 2 || f < lineAt(scene, i + 2));
          return (
            <div key={i} style={{ flex: 1, ...rise(f, at, 16, 40) }}>
              <Card style={{ padding: '34px 36px', height: 560, borderColor: on ? C.purple : C.line, borderWidth: 3, borderStyle: 'solid', boxShadow: on ? '0 18px 50px rgba(106,63,208,.28)' : '0 14px 40px rgba(70,40,150,.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>{ico}<div><div style={{ fontSize: 26, fontWeight: 800, color: C.purple }}>{n}</div><div style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em' }}>{t}</div></div></div>
                <div style={{ fontSize: 22, color: C.sub, fontWeight: 700, margin: '18px 0 10px' }}>{where}</div>
                {items.map((x, k) => (<div key={k} style={{ fontSize: 31, fontWeight: 600, padding: '13px 0', borderTop: `1.5px solid ${C.line}`, opacity: fadeIn(f, at + 10 + k * 8) }}>· {x}</div>))}
                <div style={{ marginTop: 22, fontSize: 24, fontWeight: 800, color: C.deep, background: C.soft, borderRadius: 16, padding: '16px 18px', lineHeight: 1.35, whiteSpace: 'nowrap', textAlign: 'center', opacity: fadeIn(f, at + 40) }}>{rule}</div>
              </Card>
            </div>
          );
        })}
      </div>
    </Bg>
  );
};

const Title = ({ scene }) => {
  const f = useCurrentFrame(); const urgent = scene.tone === 'urgent';
  return (
    <AbsoluteFill style={{ background: urgent ? 'linear-gradient(135deg,#7E1B32,#C8344D)' : `linear-gradient(135deg, ${C.deep}, ${C.purple})`, fontFamily: FONT, color: '#fff', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ fontSize: 34, fontWeight: 800, padding: '10px 28px', borderRadius: 40, background: 'rgba(255,255,255,.18)', ...rise(f, 2) }}>{urgent ? '시나리오 2 · 긴급' : '시나리오 1 · 일반'}</div>
      <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 26, ...rise(f, 8) }}>{scene.title}</div>
      <div style={{ fontSize: 36, opacity: 0.85, marginTop: 18, ...rise(f, 16) }}>{scene.sub}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 60, fontSize: 32, fontWeight: 700, ...rise(f, 24) }}><span>생활지원사 화면</span><Arrow c="#fff" w={120} /><span>전담사회복지사 화면</span></div>
    </AbsoluteFill>
  );
};

// ───────── 두 화면 나란히 ─────────
const STEPS = ['메모 남기기', 'AI 비서가 정리', '전담사회복지사에게 전달', '확인 · 처리'];
const PH = { x: 52, y: 130, s: 0.93 }, PC = { x: 538, y: 130, s: 0.93 };
const Screen = ({ scene }) => {
  const f = useCurrentFrame();
  const urgent = scene.rec === 'urgent'; const accent = urgent ? C.red : C.purple;
  const t = Math.min(scene.a + (f / tl.fps) * scene.rate, scene.b);
  const cgT = scene.side === 'cg' ? t : IDLE[scene.rec].cg;
  const swT = scene.side === 'sw' ? t : IDLE[scene.rec].sw;
  const on = (side) => scene.side === side;
  const hand = scene.handoff ? interpolate(f, [4, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }) : null;
  const dim = (side) => (on(side) ? 1 : scene.handoff && side === 'cg' ? interpolate(f, [0, 30], [1, 0.42], { extrapolateRight: 'clamp' }) : scene.handoff && side === 'sw' ? 1 : 0.42);
  const frame = (side) => ({ boxShadow: on(side) ? `0 0 0 5px ${accent}, 0 22px 60px rgba(40,20,100,.28)` : '0 8px 24px rgba(40,20,100,.10)', transition: 'none' });
  const Label = ({ x, w, side, text, sub }) => (
    <div style={{ position: 'absolute', left: x, top: 74, width: w, display: 'flex', alignItems: 'center', gap: 12, opacity: on(side) ? 1 : 0.55 }}>
      <div style={{ fontSize: 25, fontWeight: 800, color: on(side) ? '#fff' : C.sub, background: on(side) ? accent : '#E6E0F5', padding: '6px 18px', borderRadius: 30 }}>{text}</div>
      <div style={{ fontSize: 22, color: C.sub, fontWeight: 600 }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink }}>
      {/* 위쪽 단계 줄 */}
      <div style={{ position: 'absolute', left: 52, right: 44, top: 10, height: 50, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ fontSize: 26, fontWeight: 800, color: '#fff', background: accent, padding: '7px 22px', borderRadius: 12 }}>{urgent ? '긴급' : '일반'}</div>
        {STEPS.map((s, i) => (
          <React.Fragment key={i}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: i <= scene.step ? 1 : 0.38 }}>
              <div style={{ width: 36, height: 36, borderRadius: 18, background: i === scene.step ? accent : i < scene.step ? '#9C86DA' : '#CFC7E6', color: '#fff', fontSize: 21, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i < scene.step ? '✓' : i + 1}</div>
              <div style={{ fontSize: 26, fontWeight: i === scene.step ? 800 : 600, color: i === scene.step ? accent : C.ink }}>{s}</div>
            </div>
            {i < 3 && <div style={{ flex: 1, height: 3, borderRadius: 2, background: i < scene.step ? '#9C86DA' : '#DAD3EE' }} />}
          </React.Fragment>
        ))}
      </div>
      <Label x={PH.x} w={400} side="cg" text="생활지원사" sub="휴대폰" />
      <Label x={PC.x} w={900} side="sw" text="전담사회복지사" sub="PC · 판단과 결정은 사람이 해요" />
      {/* 휴대폰 */}
      <div style={{ position: 'absolute', left: PH.x, top: PH.y, width: 430 * PH.s, height: 900 * PH.s, borderRadius: 26, overflow: 'hidden', background: '#fff', opacity: dim('cg'), ...frame('cg') }}>
        <VideoAt src={`rec/${scene.rec}_cg.mp4`} t={cgT} style={{ width: 430 * PH.s, height: 900 * PH.s }} />
      </div>
      {/* PC */}
      <div style={{ position: 'absolute', left: PC.x, top: PC.y, width: 1440 * PC.s, height: 900 * PC.s, borderRadius: 18, overflow: 'hidden', background: '#fff', opacity: dim('sw'), ...frame('sw') }}>
        <VideoAt src={`rec/${scene.rec}_sw.mp4`} t={swT} style={{ width: 1440 * PC.s, height: 900 * PC.s }} />
      </div>
      {/* 기록이 넘어가는 순간 */}
      {hand !== null && hand < 1 && (() => {
        const x0 = PH.x + 430 * PH.s - 20, x1 = PC.x + 260, y0 = 560, y1 = 300;
        const x = x0 + (x1 - x0) * hand, y = y0 + (y1 - y0) * hand - Math.sin(Math.PI * hand) * 110;
        return (
          <div style={{ position: 'absolute', left: x - 110, top: y - 34, width: 220, height: 68, borderRadius: 34, background: accent, color: '#fff', fontSize: 27, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 12px 34px rgba(40,20,100,.35)', opacity: interpolate(hand, [0, 0.1, 0.85, 1], [0, 1, 1, 0]) }}>기록 전달 →</div>
        );
      })()}
    </AbsoluteFill>
  );
};

// ───────── 비교와 마무리 ─────────
const Compare = ({ scene }) => {
  const f = useCurrentFrame();
  const rows = [['생활지원사', '방문 뒤 메모 한 번', '방문 뒤 메모 한 번'], ['AI 비서 1', '식사량 소량 · 나빠짐 태그\n이유를 되물음', '긴급 “사고(부상·입원)” 표시\n신고·보고는 사람이 직접'], ['AI 비서 2', '오늘의 목록에 새로 올림\n근거 메모와 함께', '순서를 기다리지 않고\n긴급 칸에 바로'], ['전담사회복지사', '근거를 보고 확인', '처리 결과 선택\n특이사항 보고 초안 확인']];
  const b = lineAt(scene, 1), c = lineAt(scene, 2);
  return (
    <Bg>
      <div style={{ position: 'absolute', left: 110, top: 80, fontSize: 60, fontWeight: 800, letterSpacing: '-0.02em', ...rise(f, 4) }}>같은 메모, 다른 길</div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: 200 }}>
        <div style={{ display: 'flex', gap: 22, marginBottom: 16 }}>
          <div style={{ width: 260 }} />
          <div style={{ flex: 1, fontSize: 34, fontWeight: 800, color: '#fff', background: C.purple, borderRadius: 18, padding: '14px 28px', ...rise(f, b) }}>일반 · 평소와 조금 다른 날</div>
          <div style={{ flex: 1, fontSize: 34, fontWeight: 800, color: '#fff', background: C.red, borderRadius: 18, padding: '14px 28px', ...rise(f, c) }}>긴급 · 급한 일이 생긴 날</div>
        </div>
        {rows.map(([who, a, u], i) => (
          <div key={i} style={{ display: 'flex', gap: 22, marginBottom: 14, alignItems: 'stretch' }}>
            <div style={{ width: 260, fontSize: 28, fontWeight: 800, color: C.deep, display: 'flex', alignItems: 'center', ...rise(f, 10 + i * 5) }}>{who}</div>
            <div style={{ flex: 1, ...rise(f, b + 6 + i * 7) }}><Card style={{ padding: '20px 28px', fontSize: 30, fontWeight: 600, lineHeight: 1.4, whiteSpace: 'pre-line', height: '100%', boxSizing: 'border-box' }}>{a}</Card></div>
            <div style={{ flex: 1, ...rise(f, c + 6 + i * 7) }}><Card style={{ padding: '20px 28px', fontSize: 30, fontWeight: 600, lineHeight: 1.4, whiteSpace: 'pre-line', height: '100%', boxSizing: 'border-box', borderColor: '#EFC3CC' }}>{u}</Card></div>
          </div>
        ))}
      </div>
    </Bg>
  );
};
const Outro = ({ scene }) => {
  const f = useCurrentFrame(); const b = lineAt(scene, 1);
  return (
    <Bg dark>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-0.02em', ...rise(f, 6) }}>기록은 AI가 돕고, 판단은 사람이 해요</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 26, marginTop: 56, ...rise(f, b) }}>
          <div style={{ fontSize: 34, fontWeight: 700, opacity: 0.9 }}>생활지원사</div><Arrow c="#fff" w={100} />
          <div style={{ fontSize: 130, fontWeight: 800, letterSpacing: '-0.03em' }}>연심</div>
          <Arrow c="#fff" w={100} /><div style={{ fontSize: 34, fontWeight: 700, opacity: 0.9 }}>전담사회복지사</div>
        </div>
        <div style={{ fontSize: 32, opacity: 0.85, marginTop: 20, ...rise(f, b + 10) }}>두 사람의 관심이 한 어르신에게 이어지도록</div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 150, textAlign: 'center', fontSize: 24, opacity: 0.7 }}>화면 속 어르신과 기록은 모두 가상 데이터예요</div>
    </Bg>
  );
};

const KIND = { intro: Intro, agents: Agents, title: Title, screen: Screen, compare: Compare, outro: Outro };
export const Demo = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    {tl.scenes.map((s) => {
      const K = KIND[s.kind];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.frames} name={s.id}>
          <K scene={s} />
          <Voice scene={s} />
          <Caption scene={s} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
