import Image from "next/image";
import Link from "next/link";
import { SERVICE, SERVICE_TIP } from "@/lib/brand";

// 두 페이지가 함께 쓰는 머리글: 로고 자리 · 서비스 이름 자리 · 역할 배지
// 서비스 이름은 lib/brand.ts 한 곳에서 바꿔요.
type Props = {
  role?: "생활지원사" | "전담복지사";
  right?: React.ReactNode;
};

export default function AppHeader({ role, right }: Props) {
  return (
    <header className="app-header">
      <Link href="/" className="brand" aria-label="처음 화면으로">
        <Image className="mark" src={SERVICE.icon} alt="" width={30} height={30} unoptimized />
        <span className="svc-name" title={SERVICE_TIP}>{SERVICE.name}</span>
        {role && <span className="role">{role}</span>}
      </Link>
      {right && <div className="muted">{right}</div>}
    </header>
  );
}
