// 1장면 · 문제 상황 (As-is) · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
import React from 'react';
import { Bg, Char, Todo, useLine } from './공통.jsx';

// 이 장면의 시간 (초): 첫 문장 앞 · 문장 사이 · 마지막 문장 뒤. 앱 화면을 더 보여 주고 싶으면 늘려요
export const timing = { lead: 0.4, gaps: [0.3, 0.3, 0.3], tail: 1 };

export default function S1({ lines }) {
  const { f, i, t } = useLine(lines); // f: 장면 프레임, i: 지금 문장 번호(0부터), t: 그 문장이 시작된 뒤 프레임
  return (
    <>
      <Bg />
      <Char src="worker_1" x={200} h={640} />
      <Todo n={1} who="해나" name="문제 상황 (As-is)" list={["참고그림/1장면 3장을 오려서 써요", "밝은 얼굴 → 지친 얼굴", "1장면_As-is_조건.md 6절 순서"]} />
    </>
  );
}
