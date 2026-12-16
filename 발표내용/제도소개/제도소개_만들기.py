# -*- coding: utf-8 -*-
# 문제정의 앞 장: 노인맞춤돌봄서비스가 뭔지, 두 사람이 누구인지 (맥락 없는 청중용)
import os, io
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
mk = io.open(os.path.join(D,"..","워크플로우","워크플로우_만들기.py"),encoding="utf-8").read()
ns = {}; exec(mk[mk.index("def person"):mk.index("CSS = ")], ns); person = ns["person"]
CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.scene{display:grid;grid-template-columns:1fr 92px 1fr 92px 1fr 92px 1fr;align-items:end;row-gap:14px}
.who{display:flex;flex-direction:column;align-items:center;gap:2px}
.who .pic{height:118px;display:flex;align-items:flex-end;justify-content:center}
.who .pic svg{height:118px;width:auto}
.who .em{font-size:84px;line-height:118px}
.who .nm{font-size:27px;font-weight:800;letter-spacing:-.02em;text-align:center;line-height:1.2}
.who .nm small{display:block;font-size:19px;font-weight:700;color:var(--ink3)}
.who.am .nm{color:var(--am)}.who.pu .nm{color:var(--pd)}.who.gy .nm{color:var(--grd)}
.ar{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:42px;font-size:21px;font-weight:800;color:var(--p);line-height:1.2;text-align:center}
.ar b{font-size:34px;line-height:1}
.info{border-radius:18px;padding:14px 18px;border:1px solid var(--line);display:flex;flex-direction:column;gap:12px;height:100%;min-height:0;justify-content:center}
.info .what{font-size:27px;font-weight:800;line-height:1.35}
.info .num{font-size:23px;color:var(--ink2);line-height:1.4}
.info .num b{font-size:38px;letter-spacing:-.03em}
.info.am{background:var(--aml);border-color:var(--amb)}.info.am .what,.info.am .num b{color:var(--am)}
.info.pu{background:var(--pll);border-color:var(--pl2)}.info.pu .what,.info.pu .num b{color:var(--pd)}
.info.gy{background:var(--gr);border-color:var(--grb)}.info.gy .what{color:var(--grd)}
.nick{display:inline-block;align-self:flex-start;font-size:21px;font-weight:800;color:#fff;background:var(--am);border-radius:999px;padding:3px 14px}
.info.pu .nick{background:var(--p)}
.cols4{display:grid;grid-template-columns:1fr 92px 1fr 92px 1fr 92px 1fr;flex:1;min-height:0}
"""
cell = lambda c: c
BODY = """
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">00 먼저 알아 둘 것 — 노인맞춤돌봄서비스</div>
<h1>노인맞춤돌봄서비스는 <em>사람이 어르신 집을 찾아가</em><br>안부와 생활을 살피는 정부 서비스예요</h1></div>
<div class="bd" style="gap:6px;margin:12px 0 8px">
 <div class="scene">
  <div class="who am"><div class="pic"><span class="em">👵</span></div><div class="nm">어르신<small>서비스를 받는 분</small></div></div>
  <div class="ar"><span>찾아가요</span><b>◀</b></div>
  <div class="who am"><div class="pic">__PW__</div><div class="nm">생활지원사<small>집을 찾아가는 사람</small></div></div>
  <div class="ar"><span>기록을 보고해요</span><b>▶</b></div>
  <div class="who pu"><div class="pic">__PS__</div><div class="nm">전담사회복지사<small>계획하고 연결하는 사람</small></div></div>
  <div class="ar"><span>도움을 연결해요</span><b>▶</b></div>
  <div class="who gy"><div class="pic"><span class="em">🏢</span></div><div class="nm">다른 기관<small>복지 서비스를 하는 곳</small></div></div>
 </div>
 <div class="cols4">
  <div class="info am"><div class="what">65세 이상 중<br>돌봄이 필요한 분<br><span style="font-size:23px;color:var(--ink2);font-weight:700">(혼자 사는 분 등)</span></div><div class="num">대구 <b>3.1만 명</b> 이용</div></div>
  <div></div>
  <div class="info am"><span class="nick">발표에서는 "활동가"</span><div class="what">안부 확인<br>말벗 · 집안일 돕기</div><div class="num">1명이 어르신 평균 <b>15명</b><br>대구 <b>2,114명</b></div></div>
  <div></div>
  <div class="info pu"><span class="nick">발표에서는 "관리자"</span><div class="what">계획 세우기<br>활동가 관리<br>다른 기관과 연결</div><div class="num">1명이 활동가 평균 <b>16명</b><br>대구 <b>178명</b></div></div>
  <div></div>
  <div class="info gy"><div class="what">필요하다고 판단하면<br>어르신에게 이어 줘요</div></div>
 </div>
 <div class="hero" style="flex-direction:row;align-items:center;gap:24px;padding:14px 30px;margin-top:6px">
  <h3 style="font-size:30px">두 사람 사이를 오가는 것이 <em>기록</em>이에요</h3>
  <div style="flex:none;font-size:22px;font-weight:800;color:#d9cdfa;text-align:right;line-height:1.35">그 기록에 어떤 일이<br>생길까요 ▶</div></div>
</div>
<div class="foot"><div>출처 · 2026 노인맞춤돌봄서비스 사업안내 4·5·9·52·76·78·79·87·99쪽 · 이용·인력 숫자: 독거노인종합지원센터 통계 2026 (인력은 누적 인원) · 15명·16명은 사업안내 평균 · 활동가·관리자는 발표용 호칭이에요</div><div class="pg">2</div></div>
</section></div>
<script>
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
</script>
"""
html="<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>제도 소개</title><style>"+base+CSS+"</style></head><body>"+BODY.replace("__PW__",person("w")).replace("__PS__",person("s"))+"</body></html>"
io.open(os.path.join(D,"제도소개.html"),"w",encoding="utf-8").write(html); print("ok")
