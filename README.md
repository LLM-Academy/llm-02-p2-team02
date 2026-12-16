# 정채은 — 비서 2 기획 · 전담복지사 화면 · 최종 발표

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 전담복지사를 돕는 **비서 2**(오늘의 목록 · 연계 추천)의 규칙을 정하고, 전담복지사 화면을 만들었어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 정채은의 작업만 모았고, 폴더마다 짧은 안내가 있어요. 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 나중에 바뀐 결정이 남아 있을 수 있어요.

## 비서 2 기획

| 궁금한 것 | 문서 |
|---|---|
| 비서 2는 무엇으로 이루어지나 | [agent 구성](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/agent_%EA%B5%AC%EC%84%B1.md) · [에이전트 경계](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/1%EB%8B%A8%EA%B3%84_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8%EA%B2%BD%EA%B3%84.md) |
| 먼저 챙길 어르신을 어떻게 정하나 | [우선순위 계산](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/2%EB%8B%A8%EA%B3%84_%EC%9A%B0%EC%84%A0%EC%88%9C%EC%9C%84%EA%B3%84%EC%82%B0.md) · [점수표](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/%EC%9E%AC%ED%9B%88%EB%8B%98%EA%BB%98_%EC%A0%90%EC%88%98%ED%91%9C.md) |
| 태그에 없는 신호는 어떻게 보나 | [태그 밖 신호](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/3%EB%8B%A8%EA%B3%84_%ED%83%9C%EA%B7%B8%EB%B0%96%EC%8B%A0%ED%98%B8.md) |
| 복지자원을 어떻게 추천하나 | [추천 방식](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/4%EB%8B%A8%EA%B3%84_%EC%B6%94%EC%B2%9C%EB%B0%A9%EC%8B%9D.md) · [사회참여 데이터](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/5%EB%8B%A8%EA%B3%84_%EC%82%AC%ED%9A%8C%EC%B0%B8%EC%97%AC%EB%8D%B0%EC%9D%B4%ED%84%B0.md) |
| 어떤 말을 쓰고 쓰지 않나 | [안전 · 표현](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/6%EB%8B%A8%EA%B3%84_%EC%95%88%EC%A0%84%ED%91%9C%ED%98%84.md) |
| 화면에 무엇이 있어야 하나 | [화면 요구사항](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/UI%ED%8C%80_%EC%A0%84%EB%8B%AC_%ED%99%94%EB%A9%B4%EC%9A%94%EA%B5%AC%EC%82%AC%ED%95%AD.md) · [기능 배치](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/8%EB%8B%A8%EA%B3%84_%EA%B8%B0%EB%8A%A5%EB%B0%B0%EC%B9%98.md) · [AI가 보이는 곳](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/AI%EB%B3%B4%EC%9D%B4%EA%B8%B0_%EC%B6%94%EA%B0%80%EA%B8%B0%EB%8A%A5.md) |
| 사례 일정과 주간 요약 규칙 | [서브 규칙](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/11%EB%8B%A8%EA%B3%84_%EC%84%9C%EB%B8%8C%EA%B7%9C%EC%B9%99.md) |

## 앱에 들어간 프롬프트

| 쓰는 곳 | 파일 |
|---|---|
| 연계 카드 문장 | [link-card.md](config/prompts/link-card.md) |
| 오늘의 목록 한 줄 (최종 화면에는 보이지 않아요) | [today-line.md](config/prompts/today-line.md) |
| 상담 준비 (최종 화면에서는 뺐어요) | [consult-prep.md](config/prompts/consult-prep.md) |

## 만든 화면 (12월 15일)

권혜림이 [11번 PR](https://github.com/LLM-Academy/llm-02-p2-team02/pull/11)로 합쳤고, 그 뒤에 디자인이 바뀌었어요.

| 화면 | 코드 |
|---|---|
| 사례 일정 | [CaseBoard.tsx](app/social-worker/CaseBoard.tsx) |
| 어르신 기록 | [CaseRecord.tsx](app/social-worker/CaseRecord.tsx) |
| 전체 어르신 | [AllElders.tsx](app/social-worker/AllElders.tsx) |
| 중지 · 사후관리 | [PauseBoard.tsx](app/social-worker/PauseBoard.tsx) |
| 오늘 확인할 점 (권혜림과 함께) | [TryToday.tsx](app/social-worker/TryToday.tsx) |
| 오늘의 목록, 긴급, 연계 추천이 있는 본 화면 (함께 만듦) | [main의 SocialWorkerApp.tsx](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/app/social-worker/SocialWorkerApp.tsx) |

## 규칙이 코드로 들어간 곳

| 규칙 | 코드 (이재훈 작성) |
|---|---|
| 오늘의 목록 점수 | [score.ts](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/lib/server/score.ts) |
| 순위와 이유 | [ranking.ts](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/lib/server/ranking.ts) |
| 연계 이유 고르기 | [cause.ts](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/lib/server/cause.ts) |

## 합친 작업

| PR | 내용 |
|---|---|
| [10번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/10) | 비서 2(에이전트B) 최종본 정리 |
| [11번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/11) | 12월 15일 전담복지사 화면 (권혜림이 합침) |
