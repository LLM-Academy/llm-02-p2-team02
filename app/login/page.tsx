import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import { IconGo, IconGrid, IconPhone } from "@/components/icons";
import { SERVICE } from "@/lib/brand";
import { ACCOUNTS, loginMode } from "@/lib/auth.ts";
import styles from "@/components/entry.module.css";
import LoginError from "./LoginError";

export const metadata: Metadata = { title: `로그인 · ${SERVICE.name}` };

export default function LoginPage() {
  return (
    <>
      <AppHeader />
      <main className={styles.page}>
        <section className={styles.split}>
          <div className={styles.intro}>
            <h1>돌봄 기록을<br />{" "}다음 할 일로</h1>
            <p>생활지원사가 남긴 메모를 정리하고, 전담복지사가 먼저 확인할 일을 찾을 수 있게 도와요.</p>
            <ul className={styles.flow}>
              <li><IconPhone /><span>방문·전화 후 기록</span></li>
              <li><IconGrid /><span>먼저 챙길 어르신 확인</span></li>
            </ul>
          </div>
          <div className={styles.body}>
            <h2>로그인</h2>
            <Suspense fallback={<p>로그인 화면을 불러오고 있어요.</p>}><LoginPanel /></Suspense>
            <p className={styles.note}>시연용 화면이에요. 어르신과 기록은 모두 가상 데이터예요.</p>
          </div>
        </section>
      </main>
    </>
  );
}

async function LoginPanel() {
  await connection();
  const requiresPassword = loginMode(process.env) === "on";
  return (
    <>
    {requiresPassword ? (
      <>
        <p>직군에 맞는 계정을 골라 로그인해 주세요.</p>
        <form method="post" action="/api/login" className={styles.form}>
          <label>
            <span>계정</span>
            <select name="id" defaultValue={ACCOUNTS[0].id}>
              {ACCOUNTS.map((account) => (
                <option key={account.id} value={account.id}>{account.label} {account.id}</option>
              ))}
            </select>
          </label>
          <label>
            <span>비밀번호</span>
            <input type="password" name="password" required autoComplete="current-password" />
          </label>
          <Suspense fallback={null}><LoginError /></Suspense>
          <button type="submit" className="btn pri">로그인</button>
        </form>
      </>
    ) : (
      <>
        <p>직군을 골라 비밀번호 없이 체험해 보세요.</p>
        <div className={styles.choices}>
          {ACCOUNTS.map((account) => (
            <Link key={account.id} href={`${account.home}/guide`} className={styles.choice}>
              <span className={styles.icon}>{account.role === "caregiver" ? <IconPhone /> : <IconGrid />}</span>
              <span><strong>{account.label}</strong><small>{account.role === "caregiver" ? "방문·전화 기록과 업무일지" : "긴급 상황과 오늘의 목록"}</small></span>
              <IconGo />
            </Link>
          ))}
        </div>
      </>
    )}
    </>
  );
}
