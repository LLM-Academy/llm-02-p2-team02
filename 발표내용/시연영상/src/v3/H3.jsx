// 3장면 · 말하면 업무일지 (혜림 영상 + 해나 무드). 오른쪽 글은 혜림 구성을 그대로 따랐어요
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, Source, ease } from './공통.jsx';
import { Mood, PURPLE } from './사진틀.jsx';
import { Auri, Words } from './S1b.jsx';
import { REC_NOTE, Rec, plan, speak } from './혜림틀.jsx';

const P = plan([[0, 715]]);
export const fixed = { frames: P.frames, lines: (all) => speak(all, [8, 173, 354, 525]) };
const MEMO = '어르신 아침에 끓여 둔 죽이 반 넘게 남아 있었고요, 어제 점심은 안 드셨다고 하세요. 틀니 끼면 잇몸이 아프다고 하십니다. 이번 주는 경로당에 한 번도 안 가셨대요. 평소보다 말씀이 적으셨어요.';
const STEPS = ['메모', '이유 묻기', '근거', '업무일지', '완료'], AT = [0, 171, 333, 561, 653];
const PAGES = [
  [[['말하기', C.cg]], '방문을 마치고 휴대폰에 말해요'],
  [[['빠진 이유만', C.cg], ['물어요', C.ink]], '버튼을 골라 답해요'],
  [[['근거가 된 말을', C.cg], ['함께', C.ink]], '정리한 내용마다 붙어 있어요'],
  [[['업무일지가', C.cg], ['작성돼요', C.ink]], '서식 제10호 모양이에요'],
  [[['기록', C.green], ['완료', C.green]], '확인하고 [완료]를 누르면 끝나요'],
];
const card = { position: 'absolute', left: 640, width: 1150, boxSizing: 'border-box', background: '#fff', borderRadius: 26, padding: '22px 36px', boxShadow: '0 16px 44px rgba(70,40,130,.16)' };
const Card = ({ top, p, children }) => p > 0 && <div style={{ ...card, top, opacity: p, transform: `translateY(${(1 - p) * 22}px)` }}>{children}</div>;
const small = { fontSize: 32, fontWeight: 700, letterSpacing: -1, color: C.sub }, big = { fontSize: 42, fontWeight: 800, letterSpacing: -1.5, marginTop: 6, whiteSpace: 'nowrap' };
const Ev = ({ top, p, name, v, say }) => <Card top={top} p={p}><div style={small}>{name} <b style={{ color: C.red }}>{v}</b></div><div style={big}><span style={{ color: C.cg }}>근거</span> “{say}”</div></Card>;

export default function H3() {
  const f = useCurrentFrame(), s = P.src(f), k = AT.filter((a) => s >= a).length - 1, at = P.out(AT[k]);
  const typed = MEMO.slice(0, Math.max(0, Math.round(((s - 30) / 110) * MEMO.length)));
  return (
    <>
      <Mood />
      <Rec src="hr/s3.mp4" plan={P} devs={['phone3']} dx={-200} focus={[
        { from: 8, to: 150, r: [[344, 250, 373, 436]], color: C.cg, rad: 22 }, { from: 150, to: 170, r: [[509, 824, 211, 44]], color: C.cg, rad: 24, glide: true },
        { from: 178, to: 242, r: [[341, 330, 381, 335]], color: C.cg, rad: 22 }, { from: 242, to: 316, r: [[341, 371, 381, 432]], color: C.cg, rad: 22, glide: true }, { from: 316, to: 333, r: [[341, 822, 381, 46]], color: C.cg, rad: 24, glide: true },
        { from: 387, to: 420, r: [[348, 217, 366, 136]], color: C.cg, rad: 14 }, { from: 423, to: 459, r: [[348, 399, 366, 100]], color: C.cg, rad: 14 },
        { from: 535, to: 557, r: [[344, 822, 376, 46]], color: C.cg, rad: 24 }, { from: 573, to: 639, r: [[340, 262, 379, 470]], color: C.cg, rad: 12 }]} />
      <Auri cx={1720} cy={130} size={150} t={f / 24} look={-0.6} blink={f % 80 < 5 ? 1 : 0} shadow={0.6} />
      <div key={k} style={{ position: 'absolute', left: 640, top: 60 }}>
        <div style={{ display: 'inline-block', background: C.cg, color: '#fff', fontSize: 32, fontWeight: 800, letterSpacing: -1, padding: '8px 26px', borderRadius: 99 }}>생활지원사 휴대폰</div>
        <Words at={at} words={PAGES[k][0]} gap={3} style={{ fontSize: 96, fontWeight: 900, letterSpacing: -5, lineHeight: 1.25, marginTop: 12 }} />
        <div style={{ ...small, fontSize: 38, marginTop: 6, opacity: ease(f, at + 8, at + 16) }}>{PAGES[k][1]}</div>
      </div>
      {k === 0 && <Card top={350} p={ease(s, 30, 38)}><div style={small}>말한 내용이 그대로 적혀요</div><div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1.2, lineHeight: 1.5, height: 228, marginTop: 8 }}>{typed}{s < 150 && <span style={{ color: C.cg }}>|</span>}</div></Card>}
      {k === 1 && <><Card top={350} p={ease(s, 178, 186)}><div style={small}>AI가 물어요</div><div style={big}>어르신이 이유를 말씀하셨나요?</div></Card>
        <Card top={520} p={ease(s, 222, 230)}><div style={small}>버튼으로 답해요</div><div style={{ ...big, color: PURPLE }}>✓ 외롭다고 하세요</div></Card></>}
      {k === 2 && <><Ev top={350} p={ease(s, 387, 395)} name="한 끼 양" v="소량" say="끓여 둔 죽이 반 넘게 남아 있었고요" /><Ev top={520} p={ease(s, 423, 431)} name="식사기능·치아" v="나쁨" say="틀니 끼면 잇몸이 아프다고 하십니다" /></>}
      {k === 3 && <Card top={350} p={ease(s, 573, 581)}><div style={small}>업무내용 한 줄 요약 · <b style={{ color: PURPLE }}>AI 작성</b></div><div style={{ ...big, fontSize: 40, lineHeight: 1.5 }}>안부 확인. 식사량 감소(죽 반 이상 남김, 전날 점심 거름).<br />틀니 통증 호소. 경로당 미이용. 말수 감소.</div></Card>}
      {/* 다섯 걸음 */}
      <div style={{ position: 'absolute', left: 690, top: 706, width: 1050, height: 150 }}>
        {STEPS.map((name, n) => { const done = n < k || k === 4, now = n === k && !done, x = n * 245; return <React.Fragment key={name}>
          {n < 4 && <div style={{ position: 'absolute', left: x + 72, top: 33, width: 173, height: 6, background: n < k ? C.green : '#DDD3EE' }} />}
          <div style={{ position: 'absolute', left: x, top: 0, width: 72, height: 72, borderRadius: 99, background: done ? C.green : now ? C.cg : '#E3DAF2', color: done || now ? '#fff' : C.sub, display: 'grid', placeItems: 'center', fontSize: 36, fontWeight: 900 }}>{done ? '✓' : n + 1}</div>
          <div style={{ position: 'absolute', left: x - 64, width: 200, top: 84, textAlign: 'center', fontSize: 32, fontWeight: now ? 900 : 700, letterSpacing: -1, color: now ? C.ink : C.sub }}>{name}</div>
        </React.Fragment>; })}
      </div>
      <Source label="참고">{REC_NOTE}</Source>
    </>
  );
}
