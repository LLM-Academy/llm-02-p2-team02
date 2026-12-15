import type { Metadata } from "next";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import { SERVICE } from "@/lib/brand";
import { ACCOUNTS } from "@/lib/auth.ts";
import LoginError from "./LoginError";

export const metadata: Metadata = { title: `로그인 · ${SERVICE.name}` };

// 로그인 화면 (시연용, 1안). 화면 디자인은 따로 고치는 중이라 지금 있는 클래스만 써요.
// 계정의 직군에 따라 생활지원사 또는 전담복지사 화면으로 바로 가요. LOGIN_PASSWORD 가 없으면 proxy.ts 가 처음 화면으로 돌려보내요.
export default function LoginPage() {
  return (
    <>
      <AppHeader right="가상 데이터" />
      <main className="page mobile">
        <h1>로그인</h1>
        <p className="muted">시연용 계정이에요. 어르신과 기록은 모두 가상 데이터예요.</p>
        <form method="post" action="/api/login" className="card stack" style={{ padding: 20, marginTop: 16 }}>
          <label className="stack">
            <span>계정</span>
            <select name="id" defaultValue={ACCOUNTS[0].id}>
              {ACCOUNTS.map((a) => <option key={a.id} value={a.id}>{a.label} {a.id}</option>)}
            </select>
          </label>
          <label className="stack">
            <span>비밀번호</span>
            <input type="password" name="password" required autoComplete="current-password" />
          </label>
          <Suspense fallback={null}><LoginError /></Suspense>
          <button type="submit" className="btn pri">들어가기</button>
        </form>
      </main>
    </>
  );
}
