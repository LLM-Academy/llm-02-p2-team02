# 이재훈 — DB · AI 서버 · 로그인 · 배포 · 인터뷰

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. DB와 AI 서버를 만들어 두 화면에 잇고, 로그인 · 검증 · 배포를 맡았어요. 코드는 Claude Code와 함께 만들었어요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-daegu.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 이재훈의 작업만 모았어요. 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 나중에 바뀐 결정이 남아 있을 수 있어요.

## 한 일을 순서대로

| 날짜 | 한 일 |
|---|---|
| 12/8 | 첫 기획안을 쓰고 숫자를 사업안내 원문과 대조했어요 |
| 12/9 ~ 11 | 인터뷰 질문지를 만들고 대구 수행기관 12곳에 연락해 3곳의 답을 정리했어요. 경쟁사와 수익구조도 조사했어요 |
| 12/10 ~ 11 | 음성 에이전트와 DB(Cloudflare D1) 표를 만들고, 특이사항 보고 에이전트를 제안했어요. 더미데이터 240명을 검증하고 고쳤어요 |
| 12/14 | 두 화면을 DB에 잇고, 오늘의 목록 점수 계산과 비서 2의 AI 서버를 만들었어요 |
| 12/15 | 로그인과 로그아웃을 넣고, 시험 사이트를 배포하고, 로그인 · 태그 · 연계 추천 오류를 고쳤어요 |
| 12/16 | 태그 시험 136건과 최종 점검을 하고, 오류를 고쳐 `main`에 합친 뒤 배포했어요 |
| 12/17 | 기록 화면 오류 10가지와 긴급 [서비스 중지]를 고치고, 좁은 창에서 표가 잘리던 것을 고쳤어요. 팀 깃허브의 `main`이 바로 배포되게 새 사이트를 만들었어요 |

## 만든 에이전트와 AI 서버

| 이름 | 하는 일 | 코드와 문서 |
|---|---|---|
| **음성 에이전트** | 말한 메모를 글로 바꾸고, 태그와 업무일지 초안을 만들어 DB에 저장해요. 태그 규칙은 신은혜가 정했어요 | [설명](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/README.md) · [설계](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/%EB%AC%B8%EC%84%9C/%EC%84%A4%EA%B3%84.md) · [태그 검사 코드](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/lib/validate.ts) |
| **특이사항 보고 에이전트** | 긴급한 일이 생기면 서식 제13호 초안과 전화로 물어볼 것을 만들어요 | [제안서](%ED%8A%B9%EC%9D%B4%EC%82%AC%ED%95%AD%EB%B3%B4%EA%B3%A0_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/%EB%AC%B8%EC%84%9C/%EC%A0%9C%EC%95%88%EC%84%9C.md) · [앱에 들어간 코드](lib/server/form13.ts) |
| **연계 문장** | 연계 카드에 쓸 목표와 내용 초안을 만들고, 근거가 실제 메모에 있는지 확인해요. 프롬프트는 정채은이 썼어요 | [linkCard.ts](lib/server/linkCard.ts) |
| **오늘의 목록 한 줄** | 달라진 점을 40자 안으로 줄여요. 서버에는 있지만 최종 화면에는 보이지 않아요. 프롬프트는 정채은이 썼어요 | [aiLine.ts](lib/server/aiLine.ts) |
| **상담 준비** | 상담 때 물어볼 질문을 만들어요. 최종 화면에서는 뺐어요. 프롬프트는 정채은이 썼어요 | [consultPrep.ts](lib/server/consultPrep.ts) |

## 만든 기능

| 기능 | 코드 |
|---|---|
| DB 표와 연결: 어르신, 방문기록, 태그, 긴급, 오늘의 목록 | [db](db) · [DB 구조 설명](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/%EB%AC%B8%EC%84%9C/DB_%EA%B5%AC%EC%A1%B0.md) |
| 오늘의 목록 점수 계산 (규칙은 정채은) | [score.ts](lib/server/score.ts) · [ranking.ts](lib/server/ranking.ts) |
| 긴급 처리와 긴급 순서 | [emergency.ts](lib/server/emergency.ts) · [emergencyOrder.ts](lib/emergencyOrder.ts) |
| 전담복지사 화면에 DB 자료 보내기, 처리 결과 저장 | [dashboard.ts](lib/server/dashboard.ts) · [actions.ts](lib/server/actions.ts) |
| 로그인, 로그아웃, 직군별 자료 막기 | [auth.ts](lib/auth.ts) · [proxy.ts](proxy.ts) · [로그인 조사](%EA%B2%80%EC%A6%9D/%EB%A1%9C%EA%B7%B8%EC%9D%B8_%EC%A1%B0%EC%82%AC_2026-12-15.md) |
| AI 사용 횟수 세기 | [usage.ts](lib/usage.ts) |
| 더블클릭으로 실행하기 | [run.bat](run.bat) |

## 검증한 것

| 무엇을 | 결과 | 자료 |
|---|---|---|
| **메모 정리 AI** | 가상 메모 136건 중 132건이 정답과 같음. 긴급은 9건 중 9건 찾음 | [결과 정리](%EA%B2%80%EC%A6%9D/%ED%83%9C%EA%B7%B8%EC%8B%9C%ED%97%98_%EC%9E%90%EB%8F%99%EC%8B%9C%ED%97%98_%EA%B2%B0%EA%B3%BC_2026-12-16.md) · [136건 표](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_v2/2026-12-16_%EB%8D%94%EB%AF%B8_%ED%83%9C%EA%B7%B8%EC%8B%9C%ED%97%98_001-240.csv) |
| **다른 AI와 비교** | 같은 136건에서 제미나이 132건, Claude 130건. 앱은 제미나이를 써요 | [비교 결과](%EA%B2%80%EC%A6%9D/AI%EB%B9%84%EA%B5%90_%EC%A0%9C%EB%AF%B8%EB%82%98%EC%9D%B4_Claude_2026-12-16.md) |
| **더미데이터** | 처음 50명에서 고칠 점을 찾고, 240명 통합본은 자동 검사 105개를 통과 | [방법](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/2026-12-11_%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0_%EA%B2%80%EC%A6%9D%EB%B0%A9%EB%B2%95.md) · [1차 검증](%EA%B2%80%EC%A6%9D/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0_1%EC%B0%A8%EA%B2%80%EC%A6%9D_2026-12-11.md) · [Codex 교차 검증](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_v2/2026-12-11_%EA%B2%80%EC%A6%9D%EA%B2%B0%EA%B3%BC_Codex_2%EC%B0%A8.md) · [통합본 검증](%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_%ED%86%B5%ED%95%A9%EB%B3%B8/2026-12-11_%EA%B2%80%EC%A6%9D%EA%B2%B0%EA%B3%BC_Claude.md) |
| **화면과 DB 연결** | 연습 DB로 두 화면의 저장과 처리 확인 | [확인 기록](%EA%B2%80%EC%A6%9D/%ED%99%94%EB%A9%B4_DB%EC%97%B0%EA%B2%B0_%ED%99%95%EC%9D%B8_2026-12-14.md) · [화면 사진](%EA%B2%80%EC%A6%9D/%ED%99%94%EB%A9%B4_DB%EC%97%B0%EA%B2%B0_%EC%8A%A4%ED%81%AC%EB%A6%B0%EC%83%B7_2026-12-14) |
| **화면 사용** | AI가 다섯 사람 역할로 50가지를 해 보고 불편한 점 86개를 찾음. 실제 사용자가 써 본 결과는 아님 | [점검 기록](%EA%B2%80%EC%A6%9D/UX%EC%A0%90%EA%B2%80_50%EA%B0%80%EC%A7%80_2026-12-16.md) |
| **자동 시험 코드** | 규칙 코드가 정한 대로 움직이는지 확인 | [앱](tests) · [음성 에이전트](%EC%9D%8C%EC%84%B1_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/tests) · [특이사항 보고](%ED%8A%B9%EC%9D%B4%EC%82%AC%ED%95%AD%EB%B3%B4%EA%B3%A0_%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8/%EC%8B%9C%ED%97%98) |
| **첫 기획안** | 사업안내 원문과 대조해 틀린 사실은 없었고 표현 4곳을 고침 | [기획안](%EA%B8%B0%ED%9A%8D/%ED%86%B5%ED%95%A9_%EA%B8%B0%ED%9A%8D%EC%95%88_2026-12-08.md) · [검증](%EA%B2%80%EC%A6%9D/%EA%B8%B0%ED%9A%8D%EC%95%88_%EC%82%AC%EC%8B%A4%EA%B2%80%EC%A6%9D_2026-12-08.md) |
| **인터뷰 질문지** | Claude와 Codex가 따로 두 번 검사. 2차에서 나온 13건까지 고침 | [1차](%EA%B2%80%EC%A6%9D/%EC%9D%B8%ED%84%B0%EB%B7%B0%EC%A7%88%EB%AC%B8%EC%A7%80_%EA%B2%80%EC%A6%9D_1%EC%B0%A8.md) · [2차](%EA%B2%80%EC%A6%9D/%EC%9D%B8%ED%84%B0%EB%B7%B0%EC%A7%88%EB%AC%B8%EC%A7%80_%EA%B2%80%EC%A6%9D_2%EC%B0%A8.md) |
| **시장과 수익구조 숫자** | 계산식을 다시 확인하고 고칠 숫자를 찾음 | [검증 결과](%EA%B2%80%EC%A6%9D/%EC%8B%9C%EC%9E%A5_%EC%82%AC%EC%97%85%EC%84%B1_%EA%B2%80%EC%A6%9D_2026-12-16.md) |

## 배포하면서 해결한 일

무료 DB의 하루 한도를 넘긴 일, 합친 뒤 연계 추천이 0명이 된 일, 시험용과 실제용 DB를 나눈 일을 [어려움과 해결](%EA%B2%80%EC%A6%9D/DB_%EB%B0%B0%ED%8F%AC_%EC%96%B4%EB%A0%A4%EC%9B%80%EA%B3%BC_%ED%95%B4%EA%B2%B0_2026-12-16.md)에 적었어요.

## 조사와 인터뷰

| 내용 | 자료 |
|---|---|
| 현장 인터뷰: 12곳에 연락해 3곳에서 답을 받음 | [인터뷰 한눈에](interview/1_%EC%9D%B8%ED%84%B0%EB%B7%B0_%EA%B2%B0%EA%B3%BC/%EC%9D%B8%ED%84%B0%EB%B7%B0_%EB%82%B4%EC%9A%A9_%ED%95%9C%EB%88%88%EC%97%90.md) · [질문지](interview/2_%EC%A7%88%EB%AC%B8%EC%A7%80) |
| 생활지원사와 전담복지사 업무, AI 돌봄 자료 | [배경 자료](interview/4_%EC%9E%90%EB%A3%8C) |
| 대구 노인 통계 | [통계 정리](%EC%9E%90%EB%A3%8C/%EB%85%B8%EC%9D%B8%ED%86%B5%EA%B3%84/%EB%8C%80%EA%B5%AC_%EB%85%B8%EC%9D%B8%ED%86%B5%EA%B3%84_%EC%A0%95%EB%A6%AC.md) |
| 대구 노인 지원 사업 31개 (앱의 연계 추천에 들어감) | [지원 사업 정리](%EC%9E%90%EB%A3%8C/%EB%85%B8%EC%9D%B8%EC%A7%80%EC%9B%90%EC%A0%95%EC%B1%85/%EB%8C%80%EA%B5%AC_%EB%85%B8%EC%9D%B8%EC%A7%80%EC%9B%90%EC%A0%95%EC%B1%85_%EB%8D%B0%EC%9D%B4%ED%84%B0_%EC%A0%95%EB%A6%AC.md) |
| 경쟁사와 수익구조 | [4쪽 요약](%EA%B2%BD%EC%9F%81%EC%82%AC_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0/2026-12-10_%EC%88%98%EC%9D%B5%EC%84%B1_%EC%82%AC%EC%97%85%EC%84%B1_%EB%B9%84%EA%B5%90%EC%99%80_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0_%EC%84%A4%EA%B3%84_v2.md) · [보고서](%EA%B2%BD%EC%9F%81%EC%82%AC_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0/2026-12-10_%EA%B2%BD%EC%9F%81%EC%82%AC_%EC%88%98%EC%9D%B5%EA%B5%AC%EC%A1%B0_%EC%82%AC%EC%97%85%EC%84%B1_v5.md) |

## 합친 작업

| PR | 내용 |
|---|---|
| [2번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/2) | 인터뷰 질문지와 배경 자료 |
| [5번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/5) | DB를 Cloudflare D1로 정하고 문서 고치기 |
| [14번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/14) | 제출용 `main` 정리와 최신 앱 반영 |
| [16번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/16) | 기록 · 긴급 화면 오류 고치기, README 화면 사진 |
| [17번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/17) | 긴급 단추가 잠기던 것 고치기 |
| [18번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/18) | 서비스와 캐릭터 이름을 아우리로 맞추기 |
| [19번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/19) | 최종 점검에서 찾은 오류 고치기 |
| [21번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/21) | `문서자료` 브랜치 정리 |
| [23번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/23) | README에 팀원별로 한 일 표 넣기 |
| [24번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/24) | 생활지원사 기록 화면 오류 10가지 고치기 |
| [26번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/26) | 긴급 [서비스 중지]를 누르면 실제로 중지되게 하기 |
| [27번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/27) | 좁은 창에서 표가 잘리던 것 고치기, README 새 주소 |
