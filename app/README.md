# app — 서버 기능과 로그인 화면

화면이 부르는 서버 기능(API)과 로그인 화면이에요. 모두 DB와 이어져 있어요.

| 위치 | 하는 일 |
|---|---|
| [로그인 · 로그아웃](api/login/route.ts) | 계정을 확인하고 자기 직군 화면으로 보내요. [로그아웃](api/logout/route.ts), [로그인 화면](login/page.tsx) |
| [전담복지사 화면 자료](api/social-worker/dashboard/route.ts) | 긴급, 오늘의 목록, 어르신 기록을 한 번에 보내요 |
| [긴급](api/emergencies) | 직접 등록, 처리 결과, 제13호 초안 저장, 신고함 표시, 새 긴급 확인 |
| [확인 요청](api/check-requests/route.ts) | 생활지원사에게 물어볼 것을 보내요 |
| [연계 추천](api/elders) | 채택, 거절, 연계 끝남을 저장하고 중지한 서비스를 다시 시작해요. 카드 문장은 [link-card](api/link-card/route.ts)가 만들어요 |
| [오늘의 목록 처리](api/feedback/route.ts) | 확인, 수정, 무시를 저장해요 |
| [연락 안 됨 처리](api/no-contact) | 간접 확인됨, 연락 두절을 저장해요 |
