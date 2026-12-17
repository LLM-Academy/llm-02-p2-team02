// 3장면 · 말하면 업무일지 초안 (앱 화면 사진으로 만든 것). 혜림의 S3가 오면 V3.jsx에서 바꿔 끼워요
// 음성 안의 때: 1) 휴대폰에 1.68 · 2) 빠진 이유가 1.88, 한 번 더 3.48 · 3) 근거가 된 말을 1.56, 함께 2.8 · 4) 업무일지 1.72
import React from 'react';
import { AiNote, AiTime, C, Source, ease, useLine } from './공통.jsx';
import { Mood, NOTE, PURPLE, Screen, Side, at } from './사진틀.jsx';

export const timing = { lead: 0.4, gaps: [2.2, 2.6, 2.4], tail: 2.4 };
// 생활지원사 메모 (rec_s3.mjs의 문장 그대로)
const MEMO = '어르신 아침에 끓여 둔 죽이 반 넘게 남아 있었고요, 어제 점심은 안 드셨다고 하세요. 틀니 끼면 잇몸이 아프다고 하십니다. 이번 주는 경로당에 한 번도 안 가셨대요. 평소보다 말씀이 적으셨어요.';

export default function S3({ lines }) {
  const { f } = useLine(lines);
  const [l1, l2, l3, l4] = lines, [b, c, d] = [l2.from, l3.from, l4.from];
  const say = at(l1, 1.68), done = b - 8, opt = at(l2, 3.48), ev = at(l3, 1.56), ev2 = at(l3, 2.8), save = at(l4, 1.1);
  const typed = MEMO.slice(0, Math.max(0, Math.round(((f - say) / (done - 26 - say)) * MEMO.length)));
  const tag = '생활지원사 휴대폰', ink = C.ink;
  return (
    <>
      <Mood />
      <Side items={[
        { from: 0, to: b, tag, title: [[['방문 뒤', ink]], [['30초,', C.cg], ['말하기', C.cg]]], desc: '들은 것, 본 것을 말로 남겨요' },
        { from: b, to: c, tag, title: [[['AI가', PURPLE], ['빠진', ink]], [['이유를', ink], ['물어요', ink]]], desc: '고르기만 하면 돼요' },
        { from: c, to: d, tag, title: [[['근거가', PURPLE], ['된', PURPLE]], [['말을', ink], ['함께', ink]]], desc: '정리한 내용마다 붙여요' },
        { from: d, tag, title: [[['업무일지', PURPLE]], [['초안', PURPLE], ['완성', ink]]], desc: '확인하고 저장하면 끝이에요' }]} />
      <Screen kind="phone" x={820} y={62} w={950} h={812}
        shots={[{ at: 0, src: 's3_memo' }, { at: b, src: 's3_ask' }, { at: c, src: 's4_before' }, { at: save + 3, src: 's3_log' }]}
        cam={[{ x: 0, y: 526, w: 430 }, { at: b, x: 0, y: 303, w: 430, cut: true }, { at: c, x: 0, y: 396, w: 430, cut: true }, { at: d - 12, x: 0, y: 532, w: 430 }, { at: save + 3, x: 0, y: 400, w: 430, cut: true }]}
        focus={[{ from: say - 4, to: done - 20, r: [31, 582, 368, 96], rad: 16 }, { from: done - 20, to: b, hold: true, r: [192, 838, 222, 48], rad: 30 },
          { from: at(l2, 1.88) - 4, to: opt, r: [12, 311.5, 406, 357], rad: 24, pad: 1 }, { from: opt, to: c, r: [23, 537.5, 188, 56], rad: 22 },
          { from: at(l3, 0.2), to: ev, r: [16, 509.3, 398, 140.3], rad: 16 }, { from: ev, to: ev2, r: [31, 557.3, 240, 18.1], rad: 6 }, { from: ev2, to: d - 12, r: [31, 618.4, 240, 18.1], rad: 6 },
          { from: d, to: save + 3, hold: true, r: [16, 838, 398, 48], rad: 30 }, { from: at(l4, 1.72), to: 1e6, r: [25, 489.6, 380, 64], rad: 12 }]}
        taps={[{ at: done, x: 303, y: 862 }, { at: opt + 20, x: 46, y: 565 }, { at: save, x: 215, y: 862 }]}>
        {(k) => f < b && <div style={{ position: 'absolute', left: 31 * k, top: 582.2 * k, width: 368 * k, height: 96 * k, boxSizing: 'border-box', borderRadius: 16 * k, background: '#fff', border: '3px solid #C9BBF2', padding: `${5 * k}px ${12 * k}px`, fontSize: 14.2 * k, lineHeight: 1.3, fontWeight: 600, color: C.ink }}>{typed}<span style={{ color: C.cg, opacity: f % 16 < 9 ? 1 : 0 }}>|</span></div>}
      </Screen>
      {f >= b && f < c && <><AiTime x={120} y={720} p={ease(f, b + 10, b + 18)} /><AiNote x={124} y={812} size={22} p={ease(f, b + 14, b + 22)} /></>}
      <Source label="참고">{NOTE}</Source>
    </>
  );
}
