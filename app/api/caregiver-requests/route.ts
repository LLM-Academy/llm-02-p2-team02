// 생활지원사 화면의 확인 요청 (신은혜 12/14 · 만드는 곳: lib/server/caregiverRequests.ts)
// GET  → 열린 요청 목록 CheckRequest[] (화면의 setReqs 에 그대로 넣을 수 있는 모양)
// POST { elderId, topic, text } → 답을 넣고 요청을 닫아요. 남은 열린 요청 목록 CheckRequest[] 를 돌려줘요
//      같은 요청에 두 번 답하면 409, 다른 생활지원사 어르신이면 404, 답이 비었으면 400
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { answerRequest, openRequests, type ReqDeps } from "@/lib/server/caregiverRequests.ts";
import { bodyOf, NOTE_TOPICS, nowIso, q } from "@/lib/server/sw.ts";

/** 이 화면을 쓰는 생활지원사. 로그인이 생기기 전까지는 한 분이에요 (app/api/elders/route.ts 의 CAREGIVER_ID 와 같은 값) */
const CAREGIVER_ID = "W-01";
const deps: ReqDeps = { run: q, workerId: CAREGIVER_ID, now: nowIso, notes: NOTE_TOPICS };

export async function GET() {
  await connection(); // 열 때마다 새로 읽어요 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    return Response.json(await openRequests(deps));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(request: Request) {
  try {
    return Response.json(await answerRequest(deps, await bodyOf(request)));
  } catch (e) {
    return errorResponse(e);
  }
}
