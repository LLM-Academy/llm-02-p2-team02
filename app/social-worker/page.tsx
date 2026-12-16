import type { Metadata } from "next";
import { connection } from "next/server";
import { loginMode } from "@/lib/auth.ts";
import { SERVICE } from "@/lib/brand";
import SocialWorkerApp from "./SocialWorkerApp";

export const metadata: Metadata = { title: `전담복지사 · ${SERVICE.name}` };
export const instant = false; // 열 때마다 서버가 로그인 설정을 보고 그려요

// 전담복지사 페이지 (주소: /social-worker) — PC 화면이 기본이에요.
// 정채은(B) 요구사항 버전 1 (12/10) 기준: 맨 위 긴급 칸 · 오늘의 목록 · 기록 끊긴 분 · 어르신 상세 · 연계 추천 · 사례 일정 · 제13호 초안
// 순위·추천 옆에는 항상 이유 한 줄을 보여 주고, 결정은 전담복지사가 해요.
export default async function SocialWorkerPage() {
  await connection(); // 로그인 설정을 열 때마다 읽어요
  // 12/11: 대시보드형 레이아웃 (왼쪽 메뉴에 로고·역할이 들어가서 공통 머리글 대신 써요)
  return <SocialWorkerApp login={loginMode(process.env) === "on"} />;
}
