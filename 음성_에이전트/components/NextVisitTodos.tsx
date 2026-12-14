"use client";

import { useEffect, useState } from "react";
import type { Todo } from "@/lib/todos.ts";

// 방문 전 알림 (9단계, 신은혜). 어르신을 고르면 메모 칸 위에 지난번에 "다음 방문 때 확인"하기로 한 일을 보여 줘요.
// 못 읽어도 기록은 남길 수 있어야 해서, 문제가 생기면 작게 알리기만 해요.
// 방문일이 오늘일 때만 보여 줘요. 지난 날짜로 밀린 기록을 남길 때는 이미 다녀온 방문이라 숨겨요 (12/14 신은혜 결정, VoiceRecord.tsx에서 골라요).
// 이야기가 안 나온 일은 오래돼도 숨기지 않아요. 놓치지 않게 하려는 기능이라서요 (12/14 신은혜 결정).

const short = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`; // 2026-12-04 → 12/4

export default function NextVisitTodos({ elderId }: { elderId: string }) {
  const [state, setState] = useState<{ id: string; todos: Todo[] | null; failed: boolean }>({ id: "", todos: null, failed: false });

  useEffect(() => {
    let alive = true; // 어르신을 빨리 바꾸면 늦게 온 앞 어르신의 답은 버려요
    fetch("/api/todos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ elderId }) })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (alive) setState({ id: elderId, todos: data.todos, failed: false });
      })
      .catch(() => alive && setState({ id: elderId, todos: null, failed: true }));
    return () => { alive = false; };
  }, [elderId]);

  if (state.id !== elderId) return null; // 아직 읽는 중
  if (state.failed) return <div className="notice">지난번에 확인하기로 한 일을 불러오지 못했어요. 기록은 그대로 남길 수 있어요.</div>;
  if (!state.todos?.length) {
    // 확인할 일이 없을 때도 작게 알려 줘요. 칸이 없으면 "안 불러온 건지, 없는 건지" 헷갈리니까요 (12/14 신은혜 결정)
    return (
      <div className="todos todos-empty" role="note">
        <b>📌 이번에 확인할 것</b>
        <span className="todos-sub">지난 기록에서 다음 방문 때 확인하기로 한 일이 없어요.</span>
      </div>
    );
  }

  return (
    <div className="todos" role="note">
      <b>📌 이번에 확인할 것</b>
      <span className="todos-sub">지난 기록에서 다음 방문 때 확인하기로 한 일이에요.</span>
      <ul>
        {state.todos.map((t, i) => (
          <li key={i}>
            {t.할_일} <span className="todos-date">({short(t.일자)} 기록{t.항목 !== "기타" ? ` · ${t.항목}` : ""})</span>
            {t.놓침 && <span className="todos-missed"> {short(t.놓침)} 방문 때 확인 못 함</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
