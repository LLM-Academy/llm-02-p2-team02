// 생활지원사 화면의 방문 전 알림 (신은혜 12/14 요청 · 만드는 곳: lib/server/caregiverTodos.ts)
// GET → 맡은 어르신들의 아직 안 끝난 "다음 방문 확인" 할 일 CaregiverTodo[]
//       [{ elderId, date: "12/14", topic, text, missed?: "12/15" }]
// 틀은 확인 요청(app/api/caregiver-requests, PR #7)과 같아요. DB 도구는 두 브랜치에 똑같이 있는 lib/d1.ts 를 바로 써요.
import { connection } from "next/server";
import { hasDatabase, runSql } from "@/lib/d1.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { openTodos, type TodoDeps } from "@/lib/server/caregiverTodos.ts";

/** 이 화면을 쓰는 생활지원사. 로그인이 생기기 전까지는 한 분이에요 (확인 요청 주소와 같은 값) */
const CAREGIVER_ID = "W-01";
const deps: TodoDeps = {
  workerId: CAREGIVER_ID,
  run: async <Row,>(sql: string, params: (string | number | null)[]) => {
    if (!hasDatabase()) throw new UserError("DB가 연결돼 있지 않아요.", 503);
    return runSql<Row>(sql, params as string[]);
  },
};

export async function GET() {
  await connection(); // 열 때마다 새로 읽어요 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    return Response.json(await openTodos(deps));
  } catch (e) {
    return errorResponse(e);
  }
}
