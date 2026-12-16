# 지해나 — 시나리오 · 더미데이터 · 발표 · 시연 영상

**아우리**는 생활지원사의 기록을 전담복지사의 할 일로 이어 주는 AI 웹 서비스예요. 가상 어르신 241명을 만들고, 발표 자료와 시연 영상을 맡았어요. 어르신과 기록은 모두 가상이에요.

- **최종 코드와 실행 방법**: [`main` 브랜치](https://github.com/LLM-Academy/llm-02-p2-team02/blob/main/README.md)
- **배포 주소**: https://auri-team02.vercel.app (가상 데이터 · 로그인 필요)

> 이 브랜치에는 지해나의 작업만 모았어요. 어르신은 모두 가상이에요. 앱은 `main`에서 실행해 주세요. 문서는 쓴 날의 내용 그대로라 나중에 바뀐 결정이 남아 있을 수 있어요.

## 기획과 근거 자료

| 내용 | 문서 |
|---|---|
| 팀 기준 문서 | [project.md](project.md) |
| 사업안내에서 서비스에 필요한 것 | [사업안내 요약](%EC%82%AC%EC%97%85%EC%95%88%EB%82%B4_%EC%9A%94%EC%95%BD_%EB%B0%8F_%EC%84%9C%EB%B9%84%EC%8A%A4_%ED%95%84%EC%9A%94%EC%A0%95%EB%B3%B4.md) |
| 대구 구 · 군별 독거노인 통계 | [통계 정리](scenario/%EB%8C%80%EA%B5%AC_%EB%85%B8%EC%9D%B8%EB%8F%8C%EB%B4%84_%ED%86%B5%EA%B3%84.md) |
| 시나리오의 바탕이 된 실제 보도 사례 | [현장사례 근거](scenario/%ED%98%84%EC%9E%A5%EC%82%AC%EB%A1%80_%EA%B7%BC%EA%B1%B0.md) |
| 비슷한 서비스와 비교 | [안부드림 비교](%EC%95%88%EB%B6%80%EB%93%9C%EB%A6%BC_%EB%B9%84%EA%B5%90.html) |

## 가상 시나리오와 더미데이터

| 내용 | 자료 |
|---|---|
| 첫 견본 어르신 (식사량 감소) | [견본](scenario/%EA%B2%AC%EB%B3%B8_%EC%96%B4%EB%A5%B4%EC%8B%A001_%EC%8B%9D%EC%82%AC%EB%9F%89%EA%B0%90%EC%86%8C.md) · [명세서](scenario/%EA%B2%AC%EB%B3%B8_%EC%96%B4%EB%A5%B4%EC%8B%A001_%EB%AA%85%EC%84%B8%EC%84%9C.md) |
| 데이터를 만드는 규칙 | [생성 규칙](scenario/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0_%EC%83%9D%EC%84%B1%EA%B7%9C%EC%B9%99.md) · [구별 배분표](scenario/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0_%EA%B5%AC%EB%B3%84_%EB%B0%B0%EB%B6%84%ED%91%9C.md) |
| **최종본 241명** (폴더 이름은 240이지만 1명을 더했어요) | [최종본 폴더](scenario/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_%EC%B5%9C%EC%A2%85) |
| 최종본을 어떻게 검사하고 고쳤나 | [검사 결과](scenario/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_%EC%B5%9C%EC%A2%85/%EA%B2%80%EC%82%AC%EA%B2%B0%EA%B3%BC.md) · [바뀐 목록](scenario/%EB%8D%94%EB%AF%B8%EB%8D%B0%EC%9D%B4%ED%84%B0/%EB%8B%AC%EC%84%9C%EA%B5%AC_240_%EC%B5%9C%EC%A2%85/%EB%B0%94%EB%80%90%EB%AA%A9%EB%A1%9D.md) |
| GPT 검토 결과를 원본과 다시 대조 | [교차 검증](scenario/%EA%B2%80%EC%A6%9D_%EB%B0%B0%EC%9A%B0%EA%B8%B0/4_%EA%B5%90%EC%B0%A8%EA%B2%80%EC%A6%9D_GPT%EA%B2%80%ED%86%A0_%EC%9E%AC%ED%99%95%EC%9D%B8.md) |
| 지도와 칠판 모양 대시보드 예시 | [예시 대시보드](scenario/%EC%98%88%EC%8B%9C_%EB%8C%80%EC%8B%9C%EB%B3%B4%EB%93%9C) |
| 시연 인물을 DB에 맞추기 | [시연 DB 정리](scenario/%EC%8B%9C%EC%97%B0_DB%EB%84%A3%EA%B8%B0_%EC%A0%95%EB%A6%AC.md) |

## 발표 자료

| 내용 | 자료 |
|---|---|
| 중간발표 (12월 14일) | [중간발표](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%A4%91%EA%B0%84%EB%B0%9C%ED%91%9C_1214.html) |
| 최종 발표 슬라이드 | [최종덱](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%B5%9C%EC%A2%85%EB%8D%B1) · [장별 구성](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%B5%9C%EC%A2%85_15%EC%9E%A5_%EA%B5%AC%EC%84%B1.md) |
| 대본 | [전체 대본](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EB%8C%80%EB%B3%B8.md) · [10분 대본](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EB%8C%80%EB%B3%B8_10%EB%B6%84.md) |
| 발표 문구와 출처 | [발표 내용](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9.md) · [근거자료](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EA%B7%BC%EA%B1%B0%EC%9E%90%EB%A3%8C.md) |
| 장별 화면과 후보 시안 | [화면캡처](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%ED%99%94%EB%A9%B4%EC%BA%A1%EC%B2%98) |

## 시연 영상

| 내용 | 자료 |
|---|---|
| 시나리오와 장면 설명 | [시나리오](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81_%EC%8B%9C%EB%82%98%EB%A6%AC%EC%98%A4_%EC%A0%95%EB%A6%AC.md) · [장면 설명](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81/%EC%9E%A5%EB%A9%B4%EC%84%A4%EB%AA%85.html) |
| 해설 대사 | [클로바 대사](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81/%ED%81%B4%EB%A1%9C%EB%B0%94_%EB%8C%80%EC%82%AC.md) |
| 영상을 만드는 코드 | [시연영상 폴더](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81) · [인수인계](%EB%B0%9C%ED%91%9C%EB%82%B4%EC%9A%A9/%EC%8B%9C%EC%97%B0%EC%98%81%EC%83%81/%EC%9D%B8%EC%88%98%EC%9D%B8%EA%B3%84.md) |

## 합친 작업

| PR | 내용 |
|---|---|
| [1번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/1) | 프로젝트 문서와 참고 자료 |
| [4번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/4) | 팀 역할과 일정 정리 |
| [8번](https://github.com/LLM-Academy/llm-02-p2-team02/pull/8) | 달서구 더미데이터 최종본 241명 |
