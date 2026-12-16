# 신은혜 — 비서 1 규칙 · 방문 전 알림 · 업무일지

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 메모를 태그로 나누는 **비서 1**의 규칙을 정하고, 방문 전 알림 · 확인 요청 · 업무일지를 만들었어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 신은혜의 작업만 모았고, 폴더마다 짧은 안내가 있어요. 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 나중에 바뀐 결정이 남아 있을 수 있어요.

## 비서 1 기획

| 궁금한 것 | 문서 |
|---|---|
| 메모를 어떤 태그로 나누나 | [태그 구조](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/%ED%83%9C%EA%B7%B8%20%EA%B5%AC%EC%A1%B0.md) |
| 어떤 순서로 만들었나 | [세부단계](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8%20a%20%EC%84%B8%EB%B6%80%EB%8B%A8%EA%B3%84.md) · [작업단계](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/%EC%9E%91%EC%97%85%EB%8B%A8%EA%B3%84.md) |
| AI 결과가 화면에 어떤 모양으로 가나 | [API 결과 예시](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/API%20%EA%B2%B0%EA%B3%BC%20JSON%20%EC%98%88%EC%8B%9C.md) |
| 어르신과 기록 자료를 어떤 칸으로 맞추나 | [데이터 형식](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/%EB%8D%B0%EC%9D%B4%ED%84%B0%20%ED%98%95%EC%8B%9D%20%EC%A0%9C%EC%95%88.md) |
| 어떤 기술을 골랐나 | [기술 스택 제안](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8A/%EA%B8%B0%EC%88%A0%20%EC%8A%A4%ED%83%9D%20%EC%A0%9C%EC%95%88.md) |

## 만든 기능

| 기능 | 코드 |
|---|---|
| **방문 전 알림**: 지난번에 "다음 방문 확인"으로 남긴 일 보여 주기 | [NextVisitTodos.tsx](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/components/NextVisitTodos.tsx) · [todos.ts](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/lib/todos.ts) |
| **확인 요청**: 전담복지사가 물은 것을 생활지원사가 보고 답하는 통로 | [caregiverRequests.ts](lib/server/caregiverRequests.ts) · [API](app/api/caregiver-requests/route.ts) |
| **업무일지**: 한 달 표(서식 제10호)로 보고 고쳐 저장하기 | [ServiceLogBook.tsx](app/caregiver/ServiceLogBook.tsx) · [serviceLogs.ts](lib/server/serviceLogs.ts) |
| **전담복지사가 보는 업무일지** | [ServiceLogDesk.tsx](app/social-worker/ServiceLogDesk.tsx) |
| 자동 시험 | [업무일지](tests/serviceLogs.test.ts) · [확인 요청](tests/caregiverRequests.test.ts) |

## 함께 고친 곳

| 무엇을 | 코드 |
|---|---|
| 생활지원사 화면에 업무일지 넣기, 소요시간 계산해 저장 | [main의 CaregiverApp.tsx](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/app/caregiver/CaregiverApp.tsx) · [memoApi.ts](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/lib/memoApi.ts) |
| 태그 규칙이 코드로 들어간 곳 (이재훈 작성) | [tags.json](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/config/tags.json) · [validate.ts](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/lib/validate.ts) |

## 합친 작업

| PR | 내용 |
|---|---|
| [6번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/6) | 방문 전 알림 |
| [7번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/7) | 확인 요청을 주고받는 통로 |
| [9번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/9) | 업무일지 작성하기 |
