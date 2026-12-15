import { NextResponse } from "next/server";
import { COOKIE, loginMode } from "@/lib/auth.ts";

// 로그아웃: 로그인 쿠키를 지우고 로그인 화면으로 보내요. DB는 건드리지 않아요.
export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL(loginMode(process.env) === "on" ? "/login" : "/", request.url), 303);
  res.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return res;
}
