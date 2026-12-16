# lib — 화면이 쓰는 코드

메모 처리 코드는 이재훈의 음성 에이전트를 앱에 이은 것이에요.

| 파일 | 하는 일 |
|---|---|
| [api.ts](api.ts) | 화면이 서버를 부르는 곳 |
| [mock.ts](mock.ts) | 키 없이 볼 때 쓰는 예시 결과. 메모 쪽은 [mockMemo.ts](mockMemo.ts) |
| [todayList.ts](todayList.ts) | 예시 모드의 오늘의 목록 15명 |
| [links.ts](links.ts) | 연계 추천 카드 규칙 |
| [programs.ts](programs.ts) | 지원 사업 31개 (이재훈 조사) |
| [useSpeech.ts](useSpeech.ts) | 말하기 단추. 녹음은 [useRecorder.ts](useRecorder.ts) |
| [voiceLink.ts](voiceLink.ts) | 음성 에이전트와 화면 잇기 |
| [caregiverTodos.ts](server/caregiverTodos.ts) | 방문 전 알림 (신은혜 요청) |
