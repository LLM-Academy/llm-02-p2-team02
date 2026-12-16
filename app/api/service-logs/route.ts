// 생활지원사 화면의 업무일지 한 달 표 (신은혜 12/15 · 만드는 곳: lib/server/serviceLogs.ts)
// GET ?elderId=E-009&month=2026-12 → { elderId, month, rows: [{ id, date, way, services, start, end, minutes, text, memo, missed }] }
//     서식 제10호 한 줄씩이에요. 날짜 순이고, 연번은 화면에서 순서대로 붙여요
//     달 모양이 틀리면 400, 다른 생활지원사 어르신이면 404
// PATCH { id, text?, start?, end? } → { id, start, end, minutes, text }
//     제공지 화면에서 고친 업무내용·시작시간·종료시간을 그 기록에 덮어써요. 소요시간은 다시 계산해요
import { errorResponse } from "@/lib/errors.ts";
import { monthLog, updateLog, type LogDeps } from "@/lib/server/serviceLogs.ts";
import { bodyOf, q } from "@/lib/server/sw.ts";

/** 이 화면을 쓰는 생활지원사. 로그인이 생기기 전까지는 한 분이에요 (app/api/elders/route.ts 의 CAREGIVER_ID 와 같은 값) */
const CAREGIVER_ID = "W-01";
const deps: LogDeps = { run: q, workerId: CAREGIVER_ID };

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url); // 주소를 읽으니 열 때마다 새로 읽어요
    return Response.json(await monthLog(deps, searchParams.get("elderId"), searchParams.get("month")));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, text, start, end } = await bodyOf(request);
    return Response.json(await updateLog(deps, id, { text, start, end }));
  } catch (e) {
    return errorResponse(e);
  }
}
