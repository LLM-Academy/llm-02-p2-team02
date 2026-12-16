// 2장면 · 오늘, 배끝분 어르신 · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
import React from 'react';
import { Bg, Char, Todo, useLine } from './공통.jsx';

// 이 장면의 시간 (초): 첫 문장 앞 · 문장 사이 · 마지막 문장 뒤. 앱 화면을 더 보여 주고 싶으면 늘려요
export const timing = { lead: 0.4, gaps: [0.3], tail: 0.8 };

export default function S2({ lines }) {
  const { f, i, t } = useLine(lines); // f: 장면 프레임, i: 지금 문장 번호(0부터), t: 그 문장이 시작된 뒤 프레임
  return (
    <>
      <Bg />
      <Char src="bae_2" x={200} h={640} />
      <Todo n={2} who="해나" name="오늘, 배끝분 어르신" list={["식사량: 최근 4주 중 3주", "배끝분 어르신 (83세, 가상 인물)"]} />
    </>
  );
}
