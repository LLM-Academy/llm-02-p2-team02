// 4장면 · 저장하면 바로 도착 (앱 화면 사진으로 만든 것). 혜림의 S4가 오면 V3.jsx에서 바꿔 끼워요
// 음성 안의 때: 1) 저장하는 순간 0~1.08, 전담복지사 화면에 1.6, 끝 3.92
import React from 'react';
import { C, Source, useLine } from './공통.jsx';
import { Fly, Mood, NOTE, Name, PURPLE, Screen, at } from './사진틀.jsx';

export const timing = { lead: 0.5, gaps: [1.2], tail: 2.6 };

export default function S4({ lines }) {
  useLine(lines);
  const [l1, l2] = lines, save = at(l1, 0.7), saved = save + 3, hit = at(l1, 1.6), b = l2.from;
  return (
    <>
      <Mood />
      <Name x={90} color={C.cg}>생활지원사 휴대폰</Name><Name x={745} color={PURPLE}>전담복지사 컴퓨터</Name>
      <Screen kind="phone" x={102} y={126} w={530} h={744} shots={[{ at: 0, src: 's4_before' }, { at: saved, src: 's3_log' }]}
        cam={[{ x: 0, y: 296, w: 430 }, { at: saved, x: 0, y: 90, w: 430, cut: true }]}
        focus={[{ from: 0, to: saved, hold: true, r: [16, 838, 398, 48], rad: 30 }, { from: saved + 2, to: hit + 4, r: [16, 137.8, 398, 43.7], rad: 12, color: C.green }]} dims={[[hit - 4, 1e6]]}
        taps={[{ at: save, x: 215, y: 862 }]} />
      <Screen x={745} y={112} w={1085} h={728} shots={[{ at: 0, src: 's4_wait' }, { at: hit, src: 's4_arrive' }, { at: b - 6, src: 's6_today' }]}
        cam={[{ x: 660, y: 380, w: 770 }, { at: b - 6, x: 654, y: 190, w: 770, cut: true }]}
        focus={[{ from: hit, to: b - 8, r: [1008, 788.4, 414, 43.2], rad: 12 }, { from: b, to: 1e6, r: [678.5, 374.5, 347.5, 322.5], rad: 20, pad: 2 }]} dims={[[0, hit + 14]]} />
      <Fly from={saved} to={hit} x1={640} x2={1150} y={430} />
      <Source label="참고">{NOTE}</Source>
    </>
  );
}
