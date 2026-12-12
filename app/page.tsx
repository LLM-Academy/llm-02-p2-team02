import Link from "next/link";
import AppHeader from "@/components/AppHeader";

// 첫 화면: 어느 페이지로 갈지 고르는 자리.
// 로그인(Supabase)을 넣기로 하면 이 화면이 로그인 화면으로 바뀔 수 있어요 (팀 동의 필요).
export default function Home() {
  return (
    <>
      <AppHeader />
      <main className="page">
        <h1>어느 화면으로 갈까요?</h1>
        <p className="muted">시연용이에요. 어르신과 기록은 모두 가상 데이터예요.</p>
        <div className="role-cards">
          <Link href="/caregiver" className="card role-card">
            <b>생활지원사 →</b>
            <span className="muted">휴대폰 화면 · 방문 후 메모(말하기·글), 이유 묻기, 업무일지 초안</span>
          </Link>
          <Link href="/social-worker" className="card role-card">
            <b>전담복지사 →</b>
            <span className="muted">PC 화면 · 긴급, 오늘의 목록, 어르신 상세, 연계 추천</span>
          </Link>
        </div>
      </main>
    </>
  );
}
