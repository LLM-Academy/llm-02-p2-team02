# 무료로 쓸 수 있는 AI 후보 (태깅 검증용)

- 2026-12-14 조사 (웹 검색만 했어요. 가입·다운로드·실행은 하지 않았어요)
- 기준: 돈이 들지 않을 것, 한국어 메모를 읽고 정해진 JSON으로 답할 것
- ⚠️ 무료 한도는 자주 바뀌고, 출처마다 숫자가 달라요. 아래 숫자는 대부분 제3자 사이트에서 읽은 값이에요. 쓰기 전에 각 서비스 콘솔에서 우리 계정 숫자를 꼭 확인해 주세요.

## 1. 비교표

| 후보 | 무료 한도 (확인 필요) | 필요한 것 | 한국어 · JSON | 추천 |
|---|---|---|---|---|
| **Gemma 4** (지금 Gemini 키) | 하루 약 14,400번, 분당 30번, 분당 1.6만 토큰 [1][2] | 없음 (지금 키 그대로, 코드에서 모델 이름만 바꿈) | 한국어 괜찮음. **JSON 강제(스키마) 기능이 되는지 확인 못 함** → 프롬프트로 JSON을 받고 서버에서 검사 | ◎ 1순위 |
| Gemini Flash-Lite (지금 쓰는 것) | 분당 약 15번, 하루 수백 번 수준이라는 글이 있으나 숫자 엇갈림 [3][4] | 없음 | 좋음 · JSON 스키마 됨 | 기준점 (비교 대상) |
| Gemini Flash | 하루 약 20번, 분당 5번 [5][6] | 없음 | 좋음 · JSON 스키마 됨 | △ 30건을 하루에 못 끝냄 |
| Gemini Pro | 무료 0번 [5] | 유료 | - | ✕ |
| **Groq** (gpt-oss-120b 등) | gpt-oss-120b 하루 약 1,000번, 분당 30번, 하루 20만 토큰 (제3자) [7][8] | 새 가입 + 키 (카드 없음) | 한국어 보통~좋음 · JSON 모드 있음 | ◎ 2순위 |
| OpenRouter `:free` 모델 | 하루 50번, 분당 20번 ($10 충전 전) [9][10] | 새 가입 + 키 | 모델마다 다름 · 모델마다 JSON 지원 다름 | ○ 30건은 하루에 되지만 여유 적음 |
| Cloudflare Workers AI | 하루 1만 Neuron (모든 모델 합쳐서, 큰 모델은 금방 씀) [11] | **새 가입 없음** (DB에 쓰는 Cloudflare 계정) · Workers AI 권한 토큰 새로 만들기 | 모델마다 다름 · 일부 모델 JSON 모드 | ○ 3순위 후보 |
| Hugging Face Inference Providers | 무료 계정 한 달 $0.10 어치 [12] | 새 가입 + 토큰 | 모델마다 다름 | ✕ 30건도 모자랄 수 있음 |
| Cerebras | 2026-07 무료 등급 끝남. $5 한 번 (카드 필요, 30일) [13][14] | 가입 + 카드 | - | ✕ |
| **로컬 Ollama + EXAONE 3.5 7.8B** (LG, 한국어 모델) | 한도 없음 (내 컴퓨터) | Ollama 설치 + 모델 내려받기 약 4.8GB (2.4B는 1.6GB, 32B는 19GB) [15] · 메모리 8GB 이상 권장 | 한국어 강함 · Ollama가 JSON 스키마를 강제해 줌 [16] | ○ 3순위 후보 |

## 2. "정답 있는 메모 30건으로 비교" 추천 3개

1. **Gemma 4 (지금 Gemini 키)** — 새 가입·설치 없이 바로 돼요. 한도가 넉넉해서(하루 약 1.4만 번) 30건을 여러 번 돌릴 수 있어요. 다만 JSON 스키마 강제가 안 될 수 있어서, 답 모양이 틀린 횟수도 같이 세요.
2. **Groq gpt-oss-120b** — 가입과 키만 있으면 돼요(카드 없음). 하루 약 1,000번이라 30건은 충분해요. 큰 모델이라 태깅 정확도 비교 상대로 좋아요.
3. **Cloudflare Workers AI** 또는 **로컬 Ollama EXAONE 3.5 7.8B** 중 하나
   - Workers AI: 이미 있는 Cloudflare 계정이라 새 가입이 없어요. Neuron 한도가 모델 크기에 따라 빨리 줄어요.
   - EXAONE: 한국어에 강하고 한도가 없지만, 설치와 4.8GB 내려받기가 필요해요. 발표 컴퓨터 성능을 봐야 해요.

비교할 때 셀 것: 정답과 같은 태그 수, JSON 모양이 틀린 횟수, 한 건 걸린 시간, 한도(429)에 걸린 횟수.

## 3. 쓰기 전에 확인할 것

- Gemini 한도 숫자는 Google이 더 이상 표로 공개하지 않는다는 글이 있어요 [6]. AI Studio의 우리 프로젝트 한도 화면에서 Gemma·Flash-Lite 숫자를 직접 봐 주세요.
- Groq는 2026-12-14부터 모델마다 하루 100번으로 줄인다는 글이 하나 있지만 공식 확인은 못 했어요 [8]. 콘솔 Limits 화면에서 확인해 주세요.
- 지금 코드(lib/gemini.ts)는 Gemini Interactions 주소만 불러요. Groq·OpenRouter·Ollama는 OpenAI 모양 주소라 시험용 부르기 코드가 따로 필요해요.

## 출처

1. [Google AI Studio (Gemini API) Free Tier: 16 Models (freeinference.dev)](https://freeinference.dev/providers/google-ai-studio--gemini-api/)
2. [gemini-free-tier-limits README (GitHub)](https://github.com/naveencreation/gemini-free-tier-limits/blob/main/README.md)
3. [Gemini API rate limits (Google 공식)](https://ai.google.dev/gemini-api/docs/rate-limits)
4. [Google AI Studio free tier (mintlify · free-llm-api-resources)](https://mintlify.com/cheahjs/free-llm-api-resources/providers/free/google-ai-studio)
5. [Gemini API Free Tier Limits: 20 Requests a Day (imisofts)](https://imisofts.com/blog/gemini-api-free-tier-limits/)
6. [Gemini's free tier, measured (aiplug.work)](https://aiplug.work/en/blog/gemini-free-tier-limits)
7. [Groq rate limits (Groq 공식)](https://console.groq.com/docs/rate-limits)
8. [Groq free tier daily request limits 2026 guide (activepieces)](https://www.activepieces.com/blog/groq-free-tier-daily-request-limits-2026-guide)
9. [OpenRouter pricing (공식)](https://openrouter.ai/pricing)
10. [OpenRouter rate limits (truefoundry)](https://www.truefoundry.com/blog/openrouter-rate-limits-your-free-tier-depends-on-what-youve-already-paid)
11. [Workers AI pricing (Cloudflare 공식)](https://developers.cloudflare.com/workers-ai/platform/pricing/)
12. [Inference Providers pricing (Hugging Face 공식)](https://huggingface.co/docs/inference-providers/pricing)
13. [Cerebras rate limits (공식)](https://inference-docs.cerebras.ai/support/rate-limits)
14. [Cerebras free tier credit trial (usagepricing)](https://www.usagepricing.com/blueprint/activity/cerebras-2026-07-21-free-tier-credit-trial)
15. [exaone3.5 (Ollama 라이브러리)](https://ollama.com/library/exaone3.5:7.8b)
16. [Structured outputs (Ollama 공식)](https://docs.ollama.com/capabilities/structured-outputs)
