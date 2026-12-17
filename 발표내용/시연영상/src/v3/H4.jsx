// 4장면 · 저장하면 바로 도착 (혜림 영상 + 해나 무드). 앱 화면은 크기를 바꾸지 않고, 크게 볼 글은 카드로 띄워요
import React from 'react';
import { C, Source } from './공통.jsx';
import { Mood, PURPLE } from './사진틀.jsx';
import { Arrow, BigCard, Carry, REC_NOTE, Rec, Tag, plan, speak } from './혜림틀.jsx';

const P = plan([[0, 102], [102, 102, 148]]); // 혜림 영상의 확대 부분(103~)은 쓰지 않고 102에서 멈춰요
export const fixed = { frames: P.frames, lines: (all) => speak(all, [8, 166]) };
export default function H4() {
  return (
    <>
      <Mood />
      <Tag cx={301} color={C.cg}>생활지원사</Tag><Tag cx={1184} color={PURPLE}>전담복지사</Tag>
      <Rec src="hr/s4.mp4" plan={P} devs={['phone', 'pc']} focus={[
        { from: 0, to: 34, r: [[124, 825, 355, 52]], rad: 26, color: C.cg }, { at: [66, 1e6], r: [[754, 612, 616, 82]], rad: 14 }]}>
        <Arrow P={P} from={29} to={100} color={C.green} />{/* 혜림 영상 속 화살표와 같은 자리라서 덮어 줘요 */}
      </Rec>
      <Carry from={34} to={70} p1={[301, 780]} p2={[1062, 652]} color={C.cg}>배끝분 어르신 기록</Carry>
      <BigCard from={88} to={1e6} cx={1184} top={196} w={1080} small="생활지원사가 방금 남긴 기록 · 배끝분 어르신" color={PURPLE}>“끓여 둔 죽이 반 넘게 남아 있었고요,<br />어제 점심은 안 드셨다고 하세요.”</BigCard>
      <Source label="참고">{REC_NOTE}</Source>
    </>
  );
}
