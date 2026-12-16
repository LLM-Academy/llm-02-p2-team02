"use client";
import { useSearchParams } from "next/navigation";

// 비밀번호가 틀려서 돌아왔을 때(/login?e=1)만 안내를 보여 줘요
export default function LoginError() {
  const e = useSearchParams().get("e");
  return e ? <p className="muted" role="alert">계정이나 비밀번호가 맞지 않아요.</p> : null;
}
