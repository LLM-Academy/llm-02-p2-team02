// 6장면 · 쌓인 기록 → 변화 → 연계 제안 (혜림 영상 + 해나 무드). 앱 화면은 처음부터 끝까지 같은 크기예요
import React from 'react';
import { Img, staticFile } from 'remotion';
import { C, Source } from './공통.jsx';
import { Mood, PURPLE } from './사진틀.jsx';
import { BigCard, REC_NOTE, Rec, Tag, plan, speak } from './혜림틀.jsx';

// 앞부분은 뒷부분(263~)과 같은 크기로 맞춰요. 확대·축소되는 곳(0~92, 147~262)은 쓰지 않아요
const Z = [1.1200, -194.4, -104.5];
const P = plan([[97, 97, 62, Z], [97, 146, 50, Z], [146, 146, 170, Z], [263, 288, 54], [288, 297], [297, 348, 52], [348, 380], [380, 387], [387, 443, 70]]);
export const fixed = { frames: P.frames, lines: (all) => speak(all, [8, 112, 282, 397]) };

export default function H6() {
  return (
    <>
      <Mood />
      <div style={{ position: 'absolute', left: 136, top: 300, width: 268, textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: C.cg, color: '#fff', fontSize: 28, fontWeight: 800, letterSpacing: -1, padding: '6px 20px', borderRadius: 99 }}>다시</div>
        <div style={{ fontSize: 50, fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.2, marginTop: 10 }}>배끝분<div style={{ fontSize: 34 }}>어르신</div></div>
        <Img src={staticFile('char/bae_4.png')} style={{ height: 330, marginTop: 14 }} />
      </div>
      <Tag cx={1106} color={PURPLE}>전담복지사</Tag>
      {/* 이름표 자리를 만들려고 화면을 조금 줄이고, 어르신 그림과 함께 가운데에 오게 오른쪽으로 옮겼어요 (장면 내내 같은 크기) */}
      <div style={{ position: 'absolute', inset: 0, transform: 'translateX(146px) scale(.93)', transformOrigin: '960px 880px' }}>
      <Rec src="hr/s6.mp4" plan={P} devs={['pc6']} focus={[
        { at: [6, 60], r: [[379, 554, 712, 293]], color: C.cg, rad: 14 }, { at: [118, 280], r: [[405, 270, 1182, 218]], rad: 14 },
        { from: 263, to: 288, r: [[389, 264, 1194, 225]], rad: 14 }, { from: 297, to: 348, r: [[389, 521, 1191, 326]], rad: 14 },
        { from: 357, to: 380, r: [[1374, 270, 202, 58]], rad: 18, color: C.sw }, { from: 387, to: 1e6, r: [[390, 270, 1189, 223]], rad: 14, color: C.green }]} />
      <BigCard from={10} to={62} cx={960} top={230} w={900} small="방문 · 전화" color={C.cg}>생활지원사가 남긴 기록</BigCard>
      <BigCard from={150} to={280} cx={960} top={600} w={1000} small="쌓인 기록에서 찾은 변화" color={PURPLE}>식사량 최근 <span style={{ color: C.red }}>4주 중 3주 나빠짐</span></BigCard>
      </div>
      <Source label="참고">{REC_NOTE}</Source>
    </>
  );
}
