import { NextResponse, type NextRequest } from "next/server";
import { gate } from "@/lib/password.ts";

// 화면, API, 파일 등 모든 요청이 여기를 먼저 거쳐요. (matcher를 두지 않아 빠지는 주소가 없어요)
export function proxy(request: NextRequest) {
  return gate(request.headers.get("authorization"), process.env) ?? NextResponse.next({ headers: { "x-robots-tag": "noindex" } });
}
