// 8장면 · 마무리 · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
import React from 'react';
import { Bg, Char, Todo, useLine } from './공통.jsx';

// 이 장면의 시간 (초): 첫 문장 앞 · 문장 사이 · 마지막 문장 뒤. 앱 화면을 더 보여 주고 싶으면 늘려요
export const timing = { lead: 0.6, tail: 2.4, caption: false };

export default function S8({ lines }) {
  const { f, i, t } = useLine(lines); // f: 장면 프레임, i: 지금 문장 번호(0부터), t: 그 문장이 시작된 뒤 프레임
  return (
    <>
      <Bg />
      <Char src="manager_4" x={200} h={640} />
      <Todo n={8} who="해나" name="마무리" list={["작은 글씨: 판단과 결정은 언제나 사람이 해요.", "가상 데이터 안내 · 클로바 음성 출처"]} />
    </>
  );
}
