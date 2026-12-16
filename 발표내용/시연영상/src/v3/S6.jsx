// 6장면 · 쌓인 변화 → 연계 제안 · 만드는 사람: 혜림 (다른 사람은 고치지 않아요)
import React from 'react';
import { Bg, AppFrame, Todo, useLine } from './공통.jsx';

// 이 장면의 시간 (초): 첫 문장 앞 · 문장 사이 · 마지막 문장 뒤. 앱 화면을 더 보여 주고 싶으면 늘려요
export const timing = { lead: 0.4, gaps: [1, 1, 1.5], tail: 2 };

export default function S6({ lines }) {
  const { f, i, t } = useLine(lines); // f: 장면 프레임, i: 지금 문장 번호(0부터), t: 그 문장이 시작된 뒤 프레임
  return (
    <>
      <Bg />
      <AppFrame kind="monitor" x={50} h={600} y={190} />
      <Todo n={6} who="혜림" name="쌓인 변화 → 연계 제안" list={["녹화: rec/v3_s6_sw.mp4", "최근 4주 중 3주", "기관·정책 → 채택"]} />
    </>
  );
}
