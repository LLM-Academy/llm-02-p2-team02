# -*- coding: utf-8 -*-
# 5장: 서비스 소개 + 왜 AI (해결책 문장은 여기서 한 번만)
import os, io
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
mk = io.open(os.path.join(D,"..","워크플로우","워크플로우_만들기.py"),encoding="utf-8").read()
ns={}; exec(mk[mk.index("def person"):mk.index("CSS = ")], ns); person=ns["person"]
CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.fns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;flex:none}
.fn3{border-radius:18px;border:1px solid var(--pl2);background:var(--pll);padding:12px 18px;display:flex;flex-direction:column;gap:8px}
.fn3 .tt{display:flex;align-items:center;gap:10px;font-size:25px;font-weight:800;letter-spacing:-.02em;line-height:1.25}
.num{flex:none;width:40px;height:40px;border-radius:50%;background:var(--p);color:#fff;font-weight:800;font-size:23px;display:flex;align-items:center;justify-content:center}
.fn3 .ac{font-size:20px;line-height:1.35;color:var(--ink2);font-weight:700}
.who2{display:flex;align-items:flex-start;gap:8px;font-size:20.5px;line-height:1.35;font-weight:700}
.tg{flex:none;font-size:15.5px;font-weight:800;border-radius:999px;padding:2px 11px;color:#fff;margin-top:2px}
.tg.ai{background:var(--p)}.tg.hu{background:var(--am)}.tg.ru{background:var(--grd)}
.low{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;flex:1;min-height:0}
.box{border-radius:18px;border:1px solid var(--line);padding:16px 26px;display:flex;flex-direction:column;gap:16px;justify-content:center}
.box.w{background:#fff;border-color:var(--pl2)}
.box.g{background:var(--gr);border-color:var(--grb)}
.bt{font-size:32px;font-weight:800;letter-spacing:-.02em}
.bt em{font-style:normal;color:var(--p)}
.why2{display:flex;flex-direction:column;gap:22px}
.why2 .it{display:flex;flex-direction:column;gap:6px}
.why2 .h{font-size:27px;font-weight:800;line-height:1.3}
.vs{display:flex;align-items:center;gap:14px}
.vs .pf{flex:none;width:60px;height:92px}
.bub{background:#fff;border:2px solid var(--am);border-radius:14px;padding:10px 16px;font-size:25px;font-weight:800;line-height:1.3}
.doc{flex:1;border-radius:14px;background:#fff;border:2px solid var(--pl2);padding:14px 10px;font-size:25px;font-weight:800;line-height:1.25;text-align:center}
.doc small{display:block;font-size:19px;color:var(--ink3);font-weight:700}
.arr{flex:none;font-size:36px;font-weight:800;color:var(--p)}
.rules{list-style:none;display:flex;flex-direction:column;gap:16px}
.rules li{font-size:26px;line-height:1.35;font-weight:700;padding-left:34px;position:relative}
.rules li::before{content:"✓";position:absolute;left:0;color:var(--grd);font-weight:800}
.honest{background:var(--aml);border:1px solid var(--amb);border-radius:12px;padding:7px 16px;font-size:16.5px;color:var(--am);font-weight:700;line-height:1.4}
"""
BODY = """
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">02 무엇을 만들었나요 — 서비스 소개와 AI를 쓴 이유</div>
<h1><em>말로 남기면</em> 업무일지 초안이 되고,<br>관리자에게 <em>전해져요</em></h1></div>
<div class="bd" style="gap:10px;margin:12px 0 8px">
<div class="fns">
 <div class="fn3"><div class="tt"><span class="num">1</span>말로 남기면 초안이 되고 전해져요</div>
  <div class="who2"><span class="tg ai">AI</span>소리를 글로, 글을 태그와 초안으로</div>
  <div class="who2"><span class="tg hu">사람</span>읽고 고쳐서 저장해요</div></div>
 <div class="fn3"><div class="tt"><span class="num">2</span>긴급한 일이 맨 위에 떠요</div>
  <div class="who2"><span class="tg ru">규칙</span>들어오는 즉시 맨 위에 올려요</div>
  <div class="who2"><span class="tg hu">사람</span>결과를 누르고 직접 보고해요</div></div>
 <div class="fn3"><div class="tt"><span class="num">3</span>도움 기관을 제안해요</div>
  <div class="who2"><span class="tg ai">AI</span>같은 동·구 기관과 서식 한 줄</div>
  <div class="who2"><span class="tg hu">사람</span>직접 채우고 승인해요</div></div>
</div>
<div class="low">
 <div class="box w"><div class="bt">왜 <em>AI</em>를 썼나요?</div>
  <div class="why2">
   <div class="it"><div class="h">① 기록의 재료가 <em style="font-style:normal;color:var(--p)">말</em>이에요</div>
    <div class="vs"><div class="pf">__PW__</div><div class="bub">"죽이 반 넘게 남았고요…"</div><div class="arr">›</div><span class="chip dk" style="font-size:24px;padding:10px 18px">식사량 소량</span></div></div>
   <div class="it"><div class="h">② 같은 내용을 서식마다 다시 적어요</div>
    <div class="vs"><div class="doc">업무일지<small>제10호</small></div><div class="doc">특이사항 보고<small>제13호</small></div></div></div>
  </div></div>
 <div class="box g"><div class="bt" style="color:var(--grd)">지키는 선</div>
  <ul class="rules"><li>어르신 대화는 <b>녹음하지 않아요</b></li><li>AI는 제안까지, <b>저장·승인은 사람</b>이 해요</li><li>근거 없는 말은 <b>"확인 필요"</b>로 표시해요</li><li>정부 시스템을 대체하지 않아요</li></ul></div>
</div>
<div class="honest">[확인 필요] AI 없이 입력 양식만 바꾼 방법과 비교한 결과는 아직 없어요 · AI가 말하지 않은 시각을 채운 적이 있어서 근거 없는 값은 사람이 확인하게 했어요</div>
</div>
<div class="foot"><div>출처 · project.md 3·5-0절 (핵심 기능, 팀 결정) · 서식 제10·13호(사업안내 붙임) · 재훈 음성_에이전트 시험 기록 · 코리아중앙데일리 2026-12-04 (AI 책임 논의) · 전담복지사 업무매뉴얼 110쪽</div><div class="pg">5</div></div>
</section></div>
<script>
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
</script>
"""
html="<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>서비스 소개 + 왜 AI</title><style>"+base+CSS+"</style></head><body>"+BODY.replace("__PW__",person("w"))+"</body></html>"
io.open(os.path.join(D,"서비스소개.html"),"w",encoding="utf-8").write(html); print("ok")
