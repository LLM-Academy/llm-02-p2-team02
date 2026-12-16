# -*- coding: utf-8 -*-
# "왜 AI로 풀었나" 1장. 혼자 열리는 html 하나를 만든다.
import os, io
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D, "base.css"), encoding="utf-8").read()
mk = io.open(os.path.join(D, "..", "워크플로우", "워크플로우_만들기.py"), encoding="utf-8").read()
ns = {}
exec(mk[mk.index("def person"):mk.index("CSS = ")], ns)
person, AI = ns["person"], ns["AI"]

CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.why{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
.why .card{flex:1;gap:8px;padding:14px 22px;justify-content:center}
.why .lab{font-size:17px}
.why p{font-size:19px;line-height:1.4}
.vs{display:flex;align-items:center;gap:14px}
.vs .pf{flex:none;width:50px;height:78px}
.bub{background:#fff;border:2.5px solid var(--am);border-radius:18px;padding:8px 14px;font-size:19px;font-weight:800;line-height:1.35}
.arr{flex:none;font-size:30px;font-weight:800;color:var(--p)}
.doc{flex:1;border-radius:12px;background:#fff;border:2px solid var(--pl2);padding:9px 12px;font-size:18px;font-weight:800;line-height:1.3;text-align:center}
.doc small{display:block;font-size:14px;color:var(--ink3);font-weight:700}
.lanes{flex:1.15;min-width:0;display:flex;flex-direction:column;gap:12px}
.lane3{flex:1;display:flex;align-items:center;gap:18px;border-radius:18px;padding:12px 22px;border:1px solid var(--line)}
.lane3 .ic{flex:none;width:96px;height:100px;display:flex;align-items:center;justify-content:center;gap:2px;font-size:60px}
.lane3 .ic svg{width:92px;height:100px}
.lane3 h3{font-size:25px;font-weight:800;letter-spacing:-.02em;margin-bottom:4px}
.lane3 ul{list-style:none;display:flex;flex-direction:column;gap:3px}
.lane3 li{font-size:18.5px;line-height:1.35;color:var(--ink2);padding-left:16px;position:relative}
.lane3 li::before{content:"";position:absolute;left:1px;top:.6em;width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.5}
.lane3.hu .ic{width:108px;gap:6px}.lane3.hu .ic span{width:48px!important;height:96px!important}.lane3.hu .ic svg{width:100%;height:100%}
.lane3.ai{background:var(--pll);border-color:var(--pl2)}.lane3.ai h3{color:var(--pd)}
.lane3.ru{background:var(--gr);border-color:var(--grb)}.lane3.ru h3{color:var(--grd)}
.lane3.hu{background:var(--aml);border-color:var(--amb)}.lane3.hu h3{color:var(--am)}
.ttl{font-size:19px;font-weight:800;color:var(--ink2);margin-bottom:-2px}
.ttl em{font-style:normal;color:var(--p)}
"""
BODY = """
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">02 무엇을 만들었나요 — 왜 AI로 풀었나요</div>
<h1>AI는 <em>말을 항목과 서식으로 바꾸는 일</em>에만 썼어요</h1></div>
<div class="bd" style="gap:10px;margin:14px 0 10px">
<div class="row f1" style="gap:16px">
 <div class="why"><div class="ttl"><em>AI가 필요한 이유</em> 세 가지</div>
  <div class="card soft"><div class="lab">① 기록의 재료가 '말'이에요</div>
   <div class="vs"><div class="pf">__PW__</div><div class="bub">"죽이 반 넘게 남아 있었고요…"</div><div class="arr">›</div><div><span class="chip dk">식사량 소량</span></div></div>
   <p>사람마다 말이 달라서, 정해 둔 규칙만으로는 항목에 옮기기 어려워요.</p></div>
  <div class="card soft"><div class="lab">② 같은 내용을 서식마다 다시 적어요</div>
   <div class="vs"><div class="doc">업무일지<small>서식 제10호</small></div><div class="doc">특이사항 보고<small>서식 제13호</small></div></div>
   <p>한 번 말한 내용에서 서식별 초안을 AI가 만들어 줘요.</p></div>
  <div class="card soft"><div class="lab">③ 비슷한 쓰임이 이미 있어요</div>
   <div class="vs" style="flex-wrap:wrap;gap:8px"><span class="chip">경기도 5개 시 · 방문 상담 음성을 글로 기록</span><span class="chip">안부드림 · 활동가 앱에서 말로 기록</span></div>
   <p style="font-size:16px;color:var(--ink3)">세계일보 2026-07-29 · 안부드림 홈페이지 (2026-12-11 확인)</p></div>
 </div>
 <div class="arr" style="align-self:center">›</div>
 <div class="lanes"><div class="ttl">그래도 <em>AI에게 다 맡기지 않았어요</em> · AI가 틀릴 수 있어서예요</div>
  <div class="lane3 ai"><div class="ic">__AI__</div><div><h3>AI가 하는 일</h3><ul><li>소리를 글로, 글을 항목과 초안으로</li><li>한 줄 요약과 상담 질문</li></ul></div></div>
  <div class="lane3 ru"><div class="ic">⚙️</div><div><h3>규칙(코드)이 하는 일</h3><ul><li>먼저 챙길 순서 계산 · 긴급 11가지 가려내기</li><li>메모에 근거가 없으면 "확인 필요"로 표시</li></ul></div></div>
  <div class="lane3 hu"><div class="ic"><span style="width:44px;height:88px;display:inline-block">__PW__</span><span style="width:44px;height:88px;display:inline-block">__PS__</span></div><div><h3>사람이 하는 일</h3><ul><li>읽고 고쳐서 저장 · 순서 바꿈·제외</li><li>도움 연결 승인 · 긴급은 전화로 먼저 보고</li></ul></div></div>
 </div>
</div>
<div class="note">[확인 필요] AI 없이 입력 양식만 바꾸는 방법과 비교한 결과는 아직 없어요 · AI가 말하지 않은 시각을 채운 적이 있어서 근거 없는 값은 사람이 확인하게 만들었어요</div>
</div>
<div class="foot"><div>출처 · 세계일보 2026-07-29 (경기도 복지행정 AI 정책실험실 실증) · 안부드림 홈페이지 · 정채은 에이전트B 문서 · 재훈 음성_에이전트 README · 서식 제10·13호 · 긴급 11가지: 업무매뉴얼 128~130쪽</div><div class="pg">7</div></div>
</section></div>
<script>
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
</script>
"""
html = "<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>왜 AI인가</title><style>" + base + CSS + "</style></head><body>" + BODY.replace("__PW__", person("w")).replace("__PS__", person("s")).replace("__AI__", AI) + "</body></html>"
io.open(os.path.join(D, "왜AI.html"), "w", encoding="utf-8").write(html)
print("ok", len(html))
