import Link from "next/link";
import { SERVICE, SERVICE_TIP } from "@/lib/brand";

// 두 페이지가 함께 쓰는 머리글: 로고 자리 · 서비스 이름 자리 · 역할 배지
// 서비스 이름: "연심" 임시 지정 (12/15) · lib/brand.ts 한 곳에서 바꿔요.
type Props = {
  role?: "생활지원사" | "전담복지사";
  right?: React.ReactNode;
};

export default function AppHeader({ role, right }: Props) {
  return (
    <header className="app-header">
      <Link href="/" className="brand" aria-label="처음 화면으로">
        <span className="mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
            <path d="M5 10v4M9 7v10M13 9v6M17 6v12M21 11v2" />
          </svg>
        </span>
        <span className="svc-name" title={SERVICE_TIP}>{SERVICE.name}</span>
        {role && <span className="role">{role}</span>}
      </Link>
      {right && <div className="muted">{right}</div>}
    </header>
  );
}
