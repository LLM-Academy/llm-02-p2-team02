import type { Metadata } from "next";
import { SERVICE } from "@/lib/brand";
import { connection } from "next/server";
import AppHeader from "@/components/AppHeader";
import { LogoutText } from "@/components/Logout";
import { loginMode } from "@/lib/auth.ts";
import CaregiverApp from "./CaregiverApp";
import Greeting from "./Greeting";

export const metadata: Metadata = { title: `생활지원사 · ${SERVICE.name}` };
export const instant = false; // 열 때마다 서버가 로그인 설정을 보고 그려요

// 생활지원사 페이지 (주소: /caregiver) — 휴대폰 1열이 기본이에요.
// 화면 흐름 (시연 데모 v4): 담당 어르신 목록 → 메모(말하기·글) → 이유 묻기 → 저장 전 확인 → 기록 보기
// 데이터·AI 결과는 lib/api.ts 를 거쳐요 (지금은 예시 결과, USE_MOCK).
// PC에서는 큰 휴대폰 모양(화면 440×956) 안에 보여 줘요. 휴대폰에서는 틀 없이 화면 전체예요. (caregiver.css 맨 아래)
export default async function CaregiverPage() {
  await connection(); // 로그인 설정을 열 때마다 읽어요
  const login = loginMode(process.env) === "on";
  return (
    <div className="phone-stage">
      <div className="phone">
        <div className="phone-screen">
          <div className="phone-scroll">
            <AppHeader role="생활지원사" right={login ? <>가상 데이터 · <LogoutText /></> : "가상 데이터"} />
            <main className="phone-main">
              <CaregiverApp />
            </main>
          </div>
          <Greeting />
        </div>
      </div>
    </div>
  );
}
