# 이재훈 — DB · 배포 · 로그인 · 인터뷰

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 이 브랜치에는 DB, 로그인, AI 서버 코드와 인터뷰 · 조사 자료가 있어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 이재훈이 만든 파일만 있어요. 혼자서는 실행되지 않으니, 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 예전 이름(연심)이나 바뀐 결정이 남아 있을 수 있어요.

## 먼저 보면 좋은 것

| 궁금한 것 | 여기를 보세요 |
|---|---|
| DB는 어떻게 생겼나 | [db 폴더](db) |
| 말한 것이 어떻게 기록이 되나 | [음성 에이전트](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/README.md) |
| 긴급 보고서(제13호) 초안은 어떻게 나왔나 | [특이사항 보고 제안서](%ED%8A%B9%EC%9D%B4%EC%82%AC%ED%95%AD%EB%B3%B4%EA%B3%A0_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/%EB%AC%B8%EC%84%9C/%EC%A0%9C%EC%95%88%EC%84%9C.md) |
| 현장에서는 뭐라고 했나 | [인터뷰 내용 한눈에](interview/1_%EC%9D%B8%ED%84%B0%EB%B7%B0_%EA%B2%B0%EA%B3%BC/%EC%9D%B8%ED%84%B0%EB%B7%B0_%EB%82%B4%EC%9A%A9_%ED%95%9C%EB%88%88%EC%97%90.md) |
| 비슷한 서비스와 무엇이 다른가 | [경쟁사 · 수익구조 조사](%EA%B2%BD%EC%9F%81%EC%82%AC_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0/2026-12-10_%EA%B2%BD%EC%9F%81%EC%82%AC_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0_%EC%82%AC%EC%97%85%EC%84%B1_v5.md) |
| 메모 정리 AI는 얼마나 맞았나 | [태그 시험 136건](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_v2/2026-12-16_%EB%8D%94%EB%AF%B8_%ED%83%9C%EA%B7%B8%EC%8B%9C%ED%97%98_001-240.csv) · [더미데이터 검증 방법](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/2026-12-11_%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0_%EA%B2%80%EC%A6%9D%EB%B0%A9%EB%B2%95.md) |

## 만든 기능

| 기능 | 코드 |
|---|---|
| 로그인과 직군별 자료 막기 | [auth.ts](lib/auth.ts) · [proxy.ts](proxy.ts) |
| 음성을 글로, 글을 태그로 | [transcribe](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/app/api/transcribe/route.ts) · [tag](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/app/api/tag/route.ts) |
| 오늘의 목록 점수 계산 (규칙은 정채은) | [ranking.ts](lib/server/ranking.ts) · [score.ts](lib/server/score.ts) |
| 긴급 처리와 제13호 초안 | [emergency.ts](lib/server/emergency.ts) · [form13.ts](lib/server/form13.ts) |
| 전담복지사 화면에 DB 자료 보내기 | [dashboard.ts](lib/server/dashboard.ts) |
| 자동 시험 | [tests](tests) |

## 합쳐진 작업

| PR | 내용 |
|---|---|
| [2번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/2) | 인터뷰 질문지와 배경 자료 |
| [5번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/5) | DB를 Cloudflare D1로 정하고 문서 고치기 |
| [14번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/14) | 제출용 `main` 정리와 최신 앱 반영 |
| [16번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/16) | 기록 · 긴급 화면 오류 고치기 |
| [19번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/19) | 최종 점검에서 찾은 오류 고치기 |
