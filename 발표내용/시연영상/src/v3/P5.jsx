// 5장면 · 긴급은 규칙으로 먼저 (앱 화면 사진으로 만든 것). 혜림의 S5가 오면 V3.jsx에서 바꿔 끼워요
// 음성 안의 때: 1) 규칙에 1.6, 긴급으로 2.66, 맨 위에 3.8 · 2) 보고 기한 0, 특이사항 0.8, 초안도 2.22 · 3) 사람이 1.2
import React from 'react';
import { C, Source, ease, useLine } from './공통.jsx';
import { Fly, Mood, NOTE, Name, PURPLE, Screen, Side, at } from './사진틀.jsx';

export const timing = { lead: 0.4, gaps: [1.9, 2.4], tail: 2.4 };

export default function S5({ lines }) {
  const { f } = useLine(lines);
  const [l1, l2, l3] = lines, tap = at(l1, 1.3), saved = tap + 3, hit = at(l1, 2.66), cut = l2.from - 12, doc = at(l2, 1.5), c = l3.from;
  const ink = C.ink;
  return (
    <>
      <Mood red={ease(f, hit, hit + 10)} />
      {f < cut && <>
        <Name x={90} color={C.cg}>생활지원사 휴대폰</Name><Name x={745} color={PURPLE}>전담복지사 컴퓨터</Name>
        <Screen kind="phone" x={102} y={126} w={530} h={744} shots={[{ at: 0, src: 's5_memo' }, { at: saved, src: 's5_saved' }]}
          cam={[{ x: 0, y: 296, w: 430 }, { at: saved, x: 0, y: 90, w: 430, cut: true }]}
          focus={[{ from: 3, to: tap - 14, r: [31, 582.2, 368, 96], rad: 16 }, { from: tap - 14, to: saved, hold: true, r: [192.2, 838, 221.8, 48], rad: 30 }, { from: saved + 2, to: hit + 4, r: SAVED, rad: 12, color: C.green }]} dims={[[hit - 4, 1e6]]}
          taps={[{ at: tap, x: 303, y: 862 }]} />
        <Screen x={745} y={112} w={1085} h={728} color={C.red} shots={[{ at: 0, src: 's4_wait' }, { at: hit, src: 's5_popup' }]}
          cam={[{ x: 400, y: 235, w: 640 }]} focus={[{ from: hit, to: 1e6, r: [468, 264.3, 504, 371.4], rad: 18, pad: 3 }]} dims={[[0, hit + 14]]} />
        <Fly from={saved + 4} to={hit} x1={640} x2={1200} y={430} color={C.red} />
      </>}
      {f >= cut && <>
        <Side items={[
          { from: cut, to: doc, tag: '전담복지사 컴퓨터', tagColor: PURPLE, title: [[['보고', C.red], ['기한이', C.red]], [['바로', ink], ['보여요', ink]]], desc: '정해 둔 규칙에 따라 알려 줘요' },
          { from: doc, to: c, tag: '전담복지사 컴퓨터', tagColor: PURPLE, title: [[['보고서', C.red]], [['초안도', C.red], ['준비', ink]]], desc: '서식 제13호 특이사항 보고' },
          { from: c, tag: '전담복지사 컴퓨터', tagColor: PURPLE, title: [[['신고·전화는', C.red]], [['사람이', ink], ['먼저', ink]]], desc: '제출도 사람이 직접 해요' }]} />
        <Screen x={770} y={60} w={1060} h={780} color={C.red} shots={[{ at: 0, src: 's5_list' }, { at: doc, src: 's5_13' }]}
          cam={[{ x: 520, y: 70, w: 900 }, { at: cut + 2, x: 800, y: 60, w: 620 }, { at: doc, x: 757, y: 0, w: 500, cut: true }, { at: at(l3, 0.1) - 4, x: 757, y: 0, w: 683 }]}
          focus={[{ from: l2.from, to: doc - 2, r: [1132, 158.8, 252, 89.2], rad: 12 }, { from: doc + 2, to: at(l3, 0.1), r: [775.8, 36.1, 311.4, 26.5], rad: 8 }, { from: at(l3, 0.1), to: 1e6, r: [775.8, 85.2, 644.4, 55.7], rad: 12 }]} />
      </>}
      <Source label="참고">{NOTE}</Source>
    </>
  );
}
const SAVED = [16, 190.8, 398, 65.4];
