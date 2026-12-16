# -*- coding: utf-8 -*-
# 에이전트 2장: 활동가(가+라) / 관리자(바+아). 실제 데모 화면 캡처를 파일 안에 넣는다.
import os, io, base64
D = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(D,"..","화면캡처")
base = io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
mk = io.open(os.path.join(D,"..","워크플로우","워크플로우_만들기.py"),encoding="utf-8").read()
ns={}; exec(mk[mk.index("def person"):mk.index("CSS = ")], ns); person=ns["person"]; AI=ns["AI"]
from PIL import Image
import io as _io
def crop(n,box):
    im=Image.open(os.path.join(S,n)).convert("RGB").crop(box); b=_io.BytesIO(); im.save(b,"PNG"); return "data:image/png;base64,"+base64.b64encode(b.getvalue()).decode()
def img(n): return "data:image/png;base64,"+base64.b64encode(io.open(os.path.join(S,n),"rb").read()).decode()
CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.slide{display:none;position:absolute;left:0;top:0}.slide.on{display:flex}
.hd h1{font-size:40px}
.shot{border-radius:14px;border:2px solid var(--pl2);box-shadow:0 4px 14px rgba(70,40,150,.15);display:block}
.num{flex:none;width:44px;height:44px;border-radius:50%;background:var(--p);color:#fff;font-weight:800;font-size:26px;display:flex;align-items:center;justify-content:center}
.fn{border-radius:18px;border:1px solid var(--pl2);background:var(--pll);padding:12px 18px;display:flex;flex-direction:column;gap:8px}
.fn .tt{display:flex;align-items:center;gap:12px;font-size:27px;font-weight:800;letter-spacing:-.02em;line-height:1.25}
.who2{display:flex;align-items:center;gap:10px;font-size:21px;line-height:1.35;font-weight:700}
.tg{flex:none;font-size:16px;font-weight:800;border-radius:999px;padding:2px 12px;color:#fff}
.tg.ai{background:var(--p)}.tg.hu{background:var(--am)}.tg.ru{background:var(--grd)}
.fn.am2{background:var(--aml);border-color:var(--amb)}
.small{font-size:16.5px;color:var(--ink3);line-height:1.4}
.honest{background:var(--aml);border:1px solid var(--amb);border-radius:12px;padding:7px 16px;font-size:16.5px;color:var(--am);font-weight:700;line-height:1.4}
.still *{animation:none!important}
"""
P1 = """
<section class="slide on" id="p1"><div class="hd"><div class="bar"></div><div class="eb">02 무엇을 만들었나요 — 에이전트 ① 활동가 화면 (Agent 01)</div>
<h1>활동가가 <em>말로 남기면</em> 업무일지 초안이 되고,<br>특이사항은 <em>관리자에게 전해져요</em></h1></div>
<div class="bd" style="gap:10px;margin:12px 0 8px"><div class="row f1" style="gap:18px;align-items:stretch;min-height:0">
 <div style="display:flex;flex-direction:column;gap:6px;align-items:center;flex:none">
  <img class="shot" src="__A1__" style="height:556px"><div class="small" style="font-size:19px;font-weight:800;color:var(--pd)">방문 뒤 말하거나 적어요</div></div>
 <div style="display:flex;align-items:center;font-size:40px;font-weight:800;color:var(--p)">›</div>
 <div style="display:flex;flex-direction:column;gap:6px;align-items:center;flex:none">
  <img class="shot" src="__A2__" style="height:556px"><div class="small" style="font-size:19px;font-weight:800;color:var(--pd)">초안과 "관리자 보고" 표시가 나와요</div></div>
 <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;justify-content:center">
  <div class="fn"><div class="tt"><span class="num">1</span>말하면 업무일지 초안이 돼요</div>
   <div class="who2"><span class="tg ai">AI</span>소리를 글로, 글을 태그와 초안으로</div>
   <div class="who2"><span class="tg hu">사람</span>활동가가 읽고 고쳐서 저장해요</div></div>
  <div class="fn"><div class="tt"><span class="num">2</span>특이사항이 관리자에게 전해져요</div>
   <div class="who2"><span class="tg ai">AI</span>"체크해야 할 점"을 골라 "전담복지사 보고"로 표시</div>
   <div class="who2"><span class="tg hu">사람</span>긴급한 일은 지금처럼 전화로 먼저 보고해요</div></div>
  <div class="fn am2"><div class="who2" style="font-size:21px"><span class="tg ru">규칙</span>메모에 없는 내용은 "확인 필요"로 표시해요</div></div>
  <div class="fn" style="background:#fff"><div class="who2" style="font-size:21px;flex-direction:column;align-items:flex-start;gap:4px"><div><span class="tg ai">AI</span><b>어떤 AI로?</b> 소리→글 Deepgram · 글→초안 제미나이 (무료 등급)</div><div style="font-size:19px;color:var(--ink2)">가상 메모 136건 중 <b>131건(96%)</b>이 기대대로 · 현장 정확도는 아직 몰라요</div></div></div>
 </div></div>
<div class="honest">화면은 12/11 데모예요 · 가상 어르신 A · 예시 결과 · "[서비스 이름]" 자리는 아직 이름이 없어서예요 · 활동가 화면에서 저장한 메모가 관리자 화면에 이어지는 일은 아직 잇는 중이에요</div></div>
<div class="foot"><div>출처 · 혜림 브랜치 demo/1211데모.html (2026-12-11 기준, 예시 모드) · project.md 5-0절 Agent 01 · 채은 브랜치 에이전트B/UI팀_전달_화면요구사항.md A절 · 음성기록_에이전트 태그 시험 136건(2026-12-11, 직접 만든 가상 메모와 정답) · 모두 가상 데이터예요</div><div class="pg">8</div></div></section>
"""
P2 = """
<section class="slide" id="p2"><div class="hd"><div class="bar"></div><div class="eb">02 무엇을 만들었나요 — 에이전트 ② 관리자 화면 (Agent 02 · 03)</div>
<h1>관리자는 <em>긴급한 일을 맨 위에서</em> 보고,<br><em>연결할 도움</em>을 받아 보고 승인해요</h1></div>
<div class="bd" style="gap:10px;margin:12px 0 8px"><div class="row f1" style="gap:16px;align-items:stretch;min-height:0">
 <div style="flex:none;display:flex;flex-direction:column;gap:6px;align-items:center"><img class="shot" src="__B1__" style="height:452px"><div class="small" style="font-size:19px;font-weight:800;color:var(--pd)">긴급 + 오늘의 목록</div></div>
 <div style="flex:none;display:flex;flex-direction:column;gap:6px;align-items:center"><img class="shot" src="__B2__" style="height:452px"><div class="small" style="font-size:19px;font-weight:800;color:var(--pd)">연계 추천 (제7호 서식 한 줄)</div></div>
 <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;justify-content:center">
  <div class="fn"><div class="tt"><span class="num">3</span>긴급한 일이 맨 위에 떠요</div>
   <div class="who2"><span class="tg ru">규칙</span>들어오는 즉시 맨 위에 올려요</div>
   <div class="who2"><span class="tg hu">사람</span>결과를 누르고 신고·보고는 직접 해요</div></div>
  <div class="fn"><div class="tt"><span class="num">4</span>도움 기관을 제안해요</div>
   <div class="who2"><span class="tg ai">AI</span>같은 동·구 기관과 제7호 한 줄</div>
   <div class="who2"><span class="tg hu">사람</span>주기·빈도·시간을 채우고 승인</div></div>
 </div></div>
<div class="honest">화면은 12/11 데모예요 · 가상 어르신 · "AI 예시" 표시 · 연계 추천은 7가지 중 사회참여만 화면에 있고 프로그램 내용은 더미 · 지도와 나머지 6가지는 아직 미정이에요</div></div>
<div class="foot"><div>출처 · 혜림 브랜치 demo/1211데모.html (2026-12-11 기준, 예시 모드) · project.md 5-0절 Agent 02·03 · 채은 에이전트경계 6번 · 서식 제7호(사업안내 166쪽) · 기관 이름·주소는 대구시 공개 데이터 · 모두 가상 데이터예요</div><div class="pg">9</div></div></section>
"""
SCRIPT = """
<script>
var n=1,P=[document.getElementById('p1'),document.getElementById('p2')];
function show(i){n=i;P.forEach(function(p,k){p.classList.toggle('on',k==i-1)})}
document.addEventListener('keydown',function(e){if(e.key=='ArrowRight'||e.key==' ')show(n==1?2:1);if(e.key=='ArrowLeft')show(n==2?1:2)});
document.getElementById('wrap').onclick=function(){show(n==1?2:1)};
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
var m=location.hash.match(/^#(\\d)$/);if(m){document.body.className='still';show(+m[1])}
</script>
"""
body='<div class="wrap" id="wrap">'+(P1+P2).replace("__A1__",img("7-1_3.png")).replace("__A2__",img("7-1_6.png")).replace("__B1__",crop("7-2_1_오늘.png",(195,85,695,690))).replace("__B2__",crop("7-2_3_연계추천.png",(527,85,1349,650)))+'</div>'+SCRIPT
io.open(os.path.join(D,"에이전트.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>에이전트 2장</title><style>"+base+CSS+"</style></head><body>"+body+"</body></html>")
print("ok")
