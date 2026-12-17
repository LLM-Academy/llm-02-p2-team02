// 5장면 · 권순옥 어르신 긴급: 넘어지는 그림 → 음성 메모 → 메모가 컴퓨터로 → 긴급 창 → 보고 기한 → 제13호 초안 (혜림 영상 + 해나 무드)
// 앱 화면은 크기를 바꾸지 않아요. 혜림 영상에서 확대·축소되는 곳(409~465, 636~1091)은 건너뛰거나 멈춘 화면으로 써요
import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { C, Source, ease } from './공통.jsx';
import { Mood, PURPLE } from './사진틀.jsx';
import { BigCard, Carry, REC_NOTE, Rec, Tag, plan, speak } from './혜림틀.jsx';

// 음성 메모(8프레임에 시작)의 세 마디에 글자 채워지는 때를 맞췄어요
const P = plan([[14, 24, 10], [24, 120, 86], [120, 144, 18], [144, 227, 85], [227, 244, 11], [244, 284, 38], [284, 297, 10],
  [358, 358, 46], [359, 374, 15], [374, 403, 44], [466, 507, 41], [512, 561, 100], [561, 573, 12], [573, 620, 61], [620, 620, 360], [1096, 1136, 45]]);
const N = 126; // 넘어지는 그림 (프레임)
const POP = P.out(512), DUE = P.out(573), END = P.out(1096), FORM = END - 360; // 보고서(hr/form13.mp4)는 360프레임
const L = [P.out(358) + 3, DUE - 2, FORM + 74].map((x) => x + N);
export const fixed = { frames: N + P.frames, hide: 24, lines: (all) => speak(all, L) };

const up = (p, y = 24) => ({ opacity: p, transform: `translateY(${(1 - p) * y}px)` });
const POSE = [0, 26, 35, 45], H = [492, 492, 440, 460];
const Fall = () => {
  const f = useCurrentFrame(), k = POSE.filter((a) => f >= a).length - 1, w = ease(f, 70, 82), hit = f >= 45 && f < 53 ? Math.sin(((f - 45) / 8) * Math.PI) * 10 : 0;
  return <>
    <Mood red={ease(f, 35, 48)} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 34% 62%, #fff 24%, rgba(255,255,255,0) 52%)' }} />
    <Img src={staticFile(`char/kwon_${k + 1}.png`)} style={{ position: 'absolute', left: 620 + (k ? 0 : (f - 26) * 3), bottom: 1080 - 880 - hit, height: H[k] * 1.36, transform: 'translateX(-50%)' }} />
    <div style={{ position: 'absolute', left: 1010, top: 150 }}>
      <div style={{ display: 'inline-block', background: C.cg, color: '#fff', fontSize: 36, fontWeight: 800, letterSpacing: -1, padding: '8px 28px', borderRadius: 99, ...up(ease(f, 2, 10)) }}>이번에는 다른 어르신</div>
      <div style={{ fontSize: 104, fontWeight: 900, letterSpacing: -5, lineHeight: 1.3, marginTop: 10, whiteSpace: 'nowrap', ...up(ease(f, 6, 14)) }}>권순옥 <span style={{ fontSize: 66 }}>어르신</span></div>
      <div style={{ fontSize: 62, fontWeight: 900, letterSpacing: -3, color: C.red, whiteSpace: 'nowrap', ...up(ease(f, 46, 54)) }}>화장실 앞에서 넘어지셨어요</div>
    </div>
    <div style={{ position: 'absolute', left: 1010, top: 520, width: 800, height: 360, borderRadius: 34, background: '#fff', boxShadow: '0 20px 54px rgba(90,30,50,.16)', overflow: 'hidden', ...up(w) }}>
      <Img src={staticFile('char/worker_4.png')} style={{ position: 'absolute', left: 40, top: 26, height: 560 }} />
      <div style={{ position: 'absolute', left: 370, top: 92, fontSize: 50, fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.42, whiteSpace: 'nowrap' }}><span style={{ color: C.cg }}>생활지원사</span>가<br />휴대폰에<br />말로 남겨요</div>
    </div>
    <Source label="참고">이해를 돕는 그림이에요 (가상 인물)</Source>
  </>;
};

/** 앱의 긴급 창 (혜림 영상의 창과 같은 글). 컴퓨터 화면의 1/4 크기예요 (해나 결정) */
const Popup = () => {
  const f = useCurrentFrame(), p = ease(f, POP + 3, POP + 12) * (1 - ease(f, DUE - 14, DUE - 8)), k = 3.2;
  const lab = { fontSize: 28, fontWeight: 700, color: C.sub }, val = { fontSize: 38, fontWeight: 900, letterSpacing: -1 };
  if (p <= 0) return null;
  return <div style={{ position: 'absolute', left: 1184 - 500, top: 144, width: 1000, height: 690, transformOrigin: '50% 50%', boxSizing: 'border-box', background: '#fff', borderRadius: 36, border: `8px solid ${C.red}`, boxShadow: `0 0 0 12px ${C.red}2B, 0 34px 90px rgba(80,20,40,.34)`, padding: '34px 46px', opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(.6)` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
      <div style={{ position: 'relative', width: 140, height: 140, borderRadius: 99, overflow: 'hidden' }}><Img src={staticFile('app/s5_popup.jpg')} style={{ position: 'absolute', width: 1440 * 1.6, maxWidth: 'none', left: -(541.5 * 1.6 - 70), top: -(335 * 1.6 - 70) }} /></div>
      <div style={{ fontSize: 66, fontWeight: 900, letterSpacing: -3 }}>권순옥 어르신</div>
      <div style={{ marginLeft: 'auto', background: C.red, color: '#fff', fontSize: 46, fontWeight: 900, padding: '10px 34px', borderRadius: 99 }}>긴급</div>
    </div>
    <div style={{ background: '#FDEBEE', borderRadius: 24, padding: '24px 32px', marginTop: 26 }}>
      <div style={{ fontSize: 46, fontWeight: 900, letterSpacing: -2, color: C.red }}>사고(부상·입원)</div>
      <div style={{ fontSize: 43, fontWeight: 800, letterSpacing: -2.2, lineHeight: 1.45, marginTop: 8 }}>어르신 댁에 가 보니 화장실 앞에 넘어져 계셨습니다. 오른쪽 다리를 못 움직이셔서 119를 불렀고, 병원에 입원하셨습니다.</div>
    </div>
    <div style={{ display: 'flex', gap: 90, marginTop: 24, paddingLeft: 6 }}><div><div style={lab}>시간</div><div style={val}>12/15 14:18</div></div><div><div style={lab}>담당 생활지원사</div><div style={val}>W-01</div></div></div>
  </div>;
};

/** 제13호 초안: 창은 그대로 있고, 안의 글만 위에서 아래로 내려가며 적혀요 (실제 앱을 예시 모드로 찍음, 도구/form13.mjs) */
const Report = () => {
  const f = useCurrentFrame(), v = f - FORM;
  if (v < 0 || f >= END) return null;
  const on = ease(v, 0, 14), w = 658, k = w / 587.7, note = ease(v, 76, 84) * (1 - ease(v, 108, 116));
  return <div style={{ position: 'absolute', left: 560, top: 104, width: 1248, height: 780, borderRadius: 12, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: '#2B2440', opacity: 0.42 * on }} />
    <div style={{ position: 'absolute', right: 0, top: 0, width: w, height: 780, background: '#fff', transform: `translateX(${(1 - on) * w}px)`, boxShadow: '-20px 0 50px rgba(30,15,60,.25)' }}>
      <Sequence from={FORM} durationInFrames={END - FORM} layout="none"><OffthreadVideo src={staticFile('hr/form13.mp4')} muted pauseWhenBuffering style={{ position: 'absolute', left: 0, top: 0, width: w }} /></Sequence>
      <div style={{ position: 'absolute', left: 17 * k - 8, top: 73 * k - 8, width: 554 * k + 16, height: 48 * k + 16, boxSizing: 'border-box', border: `6px solid ${C.red}`, borderRadius: 16, opacity: note, boxShadow: `0 0 0 7px ${C.red}2B` }} />
    </div>
  </div>;
};

const Main = () => {
  const f = useCurrentFrame(), s = P.src(f), a = P.out(358), b = P.out(374), hot = 1 - ease(f, END, END + 10);
  const mark = ease(f, a + 10, a + 24), p = ease(f, a, a + 8) * (1 - ease(f, b - 6, b));
  const line = [748, 166, 1049, 50], fly = P.out(398);
  return (
    <>
      <Mood red={hot} />
      <Tag cx={301} color={C.cg}>{s < 297 ? '생활지원사 · 음성 메모' : '생활지원사'}</Tag>
      <Tag cx={1184} color={PURPLE}>{f >= FORM && f < END ? '전담복지사 · 초안을 확인해요' : '전담복지사'}</Tag>
      <Rec src="hr/s5.mp4" plan={P} devs={['phone', 'pc']} focus={[
        { from: 14, to: 297, r: [[122, 350, 359, 432]], color: C.cg, rad: 22 }, { from: 297, to: 359, r: [[136, 688, 332, 86]], color: C.cg, rad: 14 },
        { from: 374, to: 400, r: [[124, 269, 355, 112]], color: C.red, rad: 14 }, { at: [fly + 24, POP], r: [line], color: C.red, rad: 24, hold: true },
        { at: [POP, DUE - 8], r: [], hold: true }, { at: [DUE, FORM - 4], r: [[1529, 231, 242, 99]], color: C.red, rad: 12 }, { at: [FORM, END], r: [], hold: true }]} />
      <Report />
      {/* 메모에서 긴급이 된 말을 크게 */}
      {p > 0 && <div style={{ position: 'absolute', left: 600, top: 330, width: 1168, boxSizing: 'border-box', background: '#fff', borderRadius: 34, padding: '40px 54px', boxShadow: '0 30px 80px rgba(60,30,120,.3)', ...up(p, 26) }}>
        <div style={{ fontSize: 34, fontWeight: 800, color: C.cg }}>생활지원사 메모 · 권순옥 어르신</div>
        <div style={{ fontSize: 58, fontWeight: 800, letterSpacing: -2.5, lineHeight: 1.5, marginTop: 12 }}>어르신 댁에 가 보니 화장실 앞에<br /><span style={{ background: 'linear-gradient(#FFE45C,#FFE45C) no-repeat 0 78% / 100% 62%', backgroundSize: `${mark * 100}% 62%`, padding: '0 8px', marginLeft: -8 }}>넘어져 계셨습니다.</span></div>
      </div>}
      <Carry from={fly - 2} to={fly + 30} p1={[301, 325]} p2={[1150, 191]} color={C.red}>긴급 · 넘어져 계셨습니다</Carry>
      <Popup />
      <BigCard from={DUE + 3} to={FORM} cx={1030} top={380} w={860} small="정해 둔 규칙에 따라 알려 줘요" color={C.red}>유선 보고 <span style={{ color: C.red }}>1일 남음</span><br />서류 보고 <span style={{ color: C.red }}>3일 남음</span></BigCard>
      {[[4, 72, '서식 제13호 특이사항 보고', PURPLE, <>보고서 초안이<br />준비돼요</>], [76, 130, '제출도 사람이 직접 해요', C.red, <><span style={{ color: C.red }}>신고와 전화는</span><br />사람이 먼저</>],
        [150, 280, '장소 · 일시 · 최초발견자', C.sw, <>확인한 사실은<br />전담복지사가<br />채워요</>], [290, 358, '생활지원사 메모가 이어져요', PURPLE, <>AI가 쓴<br />상세내용 초안</>]].map(([a, b, small, color, text]) => <BigCard key={a} from={FORM + a} to={FORM + b} cx={846} top={300} w={540} small={small} color={color}>{text}</BigCard>)}
      <Sequence from={8} layout="none"><Audio src={staticFile('voice_clova/s5_memo.mp3')} /></Sequence>
      {/* 글자가 적힐 때만 타자 소리 */}
      {[[206, 24], [240, 24], [268, 12]].map(([a, n]) => <Sequence key={a} from={FORM + a} durationInFrames={n} layout="none"><Audio src={staticFile('hr/keys.wav')} volume={0.8} /></Sequence>)}
      <Source label="참고">{REC_NOTE} · 긴급은 AI 판단이 아니라 정해 둔 규칙이에요</Source>
    </>
  );
};

export default function H5() {
  return <><Sequence durationInFrames={N} layout="none"><Fall /></Sequence><Sequence from={N} layout="none"><Main /></Sequence></>;
}
