# 권혜림 — 화면 디자인과 화면 개발

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 두 화면을 디자인하고 만들었어요. 12월 17일 아우리 알림까지 `main`에 들어갔어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 권혜림의 작업만 모았고, 폴더마다 짧은 안내가 있어요. 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 나중에 바뀐 결정이 남아 있을 수 있어요.

## 화면

| 생활지원사 (휴대폰) | 전담복지사 (PC) |
|---|---|
| <img src="https://raw.githubusercontent.com/LLM-Academy/llm-02-p2-team02/main/readme-images/caregiver.webp" alt="생활지원사 화면" width="220"> | <img src="https://raw.githubusercontent.com/LLM-Academy/llm-02-p2-team02/main/readme-images/today.webp" alt="전담복지사 오늘의 목록 화면" width="560"> |

## 만든 화면

| 화면 | 코드 |
|---|---|
| 생활지원사: 홈, 말하기와 기록, 이유 묻기, 기록 보기 | [CaregiverApp.tsx](app/caregiver/CaregiverApp.tsx) |
| 생활지원사: 인사 화면 | [Greeting.tsx](app/caregiver/Greeting.tsx) |
| 전담복지사: 오늘의 목록, 긴급 상황, 확인 요청 (정채은과 함께) | [SocialWorkerApp.tsx](app/social-worker/SocialWorkerApp.tsx) |
| 연계 추천과 연계 진행 중 (정채은과 함께) | [LinkPrograms.tsx](app/social-worker/LinkPrograms.tsx) · [LinkBoard.tsx](app/social-worker/LinkBoard.tsx) |
| 긴급 직접 등록, 제13호 창 | [EmergencyRegister.tsx](app/social-worker/EmergencyRegister.tsx) · [Form13Drawer.tsx](app/social-worker/Form13Drawer.tsx) |
| 아우리 캐릭터와 알림 (긴급이면 빨갛게 뛰고, 새 보고는 종과 같이 움직여요) | [Auri.tsx](app/social-worker/Auri.tsx) |
| 전담복지사 보고 창 | [ReportBox.tsx](app/social-worker/ReportBox.tsx) |
| 색, 글자, 유리 느낌 디자인 | [globals.css](app/globals.css) · [screens.css](app/screens.css) |
| 어르신 얼굴 그림과 아이콘 | [public](public) |

## 함께 고친 곳

| 무엇을 | 코드 |
|---|---|
| 로그인 화면 디자인 | [main의 login/page.tsx](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/app/login/page.tsx) |
| 업무일지 화면 디자인과 10명씩 보기 | [main의 ServiceLogDesk.tsx](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/app/social-worker/ServiceLogDesk.tsx) |

## 화면 말고 만든 것

| 내용 | 파일 |
|---|---|
| Next.js 첫 뼈대 | [package.json](package.json) · [app/layout.tsx](app/layout.tsx) |
| 간트차트 · WBS | [간트차트_WBS.html](%EC%9D%BC%EC%A0%95/%EA%B0%84%ED%8A%B8%EC%B0%A8%ED%8A%B8_WBS.html) |
| 12월 11일 첫 시연용 데모 (파일 하나로 열려요) | [demo](demo/README.md) |
| 키 없이 눌러 볼 수 있는 예시 자료 | [mock.ts](lib/mock.ts) · [mockMemo.ts](lib/mockMemo.ts) |
| 화면과 서버가 주고받는 약속 | [API 계약 초안](docs/API_%EA%B3%84%EC%95%BD_%EC%B4%88%EC%95%88.md) |

## 합친 작업

| PR | 내용 |
|---|---|
| [3번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/3) | Next.js 첫 뼈대 |
| [11번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/11) | 정채은의 12월 15일 전담복지사 화면 합치기 |
| [12번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/12) | 아우리 새 화면. 같은 화면을 이재훈이 [14번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/14)에 담아 `main`에 합쳤어요 |
| [25번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/25) | 아우리 알림, 전담복지사 보고 창, 생활지원사 인사 화면 (12월 17일) |
