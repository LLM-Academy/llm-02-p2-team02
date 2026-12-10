import type { Metadata } from "next";
import AppHeader from "@/components/AppHeader";
import SocialWorkerApp from "./SocialWorkerApp";

export const metadata: Metadata = { title: "전담복지사 · [서비스 이름]" };

// 전담복지사 페이지 (주소: /social-worker) — PC 화면이 기본이에요.
// 정채은(B) 요구사항 버전 1 (12/10) 기준: 맨 위 긴급 칸 · 오늘의 목록 · 기록 끊긴 분 · 어르신 상세 · 연계 추천 · 사례 일정 · 제13호 초안
// 순위·추천 옆에는 항상 이유 한 줄을 보여 주고, 결정은 전담복지사가 해요.
export default function SocialWorkerPage() {
  return (
    <>
      <AppHeader role="전담복지사" right="가상 데이터" />
      <main className="page sw">
        <SocialWorkerApp />
      </main>
    </>
  );
}
