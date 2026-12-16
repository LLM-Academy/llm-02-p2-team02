import { NextResponse } from "next/server";
import { COOKIE, findAccount, loginMode, makeToken, MAX_AGE, passwordOk } from "@/lib/auth.ts";

// 로그인 칸에서 보낸 계정·비밀번호를 확인하고, 맞으면 서명한 쿠키를 주고 그 직군 화면으로 보내요.
export async function POST(request: Request) {
  // 주소 앞부분 없이 보내야 127.0.0.1이나 같은 와이파이의 휴대폰으로 열었을 때도 그 주소 그대로 돌아와요
  const back = (to: string) => new NextResponse(null, { status: 303, headers: { Location: to } });
  if (loginMode(process.env) !== "on") return back("/");
  const form = await request.formData();
  const who = findAccount(String(form.get("id") ?? ""));
  if (!who || !passwordOk(String(form.get("password") ?? ""), process.env)) return back("/login?e=1");
  const res = back(who.home);
  res.cookies.set(COOKIE, makeToken(who.id, process.env.LOGIN_SECRET as string, Math.floor(Date.now() / 1000)), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
  return res;
}
