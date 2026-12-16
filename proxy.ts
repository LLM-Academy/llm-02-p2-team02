import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, decide, loginMode, readToken } from "@/lib/auth.ts";

// 화면과 /api/* 요청이 모두 여기를 먼저 거쳐요 (Next 16: middleware 대신 proxy).
// LOGIN_PASSWORD·LOGIN_SECRET 이 비어 있으면 아무것도 막지 않아요. 규칙은 lib/auth.ts 의 decide 에 있어요.
export function proxy(request: NextRequest) {
  const mode = loginMode(process.env);
  const who = mode === "on" ? readToken(request.cookies.get(COOKIE)?.value, process.env.LOGIN_SECRET ?? "", Math.floor(Date.now() / 1000)) : null;
  const d = decide(request.nextUrl.pathname, mode, who);
  if (d.kind === "pass") return NextResponse.next();
  if (d.kind === "redirect") return NextResponse.redirect(new URL(d.to, request.url));
  return NextResponse.json({ error: d.message }, { status: d.status, headers: { "cache-control": "no-store" } });
}

// 그림·글꼴 같은 파일은 빼요 (막으면 로그인 화면도 깨져요)
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|avatars/|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?)$).*)"],
};
