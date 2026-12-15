// 전담복지사 화면의 업무일지 보기 (신은혜 12/15 · 만드는 곳: lib/server/serviceLogs.ts)
// GET ?elderId=E-009&month=2026-12 → /api/service-logs 와 같은 모양 { elderId, month, rows }
//     전담복지사 담당 어르신이면 어느 생활지원사의 기록이든 보여요. 보기만 해요 (고쳐 저장하는 주소는 여기 없어요)
import { errorResponse } from "@/lib/errors.ts";
import { monthLog, type LogDeps } from "@/lib/server/serviceLogs.ts";
import { q, SW_ID } from "@/lib/server/sw.ts";

const deps: LogDeps = { run: q, workerId: SW_ID, as: "전담복지사" };

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url); // 주소를 읽으니 열 때마다 새로 읽어요
    return Response.json(await monthLog(deps, searchParams.get("elderId"), searchParams.get("month")));
  } catch (e) {
    return errorResponse(e);
  }
}
