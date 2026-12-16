# lib — 서버가 하는 일

로그인, 점수 계산, 긴급 처리, AI 부르기를 맡는 코드예요. 점수 규칙과 AI 프롬프트는 정채은이 썼어요.

| 파일 | 하는 일 |
|---|---|
| [auth.ts](auth.ts) | 로그인 확인과 직군 나누기 |
| [score.ts](server/score.ts) | 오늘의 목록 점수 계산 |
| [ranking.ts](server/ranking.ts) | 점수로 순서를 정해 DB와 맞추기 |
| [cause.ts](server/cause.ts) | 연계 추천의 이유를 하나로 정하기 |
| [emergency.ts](server/emergency.ts) | 긴급 처리 결과와 직접 등록 저장 |
| [emergencyOrder.ts](emergencyOrder.ts) | 생명이 위험할 수 있는 긴급을 먼저 보여 주기 |
| [emergencyEvidence.ts](emergencyEvidence.ts) | 긴급 카드에 함께 볼 기록 붙이기 |
| [form13.ts](server/form13.ts) | 서식 제13호 초안 |
| [dashboard.ts](server/dashboard.ts) | 전담복지사 화면 자료 모으기 |
| [marks.ts](server/marks.ts) | 어르신 상세에 태그 근거 보내기 |
| [actions.ts](server/actions.ts) | 전담복지사가 누른 것 저장 |
| [links.ts](server/links.ts) | 연계 채택과 거절 저장 |
| [linkCard.ts](server/linkCard.ts) | 연계 카드 문장 만들기 |
| [aiCore.ts](server/aiCore.ts) | AI 기능이 같이 쓰는 코드. [aiLine.ts](server/aiLine.ts)와 [consultPrep.ts](server/consultPrep.ts)는 최종 화면에 안 보여요 |
| [longRunners.ts](longRunners.ts) | 오래 이어진 분 찾기 |
| [weekPlan.ts](weekPlan.ts) | 이번 주 방문과 전화 횟수 |
| [worklog.ts](worklog.ts) | 업무일지 첫 문장과 안전확인 결과 |
| [usage.ts](usage.ts) | AI 부른 횟수 세기 |
