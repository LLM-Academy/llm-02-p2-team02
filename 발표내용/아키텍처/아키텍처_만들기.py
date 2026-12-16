# -*- coding: utf-8 -*-
import os, io
D=os.path.dirname(os.path.abspath(__file__))
base=io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
CSS="""
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.flow{display:grid;grid-template-columns:1fr 46px 1.55fr 46px 1fr 46px 1fr;align-items:stretch;flex:none;height:402px}
.ar{display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:var(--p)}
.bx{border-radius:16px;border:1px solid var(--pl2);padding:10px 14px;display:flex;flex-direction:column;gap:6px;justify-content:center;background:#fff}
.bx.pp{background:var(--pll)}
.bx.hu{background:var(--aml);border-color:var(--amb)}
.bx h3{font-size:30px;font-weight:800;letter-spacing:-.02em;display:flex;align-items:center;gap:8px}
.bx .s{font-size:21px;font-weight:700;color:var(--ink2);line-height:1.3}
.bx .sub{font-size:25px;font-weight:800;line-height:1.3}
.why{font-size:15.5px;font-weight:700;color:var(--ink3);line-height:1.35;border-top:1px dashed var(--line);padding-top:5px;margin-top:2px}
.tg{flex:none;font-size:16px;font-weight:800;border-radius:999px;padding:1px 10px;color:#fff}
.tg.ai{background:var(--p)}.tg.hu{background:var(--am)}.tg.ru{background:var(--grd)}
.cn{display:inline-flex;gap:3px;margin-left:auto}
.cn i{font-style:normal;width:26px;height:26px;border-radius:50%;background:var(--am);color:#fff;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center}
.ext{background:#fff;border:2px solid var(--p);border-radius:12px;padding:6px 10px}
.ext b{font-size:23px;display:flex;align-items:center;gap:8px}
.ext span{font-size:18px;font-weight:700;color:var(--ink2)}
.rule{background:var(--gr);border:1px solid var(--grb);border-radius:12px;padding:6px 10px;font-size:18.5px;font-weight:700;line-height:1.3}
.core{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;flex:none;height:150px}
.k{border-radius:16px;border:1px solid var(--pl2);background:var(--pll);padding:8px 16px;display:flex;flex-direction:column;justify-content:center;gap:4px}
.k .t{font-size:25px;font-weight:800;display:flex;align-items:center;gap:10px;line-height:1.25}
.k .t i{font-style:normal;flex:none;width:36px;height:36px;border-radius:50%;background:var(--am);color:#fff;font-size:21px;display:flex;align-items:center;justify-content:center}
.k .p{font-size:19.5px;font-weight:700;color:var(--ink2);line-height:1.35}
.k .p b{color:var(--p)}
.status{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ok{background:#e8f5ec;border:1px solid #b8dcc2;border-radius:12px;padding:6px 14px;font-size:17.5px;font-weight:700;line-height:1.35;color:#1d5c34}
.honest{background:var(--aml);border:1px solid var(--amb);border-radius:12px;padding:6px 14px;font-size:17.5px;color:var(--am);font-weight:700;line-height:1.35}
"""
BODY="""
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">02 어떻게 만들었나요 — 구조와 핵심 기능</div>
<h1>핵심 기능 세 가지는 <em>이 구조 위에서</em> 움직여요</h1></div>
<div class="bd" style="gap:8px;margin:8px 0 6px">
<div class="flow">
 <div class="bx hu"><h3>활동가 <span class="cn"><i>1</i></span></h3><div class="s">휴대폰으로</div><div class="sub">말하기 · 확인 · 저장</div><div><span class="tg hu">사람</span></div><div class="why">화면: Next.js — 화면과 서버를 한 프로젝트에 만들고, 5명이 폴더를 나눠 작업해요</div></div>
 <div class="ar">▶</div>
 <div class="bx pp"><h3>우리 서버</h3>
  <div class="ext"><b>Deepgram <span class="tg ai">AI</span><span class="cn"><i>1</i></span></b><span>소리 → 글 · 고른 이유: "틀니·경로당" 같은 낱말을 미리 알려 줄 수 있어요</span></div>
  <div class="ext"><b>구글 제미나이 <span class="tg ai">AI</span><span class="cn"><i>1</i><i>3</i></span></b><span>글 → 태그·초안, 도움 기관 한 줄 · 고른 이유: 무료 등급 · 한국에서 사용 · JSON 형식 답 (다른 AI와 비교는 안 했어요)</span></div>
  <div class="rule"><span class="tg ru">규칙</span> "확인 필요" 표시 · <b>긴급 가려내기</b> <span class="cn" style="vertical-align:middle"><i>2</i></span> · 먼저 볼 순서</div></div>
 <div class="ar">⇄</div>
 <div class="bx"><h3>Cloudflare D1</h3><div class="sub">가상 어르신 241명의 방문 기록</div><div class="s">저장소 (DB)</div><div class="why">고른 이유: 무료로 여러 기기가 함께 봐요 · 한국 지정은 못 해서 가상 데이터만 넣어요</div></div>
 <div class="ar">▶</div>
 <div class="bx hu"><h3>관리자 <span class="cn"><i>1</i><i>2</i><i>3</i></span></h3><div class="s">컴퓨터로</div><div class="sub">확인 · 승인</div><div><span class="tg hu">사람</span></div></div>
</div>
<div class="core">
 <div class="k"><div class="t"><i>1</i>말로 남기면 초안이 되고 전해져요</div><div class="p">활동가 말 → <b>Deepgram</b> 글 → <b>제미나이</b> 태그·초안 → 활동가가 확인하고 저장 → 관리자 화면</div></div>
 <div class="k"><div class="t"><i>2</i>긴급한 일이 맨 위에 떠요</div><div class="p"><b>규칙</b>이 저장된 기록에서 긴급을 가려, 들어오는 즉시 관리자 화면 맨 위에 올려요 (AI 없음)</div></div>
 <div class="k"><div class="t"><i>3</i>도움 기관을 제안해요</div><div class="p"><b>제미나이</b>가 같은 동·구 기관과 서식 제7호 한 줄을 채우고, 관리자가 승인해야 등록돼요</div></div>
</div>
<div class="status">
 <div class="ok">✔ 코드로 이어져요 (2026-12-15 최신 코드): 활동가가 저장한 방문 기록을 관리자 쪽 "먼저 챙길 순서"가 같은 DB 표에서 읽어요</div>
 <div class="honest">[확인 필요] 한 화면에서 끝까지 돌려 본 시험은 발표 전에 확인 · AI 둘과 DB는 해외 서버, 지금은 가상 데이터만</div>
</div>
</div>
<div class="foot"><div>출처 · 코드 음성_에이전트/lib (deepgram.ts, gemini.ts, d1.ts), 최신 test 브랜치 (2026-12-15 직접 읽음) · 기술 선택 이유: 신은혜 "기술 스택 제안" (12/9, 12/11 고침), 발표 질의대비 (12/14) · 핵심 기능: project.md 5-0절, 12/15 팀 선택 · 어르신 241명: 검사결과.md</div><div class="pg">7</div></div>
</section></div>
<script>function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}addEventListener('resize',fit);fit();</script>
"""
io.open(os.path.join(D,"아키텍처.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>구조</title><style>"+base+CSS+"</style></head><body>"+BODY+"</body></html>");print("ok")
