// 6장면 · 쌓인 변화 → 연계 제안 (앱 화면 사진으로 만든 것). 혜림의 S6가 오면 V3.jsx에서 바꿔 끼워요
// 음성 안의 때: 1) 변화가 1.58 · 2) 최근 1.66, 식사량이 3.44 · 3) 기관 1.1, 정책 1.9 · 4) 전담복지사가 0.7
import React from 'react';
import { C, Source, ease, useLine } from './공통.jsx';
import { Mood, NOTE, PURPLE, Screen, Side, at } from './사진틀.jsx';

export const timing = { lead: 0.4, gaps: [0.9, 1.4, 1.2], tail: 2.8 };

export default function S6({ lines }) {
  const { f } = useLine(lines);
  const [l1, l2, l3, l4] = lines, [b, c, d] = [l2.from, l3.from, l4.from], pol = at(l3, 2.0), pick = at(l4, 1.3);
  const tag = '전담복지사 컴퓨터', ink = C.ink;
  return (
    <>
      <Mood />
      <Side items={[
        { from: 0, to: b, tag, tagColor: PURPLE, title: [[['쌓인', ink], ['기록에서', ink]], [['변화가', PURPLE], ['보여요', ink]]], desc: '지난 기록과 비교해요' },
        { from: b, to: c, tag, tagColor: PURPLE, title: [[['식사량,', ink], ['최근', ink]], [['4주 중 3주', PURPLE], ['나빠짐', ink]]], desc: '배끝분 어르신 (가상 인물)' }]} />
      {f < b && <Screen x={770} y={60} w={1060} h={780} shots={[{ at: 0, src: 's6_today' }]} cam={[{ x: 654, y: 138, w: 772 }]} focus={[{ from: at(l1, 1.58) - 4, to: 1e6, r: [667.2, 244.7, 730.4, 68.4], rad: 22 }]} />}
      {f >= b && f < c && <>
        <Screen x={880} y={150} w={920} h={206} shots={[{ at: 0, src: 's6_today' }]} cam={[{ x: 236, y: 692.5, w: 386.6 }]} />
        {['3주 전', '2주 전', '지난주', '이번 주'].map((t, n) => {
          const p = ease(f, at(l2, 1.66) + n * 9, at(l2, 1.66) + n * 9 + 8), on = n > 0;
          return <div key={t} style={{ position: 'absolute', left: 880, top: 450 + n * 100, width: 920, height: 86, borderRadius: 24, background: on ? '#F1E8FF' : '#fff', boxShadow: '0 10px 26px rgba(70,40,130,.10)', display: 'flex', alignItems: 'center', fontSize: 40, fontWeight: 800, letterSpacing: -1.5, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
            <span style={{ width: 230, paddingLeft: 44, color: C.sub }}>{t}</span><span style={{ width: 22, height: 22, borderRadius: 99, background: on ? PURPLE : '#D6CFE3', marginRight: 28 }} /><span style={{ color: on ? PURPLE : C.sub }}>{on ? '▼ 나빠짐' : '평소대로'}</span></div>;
        })}
      </>}
      {f >= c && <Screen x={190} y={24} w={1540} h={822} shots={[{ at: 0, src: 's6_link' }, { at: pick + 3, src: 's6_confirm' }]} cam={[{ x: 232, y: 246, w: 1178 }]}
        focus={[{ from: at(l3, 0.9), to: pol, r: [259.4, 366.5, 1122.8, 209], rad: 18, pad: 3, label: '기관' }, { from: pol, to: d - 4, r: [244, 594.5, 1153.6, 275.7], rad: 22, pad: 2, label: '정책' },
          { from: d, to: pick + 3, hold: true, r: [1199.4, 374.7, 171, 45.5], rad: 30 }, { from: pick + 6, to: 1e6, r: [259.4, 381.4, 1122.8, 201.7], rad: 18, pad: 3, color: C.green }]}
        taps={[{ at: pick, x: 1284.9, y: 397.5 }]} />}
      <Source label="참고">{NOTE}</Source>
    </>
  );
}
