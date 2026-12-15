// 연계 추천 카드 문장 (서비스 목표 · 상세내용) — 카드 종류는 화면 규칙(lib/links.ts planFor)이 정하고, 문장만 AI가 써요. DB에 저장하지 않아요.
// GET /api/link-card?elderId=E-001&kind=생활지원&cause=돈이 부족해 보여요
//   → { 상태: "있음" | "기록 없음" | "만들지 못함", 서비스_목표, 상세내용, 근거: { 기록번호, 일자, 방식, 원문 } | null, 안내 }
import { connection } from "next/server";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { linkDeps } from "@/lib/server/aiDb.ts";
import { isLinkKind, linkText } from "@/lib/server/linkCard.ts";

export async function GET(request: Request) {
  await connection();
  try {
    const p = new URL(request.url).searchParams;
    const kind = p.get("kind"), cause = (p.get("cause") ?? "").trim();
    if (!isLinkKind(kind)) throw new UserError("연계 종류가 맞지 않아요.", 400);
    if (cause.length > 100) throw new UserError("이유가 너무 길어요.", 400);
    return Response.json(await linkText(p.get("elderId") ?? "", kind, cause || "전담복지사가 직접 봄", linkDeps), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
