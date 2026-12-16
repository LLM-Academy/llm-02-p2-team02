# 정채은 — 비서 2 기획과 최종 발표

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 이 브랜치에는 전담복지사를 돕는 **비서 2**(오늘의 목록 · 연계 추천)를 어떻게 움직이게 할지 정한 문서가 있어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 문서는 쓴 날의 내용 그대로예요. 상담 준비처럼 나중에 서비스에서 뺀 기능도 남아 있어요. 이 브랜치에는 정채은이 쓴 문서만 있고, 앱 코드는 `main`에 있어요.

## 먼저 보면 좋은 것

| 궁금한 것 | 여기를 보세요 |
|---|---|
| 비서 2는 무엇으로 이루어지나 | [agent 구성](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/agent_%EA%B5%AC%EC%84%B1.md) |
| 먼저 챙길 어르신을 어떻게 정하나 | [2단계 우선순위 계산](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/2%EB%8B%A8%EA%B3%84_%EC%9A%B0%EC%84%A0%EC%88%9C%EC%9C%84%EA%B3%84%EC%82%B0.md) · [점수표](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/%EC%9E%AC%ED%9B%88%EB%8B%98%EA%BB%98_%EC%A0%90%EC%88%98%ED%91%9C.md) |
| 복지자원을 어떻게 추천하나 | [4단계 추천 방식](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/4%EB%8B%A8%EA%B3%84_%EC%B6%94%EC%B2%9C%EB%B0%A9%EC%8B%9D.md) · [5단계 사회참여 데이터](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/5%EB%8B%A8%EA%B3%84_%EC%82%AC%ED%9A%8C%EC%B0%B8%EC%97%AC%EB%8D%B0%EC%9D%B4%ED%84%B0.md) |
| 어떤 말을 쓰고 쓰지 않나 | [6단계 안전 · 표현](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/6%EB%8B%A8%EA%B3%84_%EC%95%88%EC%A0%84%ED%91%9C%ED%98%84.md) |
| 화면에 무엇이 있어야 하나 | [화면 요구사항](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/UI%ED%8C%80_%EC%A0%84%EB%8B%AC_%ED%99%94%EB%A9%B4%EC%9A%94%EA%B5%AC%EC%82%AC%ED%95%AD.md) · [AI가 보이는 곳](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/AI%EB%B3%B4%EC%9D%B4%EA%B8%B0_%EC%B6%94%EA%B0%80%EA%B8%B0%EB%8A%A5.md) |
| AI에게 어떤 글을 주나 | [프롬프트 파일](%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8B/%EC%9E%AC%ED%9B%88%EB%8B%98%EA%BB%98_%ED%94%84%EB%A1%AC%ED%94%84%ED%8A%B8%ED%8C%8C%EC%9D%BC) |

## 폴더

| 폴더 | 내용 |
|---|---|
| `에이전트B/` | 0~11단계 기획 문서, 점수표, 프롬프트, 단계별 참고자료 |
| [`data/`](https://github.com/LLM-Academy/llm-02-p2-team02/tree/%EC%A7%80%ED%95%B4%EB%82%98/data) | 추천에 쓴 경로당 · 노인복지관 목록은 `지해나` 브랜치에 있어요 |

## 합쳐진 작업

| PR | 내용 |
|---|---|
| [10번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/10) | 비서 2(에이전트B) 최종본 정리 |
| [11번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/11) | 12월 15일에 만든 전담복지사 화면 (권혜림이 합침) |
