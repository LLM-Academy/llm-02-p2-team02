import type { Metadata } from "next";
import AppHeader from "@/components/AppHeader";

export const metadata: Metadata = { title: "생활지원사 · [서비스 이름]" };

// 생활지원사 페이지 (주소: /caregiver) — 휴대폰 1열이 기본이에요.
// 화면 흐름: 담당 어르신 목록 → 음성 메모 → 결과 확인 → 업무일지 초안 → 기록 보기 (project.md 5-1)
export default function CaregiverPage() {
  return (
    <>
      <AppHeader role="생활지원사" />
      <main className="page mobile stack">
        <h1>담당 어르신</h1>
        <div className="slot">
          <small>만드는 중</small>
          이 자리에 담당 어르신 목록이 들어가요. 화면 구성은 시연 데모 v2를 따라요.
        </div>
      </main>
    </>
  );
}
