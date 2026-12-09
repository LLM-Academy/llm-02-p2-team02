import type { Metadata } from "next";
import AppHeader from "@/components/AppHeader";

export const metadata: Metadata = { title: "전담복지사 · [서비스 이름]" };

// 전담복지사 페이지 (주소: /social-worker) — PC 한 화면 세 칸이 기본이에요.
// 세 칸: 이번 주 우선순위 목록 → 어르신 상세 → 연계 추천 (project.md 5-2, 5-3)
// 순위·추천 옆에는 항상 이유 한 줄을 보여 주고, 결정은 전담복지사가 해요.
export default function SocialWorkerPage() {
  return (
    <>
      <AppHeader role="전담복지사" />
      <main className="page stack">
        <h1>이번 주 먼저 챙길 어르신</h1>
        <div className="slot">
          <small>만드는 중</small>
          이 자리에 우선순위 목록 · 어르신 상세 · 연계 추천이 들어가요. 우선순위 계산 방식은 미정이에요 (정채은 담당).
        </div>
      </main>
    </>
  );
}
