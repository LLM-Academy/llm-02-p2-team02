# -*- coding: utf-8 -*-
# 에이전트 장(Agent 01·02·03)을 워크플로우 후보 "라"와 같은 캐릭터로 만든다. 혼자 열리는 html 하나.
import os, io, json, re
D = os.path.dirname(os.path.abspath(__file__))
src = io.open(os.path.join(D, "make_anim.py"), encoding="utf-8").read()
ns = {}
exec(src[src.index("def person"):src.index("CSS = ")], ns)   # 캐릭터 그림만 빌려 온다
person, AI = ns["person"], ns["AI"]
base = io.open(os.path.join(D, "base.css"), encoding="utf-8").read()

TAGS = "".join('<span class="chip%s">%s</span>' % (" dk" if i == 0 else "", t) for i, t in enumerate(
    ["식사량", "거동·낙상", "통증·질병", "기분·정서", "기억·인지", "그 밖 상태 6가지", "변화한 점", "체크해야 할 점"]))
URG = "".join('<span class="chip am">%s</span>' % t for t in
    ["사망", "사고", "학대 의심", "연락 두절", "급격한 건강악화", "종사자 안전 위협", "자살 관련 표현", "자살 시도", "서비스 거부", "실종", "재난"])
LINK = "".join('<span class="chip dk">%s</span>' % t for t in ["생활", "주거", "건강", "사회참여", "특화", "장기요양", "통합돌봄"])
ROW8 = '<div class="it on"><span class="score">8점</span><div><b>가상 어르신 E-○○○</b>%s</div></div>'
WHY = '<small>식사량 최근 4주 중 2주 나빠짐 (12/1부터, 평소: 하루 세 끼)</small>'
G = '<div class="it"></div>'

AG = [
 dict(tab="Agent 01", eb="02 무엇을 만들었나요 — 에이전트 ① Agent 01 · 생활지원사 업무지원",
  h1="말하고, 정리되고, <em>빠진 것을 되묻고</em>, 사람이 저장해요", here=[0, 1, 2], dev="phone", who="w", wname="생활지원사",
  note="정부 노인맞춤돌봄시스템 입력은 지금처럼 <b>따로</b> 해요. 긴급은 119·112 신고와 <b>전화 보고가 먼저</b>예요.",
  foot='출처 · 신은혜 "태그 구조" (2026-12-14 판) · PR #6 방문 전 알림 · PR #7 확인 요청 · lib/deepgram.ts, gemini.ts · 재훈 음성_에이전트 README · 서식 제10호 · 업무매뉴얼 128~130쪽 · 화면은 설명용 예시',
  steps=[
   dict(k="hu", who="생활지원사", t="말하거나 글로 메모해요", sub="방문 전 알림으로 지난번에 확인할 일을 먼저 봐요",
        hb='"죽이 반 넘게 남아 있었고요…"', rb="",
        dev='<div class="bx am">🔔 방문 전 알림<small>지난번에 확인할 일</small></div><div class="mic">🎙️</div><div class="bx c">말하기</div><div class="bx g c">⌨️ 글로 적기</div>',
        det='<div class="lab">입력은 두 가지예요</div><div class="two"><div><div class="ico">🎙️</div>말하기</div><div><div class="ico">⌨️</div>글로 적기</div></div><p>어르신과의 대화는 녹음하지 않아요. 방문 뒤 생활지원사의 메모만 받아요.</p>'),
   dict(k="ai", who="AI · Deepgram nova-3", t="소리를 글로 바꿔요", sub="잘 안 들린 낱말은 표시해요",
        hb="", rb="소리를 글로 바꿨어요. 잘 안 들린 낱말은 표시해 뒀어요.",
        dev='<div class="st">받아 적은 글</div><div class="bx tx">"죽이 <mark>반 넘게</mark> 남아 있었고요… 말씀이 적으셨어요."</div><div class="st">노란 표시 = 잘 안 들린 낱말</div>',
        det='<div class="lab">이 단계에서 쓰는 AI</div><div class="flow">🔊 <i>›</i> 📝</div><h3>Deepgram nova-3 · 한국어</h3><p>마이크가 안 되면 글로 적는 칸을 써요.</p>'),
   dict(k="ai", who="AI · 제미나이 3.5 Flash-Lite", t="항목별 태그와 업무일지 초안을 만들어요", sub="값마다 메모의 근거 문장을 붙여요",
        hb="", rb="항목별로 나누고, 값마다 근거 문장을 붙였어요.",
        dev='<div class="st">업무일지 초안</div><div class="bx"><span class="chip">식사량 소량</span><small>근거 · "죽이 반 넘게 남아…"</small></div><div class="bx"><span class="chip">틀니 통증</span></div><div class="bx"><span class="chip">경로당 미이용</span></div>',
        det='<div class="lab">메모를 나누는 항목 (태그)</div><div>' + TAGS + '</div><p>항목은 사업안내의 선정조사 문항을 근거로 삼았어요.</p>'),
   dict(k="ru", who="규칙 + AI · 되묻기", t="나빠졌는데 이유가 없을 때만 물어요", sub="",
        hb="", rb="나빠졌는데 이유가 메모에 없어요. 한 가지만 여쭤볼게요.",
        dev='<div class="st">추가 질문</div><div class="bx q">🤖 어르신이 이유를 말씀하셨나요?</div><div class="bx g c">확인 안 됨</div>',
        det='<div class="lab">언제 묻나요</div><div class="rule"><span class="chip am">나빠짐</span>＋<span class="chip am">이유 없음</span><i>›</i><span class="chip dk">물어요</span></div><p>그 밖에는 묻지 않아요.</p>'),
   dict(k="ru", who="규칙 · 근거 표시", t='근거가 메모에 없으면 "확인 필요"로 표시해요', sub="",
        hb="", rb="메모에 없는 내용은 채우지 않고 표시만 해요.",
        dev='<div class="st">업무일지 초안</div><div class="bx"><span class="chip">식사량 소량</span><small>✓ 근거 있음</small></div><div class="bx am"><b>방문 시각</b><small>⚠ 확인 필요 · 메모에 없어요</small></div>',
        det='<div class="lab">왜 넣었나요</div><h3>AI가 말하지 않은 시각을 채운 적이 있었어요</h3><p>그래서 근거가 없는 값은 사람이 확인하도록 만들었어요.</p>'),
   dict(k="hu", who="생활지원사", t="읽고 고친 뒤 저장해요", sub="저장한 기록은 전담 화면에 쌓여요",
        hb="읽어 보고 저장할게요.", rb="",
        dev='<div class="st">확인하고 저장</div><div class="bx pri c">저장</div><div class="bx g c">메모만 저장<small>AI가 안 될 때</small></div><div class="bx g c">못 만났어요<small>못 만난 날</small></div>',
        det='<div class="lab">저장한 뒤</div><div class="loop"><div>🖥️ 전담사회복지사가<br><b>[확인 요청]</b>으로 물어요</div><i>›</i><div>🔔 다음 <b>방문 전 알림</b>에<br>다시 떠요</div></div><p>전화로 다시 듣고 적지 않아도 돼요.</p>'),
  ]),
 dict(tab="Agent 02", eb="02 무엇을 만들었나요 — 에이전트 ② Agent 02 · 돌봄 우선순위 관리",
  h1="긴급은 <em>바로 맨 위</em>, 나머지는 <em>달라진 정도와 이유</em>로 보여 줘요", here=[3], dev="mon", who="s", wname="전담사회복지사",
  note="어르신끼리 순서를 정하는 공식 기준은 찾지 못했어요. 2점·4점은 선정조사지 배점에서 빌렸고, 더하는 방법은 저희가 설계했어요.",
  foot='출처 · 독거노인종합지원센터 「2026 전담사회복지사 업무매뉴얼」 110~111·128~130쪽, 16쪽 · 사업안내 182쪽 서식 제13호 · 정채은 에이전트B 2-12 (2026-12-14) · 화면 예시의 점수는 설명용 · [확인 중] 실제 코드로 돌린 순위 결과',
  steps=[
   dict(k="ru", who="규칙", t="긴급은 기다리지 않고 바로 맨 위에 올려요", sub="2026년 업무매뉴얼 기준 11가지",
        hb="", rb="긴급은 점수를 기다리지 않고 바로 올려요.",
        dev='<div class="st">먼저 챙길 목록</div><div class="it urg">🚨 <div><b>긴급 · 가상 어르신</b><small>유선 보고 1일 · 서류 보고 3일</small></div></div>' + G + G,
        det='<div class="lab">🚨 긴급 11가지</div><div>' + URG + '</div><div class="two"><div><small>유선 보고</small><b class="mid" style="color:var(--am)">1일</b></div><div><small>서류 보고</small><b class="mid" style="color:var(--am)">3일</b></div></div><p>처리 뒤 서식 제13호 초안을 만들어요.</p>'),
   dict(k="ru", who="규칙", t="나머지는 최근 4주 동안 나빠진 정도를 더해요", sub="순서는 AI가 아니라 규칙이 정해요",
        hb="", rb="순서는 제가 아니라 정해 둔 규칙이 계산해요.",
        dev='<div class="st">먼저 챙길 목록</div>' + (ROW8 % "") + G + G,
        det='<div class="lab">나빠진 항목마다</div><div class="two"><div><small>주의</small><b class="mid">2점</b></div><div><small>나쁨</small><b class="mid">4점</b></div></div><p>점수가 같으면 중점돌봄군 → 더 나빠진 분 → 거동·낙상 순이에요.</p>'),
   dict(k="ai", who="AI", t="AI는 한 줄 요약과 상담 질문만 써요", sub="왜 위에 있는지 화면에서 설명해요",
        hb="", rb="왜 위에 있는지 한 줄로 적었어요.",
        dev='<div class="st">먼저 챙길 목록</div>' + (ROW8 % WHY) + G + G,
        det='<div class="lab">화면에 보이는 것</div><h3>점수와 이유 한 줄</h3><p>화면에는 "몇 위"를 쓰지 않아요. 순위가 아니라 달라진 정도와 이유를 보여 줘요.</p>'),
   dict(k="hu", who="전담사회복지사", t="이유를 보고 사람이 정해요", sub="",
        hb="이유를 보고 제가 정할게요.", rb="",
        dev='<div class="st">먼저 챙길 목록</div>' + (ROW8 % WHY) + '<div class="btns"><span>확인함</span><span>순서 바꿈</span><span>이번 주 제외</span></div>' + G,
        det='<div class="lab">사람이 누르는 버튼</div><div class="btns big"><span>확인함</span><span>순서 바꿈</span><span>이번 주 제외</span></div><p>판단과 결정은 전담사회복지사가 해요.</p>'),
  ]),
 dict(tab="Agent 03", eb="02 무엇을 만들었나요 — 에이전트 ③ Agent 03 · 지역 복지자원 연계",
  h1="서비스 제공계획서 한 줄을 <em>제안</em>하고, <em>승인은 사람</em>이 해요", here=[4, 5], dev="mon", who="s", wname="전담사회복지사",
  note="기관 정보는 대구시 공개 데이터지만 <b>프로그램 내용은 가상</b>이에요. 연계 카드의 AI 문장은 12/14 확인 때 화면에 아직 연결되지 않았어요.",
  foot='출처 · 정채은 에이전트B "4단계 추천 방식", "UI팀 전달 화면 요구사항" F-2 · 업무매뉴얼 31·36쪽 (주기·빈도·시간) · data/ 대구 기관 자료 · 서식 제7호 · 화면은 설명용 예시',
  steps=[
   dict(k="ru", who="규칙", t="나빠진 신호와 이유로 연계 종류를 골라요", sub="",
        hb="", rb="신호와 이유를 보고 종류를 골랐어요.",
        dev='<div class="st">연계 제안</div><div class="bx"><span class="chip am">식사량 나빠짐</span>＋<span class="chip am">"돈이 부족해 보여요"</span></div><div class="dn">▼</div><div class="bx c"><span class="chip dk">생활지원</span></div>',
        det='<div class="lab">연계 7가지 · 한 분에게 최대 3가지</div><div>' + LINK + '</div>'),
   dict(k="ru", who="규칙", t="가까운 기관을 찾아요", sub="경로당은 같은 동, 복지관은 같은 구",
        hb="", rb="가까운 곳부터 찾았어요.",
        dev='<div class="st">연계 제안</div><div class="bx">📍 <b>같은 동</b> 경로당</div><div class="bx">📍 <b>같은 구</b> 노인복지관</div>',
        det='<div class="lab">찾는 범위 · 대구</div><div class="three"><div><b class="mid">1,648</b><small>경로당</small></div><div><b class="mid">20</b><small>노인복지관</small></div><div><b class="mid">59</b><small>구·군별 공공기관</small></div></div>'),
   dict(k="ai", who="AI", t="서식 제7호 한 줄의 문장을 써요", sub="서비스 목표와 상세 내용",
        hb="", rb="목표와 내용 문장만 써요. 주기·빈도·시간은 비워 둬요.",
        dev='<div class="st">서비스 제공계획서 (서식 제7호) 한 줄</div><div class="bx"><small>서비스 목표</small><i class="ln"></i></div><div class="bx"><small>상세 내용</small><i class="ln"></i><i class="ln s"></i></div><div class="bx g"><small>주기 · 빈도 · 시간</small><b style="color:var(--ink3)">비어 있음</b></div>',
        det='<div class="lab">AI가 쓰는 칸과 안 쓰는 칸</div><div class="two"><div><small>AI가 써요</small><b>목표 · 상세 내용</b></div><div><small>사람이 채워요</small><b>주기 · 빈도 · 시간</b></div></div>'),
   dict(k="hu", who="전담사회복지사", t="주기·빈도·시간을 채우고 승인해요", sub="승인하면 결정이 기록으로 남아요",
        hb="제가 채우고 승인할게요.", rb="",
        dev='<div class="st">서비스 제공계획서 (서식 제7호) 한 줄</div><div class="bx"><small>서비스 목표</small><i class="ln"></i></div><div class="bx"><small>상세 내용</small><i class="ln"></i><i class="ln s"></i></div><div class="bx am" style="position:relative"><small>주기 · 빈도 · 시간</small><b>사람이 채움 ✓</b><div class="stamp">승인</div></div>',
        det='<div class="lab">끝은 항상 사람이에요</div><h3>승인해야 후속 업무가 돼요</h3><p>AI는 제안까지만 해요.</p>'),
  ]),
]

CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.slide{position:relative}
.tabs{position:absolute;right:72px;top:46px;display:flex;gap:8px}
.tabs span{font-size:16px;font-weight:800;color:var(--am);background:var(--aml);border:1px solid var(--amb);border-radius:999px;padding:7px 16px;cursor:pointer}
.tabs span.on{color:#fff;background:var(--am)}
.hd h1{font-size:40px}
.strip{flex:none;display:flex;gap:8px;align-items:center}
.strip b{flex:none;font-size:15.5px;color:var(--ink3);margin-right:4px}
.strip div{flex:1;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;border:1px solid var(--line);color:#b9b4c6;background:#fff}
.strip div.here{color:#fff;background:var(--pd);border-color:var(--pd);box-shadow:0 4px 12px rgba(74,46,151,.3)}
.scene{flex:1;min-height:0;border-radius:24px;background:linear-gradient(180deg,#faf8ff 0%,#f3eefc 100%);border:1px solid var(--pl2);display:flex;gap:26px;padding:22px 26px;align-items:stretch;cursor:pointer;overflow:hidden}
.acol{flex:none;width:190px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}
.acol .nm{font-size:17px;font-weight:800;color:var(--am);text-align:center}
.rcol{flex:none;width:230px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}
.rcol .nm{font-size:17px;font-weight:800;color:var(--pd)}
.fig{width:150px;height:234px;transition:all .5s}.rfig{width:128px;height:146px;transition:all .5s}
.dim{opacity:.38;filter:saturate(.5)}
.act{animation:bob 1.1s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-8px)}}
.act .mouth{animation:talk .32s ease-in-out infinite;transform-origin:70px 81px;transform-box:view-box}
@keyframes talk{50%{transform:scaleY(2.6)}}
.arm{transform-origin:108px 122px;transform-box:view-box}
.act .arm{animation:wave .7s ease-in-out infinite}
@keyframes wave{50%{transform:rotate(-38deg)}}
.eyes{animation:blink 2.4s infinite;transform-origin:75px 74px;transform-box:view-box}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.act .ant{animation:glow .5s ease-in-out infinite}
@keyframes glow{50%{fill:#fff}}
.say{position:relative;background:#fff;border:3px solid var(--p);border-radius:20px;padding:12px 16px;font-size:18.5px;font-weight:800;line-height:1.4;margin-bottom:14px;animation:pop .5s cubic-bezier(.4,1.6,.5,1)}
.say::after{content:"";position:absolute;left:50%;margin-left:-10px;bottom:-21px;border:10px solid transparent;border-top-color:var(--p)}
.acol .say{border-color:var(--am)}.acol .say::after{border-top-color:var(--am)}
@keyframes pop{0%{transform:scale(.3);opacity:0}}
.dev{flex:none;display:flex;flex-direction:column}
.phone{flex:1;width:300px;border:11px solid #1d1a26;border-radius:44px;background:#fff;padding:22px 16px 16px}
.mon{flex:1;width:460px;border:11px solid #1d1a26;border-radius:18px;background:#fff;padding:16px 18px}
.stand{align-self:center;width:130px;height:22px;background:#1d1a26;clip-path:polygon(24% 0,76% 0,100% 100%,0 100%)}
.scr{height:100%;display:flex;flex-direction:column;gap:10px;justify-content:center;animation:fade .5s}
@keyframes fade{0%{opacity:0;transform:translateY(14px)}}
.st{font-size:15px;font-weight:800;color:var(--ink3)}
.bx{border-radius:13px;border:1px solid var(--pl2);background:var(--pll);padding:10px 13px;font-size:17.5px;font-weight:700;line-height:1.4;color:var(--ink)}
.bx small{display:block;font-size:14.5px;font-weight:700;color:var(--ink3)}
.bx.am{background:var(--aml);border-color:var(--amb)}.bx.g{background:var(--gr);border-color:var(--grb)}
.bx.c{text-align:center}.bx.pri{background:var(--pd);border-color:var(--pd);color:#fff;font-size:22px;padding:14px}
.bx.q{background:#fff;border:2px solid var(--p);font-size:19px}
.bx.tx{font-size:19px;background:#fff}
.bx .chip{margin:0 4px 0 0}
.bx .ln{display:block;height:8px;border-radius:4px;background:var(--pl2);margin-top:7px}.bx .ln.s{width:60%}
.mic{align-self:center;width:92px;height:92px;border-radius:50%;background:var(--am);display:flex;align-items:center;justify-content:center;font-size:44px;box-shadow:0 0 0 12px rgba(163,95,0,.14)}
.dn{text-align:center;color:var(--p);font-weight:800;line-height:.8}
.it{min-height:44px;border-radius:11px;background:var(--gr);border:1px solid var(--grb);display:flex;align-items:center;gap:12px;padding:8px 12px;font-size:17.5px;color:var(--ink)}
.it.on{background:var(--pll);border:2px solid var(--p)}
.it.urg{background:#fdecea;border:2px solid #c4342b;font-size:26px}.it.urg b{font-size:18px;color:#c4342b}
.it small{display:block;font-size:14.5px;font-weight:700;color:var(--ink2);line-height:1.35}
.btns{display:flex;gap:8px;flex-wrap:wrap}
.btns span{font-size:15.5px;font-weight:800;border:2px solid var(--am);border-radius:9px;padding:6px 12px;color:var(--am);background:#fff}
.btns.big span{font-size:21px;padding:10px 18px}
.stamp{position:absolute;right:10px;top:-18px;width:80px;height:80px;border-radius:50%;border:5px solid #c4342b;color:#c4342b;background:rgba(255,255,255,.92);font-size:23px;font-weight:800;display:flex;align-items:center;justify-content:center;transform:rotate(-12deg);animation:stamp .5s cubic-bezier(.5,1.8,.5,1) .4s backwards}
@keyframes stamp{0%{transform:rotate(-12deg) scale(3);opacity:0}}
.dcol{flex:1;min-width:0;display:flex;flex-direction:column;gap:14px}
.det{flex:1;min-height:0;background:#fff;border:1px solid var(--line);border-radius:18px;padding:22px 24px;display:flex;flex-direction:column;gap:14px;justify-content:center;animation:fade .5s}
.det h3{font-size:27px;font-weight:800;color:var(--pd);line-height:1.3;letter-spacing:-.02em}
.det p{font-size:20px;line-height:1.5;color:var(--ink2)}
.det small{display:block;font-size:15px;font-weight:800;color:var(--ink3)}
.two,.three,.loop,.rule,.flow{display:flex;gap:12px;align-items:center}
.two>div,.three>div{flex:1;border-radius:14px;background:var(--pll);border:1px solid var(--pl2);padding:12px 14px;text-align:center;font-size:20px;font-weight:800}
.three .mid{font-size:38px}
.loop>div{flex:1;border-radius:14px;background:var(--pll);border:1px solid var(--pl2);padding:12px;font-size:18px;line-height:1.4;text-align:center}
.loop i,.rule i,.flow i{font-style:normal;color:var(--p);font-size:30px;font-weight:800}
.rule{flex-wrap:wrap;font-size:22px;font-weight:800}.rule .chip{margin:0;font-size:19px}
.flow{font-size:52px}
.ico{font-size:40px;line-height:1.2}
.dcol .note{align-self:stretch;font-size:15.5px}
.cap{flex:none;height:56px;display:flex;align-items:center;gap:14px;font-size:29px;font-weight:800;letter-spacing:-.02em}
.cap .n{flex:none;height:46px;border-radius:23px;padding:0 16px;background:var(--pd);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px}
.cap .wh{flex:none;font-size:17px;border-radius:999px;padding:6px 15px;background:var(--pl);color:var(--pd)}
.cap.hu .n{background:var(--am)}.cap.hu .wh{background:var(--aml);color:var(--am)}
.cap.ru .n{background:var(--grd)}.cap.ru .wh{background:var(--gr);color:var(--grd)}
.cap .sub{font-size:20px;font-weight:700;color:var(--ink3)}
.still *{animation:none!important;transition:none!important}
"""

HTML = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>에이전트 장 · 같은 캐릭터</title>
<style>__BASE____CSS__</style></head><body><div class="wrap" id="wrap"><section class="slide">
<div class="tabs" id="tabs"></div>
<div class="hd"><div class="bar"></div><div class="eb" id="eb"></div><h1 id="h1"></h1></div>
<div class="bd" style="gap:12px;margin:14px 0 10px">
 <div class="strip" id="strip"></div>
 <div class="scene" id="scene">
  <div class="acol"><div id="hb"></div><div class="fig" id="fig"></div><div class="nm" id="wn"></div></div>
  <div class="dev" id="dev"></div>
  <div class="rcol"><div id="rb"></div><div class="rfig" id="rfig">__AI__</div><div class="nm">AI · 규칙</div></div>
  <div class="dcol"><div class="det" id="det"></div><div class="note" id="note"></div></div>
 </div>
 <div class="cap" id="cap"></div>
</div>
<div class="foot"><div id="foot"></div><div class="pg" id="pg"></div></div>
</section></div>
<script>
var AG=__DATA__,P={w:__PW__,s:__PS__};
var WF=["1 · 말해요","2 · 초안으로 정리","3 · 읽고 저장","4 · 목록에 반영","5 · 도움 제안","6 · 승인"];
var a=0,s=0,$=function(i){return document.getElementById(i)};
function show(){var g=AG[a],t=g.steps[s];
 $('tabs').innerHTML=AG.map(function(x,i){return '<span class="'+(i==a?'on':'')+'" onclick="event.stopPropagation();a='+i+';s=0;show()">'+x.tab+'</span>'}).join('');
 $('eb').textContent=g.eb;$('h1').innerHTML=g.h1;
 $('strip').innerHTML='<b>워크플로우에서 지금 여기 ▸</b>'+WF.map(function(w,i){return '<div class="'+(g.here.indexOf(i)>=0?'here':'')+'">'+w+'</div>'}).join('');
 $('fig').innerHTML=P[g.who];$('wn').textContent=g.wname;
 $('fig').className='fig '+(t.k=='hu'?'act':'dim');$('rfig').className='rfig '+(t.k=='hu'?'dim':'act');
 $('hb').innerHTML=t.hb?'<div class="say">'+t.hb+'</div>':'';$('rb').innerHTML=t.rb?'<div class="say">'+t.rb+'</div>':'';
 $('dev').innerHTML='<div class="'+g.dev+'"><div class="scr">'+t.dev+'</div></div>'+(g.dev=='mon'?'<div class="stand"></div>':'');
 $('det').outerHTML='<div class="det" id="det">'+t.det+'</div>';
 $('note').innerHTML='<span>'+g.note+'</span>';
 $('cap').className='cap '+t.k;$('cap').innerHTML='<div class="n">'+(s+1)+' / '+g.steps.length+'</div><div class="wh">'+t.who+'</div>'+t.t+(t.sub?' <span class="sub">· '+t.sub+'</span>':'');
 $('foot').textContent=g.foot;$('pg').textContent=12+a;}
function next(){if(s<AG[a].steps.length-1)s++;else if(a<AG.length-1){a++;s=0}else{a=0;s=0}show()}
function prev(){if(s>0)s--;else if(a>0){a--;s=AG[a].steps.length-1}show()}
$('scene').onclick=next;
document.onkeydown=function(e){if(e.key=='ArrowRight'||e.key==' ')next();if(e.key=='ArrowLeft')prev()};
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);$('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
var m=location.hash.match(/^#(\\d)-(\\d)$/);if(m){document.body.className='still';a=m[1]-1;s=m[2]-1}
show();
</script></body></html>"""

out = (HTML.replace("__BASE__", base).replace("__CSS__", CSS).replace("__AI__", AI)
       .replace("__DATA__", json.dumps(AG, ensure_ascii=False))
       .replace("__PW__", json.dumps(person("w"))).replace("__PS__", json.dumps(person("s"))))
io.open(os.path.join(D, "agents.html"), "w", encoding="utf-8").write(out)
print("ok", len(out), [len(g["steps"]) for g in AG])
