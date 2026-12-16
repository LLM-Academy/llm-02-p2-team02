# -*- coding: utf-8 -*-
# 경쟁사 1장: "다른 서비스는 AI가 어르신 앞에, 우리는 활동가 뒤에". 혼자 열리는 html 하나를 만든다.
import os, io
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D, "base.css"), encoding="utf-8").read()
mk = io.open(os.path.join(D, "..", "워크플로우", "워크플로우_만들기.py"), encoding="utf-8").read()
ns = {}
exec(mk[mk.index("def person"):mk.index("CSS = ")], ns)
person = ns["person"]

CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.map{flex:none;display:grid;grid-template-columns:290px 1fr 1fr 1fr 150px;column-gap:12px;row-gap:7px;align-items:stretch}
.ch{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;font-size:18px;font-weight:800;padding-bottom:4px;border-bottom:3px solid var(--line)}
.ch .pf{height:54px;width:40px}.ch .em{font-size:38px;line-height:54px;height:54px}
.ch small{font-size:13.5px;font-weight:700;color:var(--ink3)}
.ch.am{color:var(--am);border-color:var(--amb)}.ch.pu{color:var(--pd);border-color:var(--pl2)}
.ch.q{color:var(--ink3);justify-content:flex-end;text-align:center;line-height:1.25;font-size:16px}
.rl{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px 14px;border-radius:14px;background:var(--gr);border:1px solid var(--grb);min-height:62px}
.rl b{font-size:18.5px;line-height:1.25;letter-spacing:-.02em}.rl small{font-size:14.5px;font-weight:700;color:var(--ink2);line-height:1.35}
.rl.us{background:var(--pd);border-color:var(--pd);color:#fff}.rl.us small{color:#e0d6fb}
.cell{display:flex;align-items:center;justify-content:center;min-width:0;position:relative}
.pill{width:100%;border-radius:14px;padding:6px 10px;font-size:17px;font-weight:800;line-height:1.25;text-align:center;border:2px solid var(--grb);background:#fff;color:var(--grd)}
.pill small{display:block;font-size:13.5px;font-weight:700;margin-top:2px;opacity:.85}
.pill.gy{background:var(--gr)}
.pill.pp{background:var(--p);border-color:var(--p);color:#fff}
.pill.pl{background:var(--pl);border-color:var(--pl2);color:var(--pd)}
.pill.no{background:#fff;border:2px dashed var(--grb);color:var(--ink3)}
.pill.ok{background:var(--aml);border-color:var(--am);color:var(--am)}
.cell .join{position:absolute;left:-14px;width:16px;height:6px;background:var(--grb);top:50%;margin-top:-3px;z-index:2}
.us-row .join{background:var(--p)}
.ans{display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;border-radius:12px;padding:4px 8px;text-align:center;line-height:1.3}
.ans.y{background:#fdecea;color:#c4342b;border:1px solid #f1bdb7}
.ans.n{background:#e4f5ea;color:#1f7a45;border:1px solid #b7e0c6}
.ans.m{background:var(--gr);color:var(--grd);border:1px solid var(--grb)}
.us-line{grid-column:1/-1;height:0;border-top:3px solid var(--p);margin:2px 0}
"""
BODY = """
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">03 믿을 만한가요 — 기존 서비스와 무엇이 다른가</div>
<h1>다른 서비스는 AI가 <em>어르신 앞에</em> 있고,<br>저희는 AI가 <em>활동가 뒤에</em> 있어요</h1></div>
<div class="bd" style="gap:12px;margin:12px 0 10px">
<div class="map">
 <div></div>
 <div class="ch am"><div class="em">👵</div>어르신<small>돌봄을 받는 분</small></div>
 <div class="ch am"><div class="pf">__PW__</div>활동가<small>집을 찾아가는 사람</small></div>
 <div class="ch pu"><div class="pf">__PS__</div>관리자<small>계획하고 연결하는 사람</small></div>
 <div class="ch q">어르신이<br>AI를 만나나요?</div>

 <div class="rl"><b>① 집의 기기 · AI 전화</b><small>응급안전안심서비스 · 와플랫</small></div>
 <div class="cell"><div class="pill gy">🔔 감지기 · 📞 AI 전화<small>무슨 일이 생겼는지 알려요</small></div></div>
 <div class="cell"></div><div class="cell"></div>
 <div class="ans y">만나요</div>

 <div class="rl"><b>② AI 안부 통화 + 활동가 앱</b><small>안부드림 · 가장 비슷해요</small></div>
 <div class="cell"><div class="pill ok">📹 AI 영상 통화<small>어르신과 AI가 직접 통화</small></div></div>
 <div class="cell"><span class="join"></span><div class="pill ok">🎙️ 말로 기록·전달<small>활동가 앱</small></div></div>
 <div class="cell"></div>
 <div class="ans y">만나요</div>

 <div class="rl"><b>③ 돌봄 기록을 돕는 AI</b><small>안심하이·케어웍스AI·CaseNet AI</small></div>
 <div class="cell"></div><div class="cell"></div>
 <div class="cell"><div class="pill gy">📝 상담 녹음·청구·사건 기록 정리<small>상담원 · 요양기관 · 사례관리자</small></div></div>
 <div class="ans m">대상이 달라요</div>

 <div class="us-line"></div>

 <div class="rl us us-row"><b>저희 서비스</b><small>방문 뒤 메모를 항목별 기록·초안으로</small></div>
 <div class="cell"><div class="pill no">🚫 AI를 만나지 않아요<small>어르신 말을 녹음하지도 않아요</small></div></div>
 <div class="cell us-row"><span class="join"></span><div class="pill pp">🎙️ 말로 남기면 AI가 정리<small>방문 뒤 메모만 받아요</small></div></div>
 <div class="cell us-row"><span class="join"></span><div class="pill pl">🖥️ 바로 전해져요<small>사람이 확인하고 결정해요</small></div></div>
 <div class="ans n">만나지 않아요</div>
</div>
<div class="row f1" style="gap:14px;min-height:0">
 <div class="card soft" style="flex:1;flex-direction:row;align-items:center;gap:22px;padding:8px 20px">
   <div class="donut" style="width:104px;height:104px;flex:none;background:conic-gradient(var(--p) 0 56%,var(--pl2) 0)"><div style="width:72px;height:72px"><b style="font-size:24px">56%</b><span style="font-size:11px">440곳 중</span></div></div>
   <div><div class="lab">왜 어르신 앞이 아니라 활동가 뒤인가요?</div><p style="font-size:18.5px;line-height:1.4">돌봄기관의 <b>56%</b>가 <b>어르신의 거부감</b> 때문에<br>AI 돌봄을 쓰지 않았어요.</p></div></div>
 <div class="card am" style="flex:1;padding:8px 20px;gap:2px;justify-content:center"><div class="lab">안부드림과 겹치는 점 · 다른 점</div>
   <p style="font-size:17.5px;line-height:1.4"><b>겹쳐요</b> · 활동가가 말로 기록하고 전달해요<br><b>달라요</b> · 안부드림은 어르신이 AI와 통화해야 시작돼요.<br>저희는 활동가의 방문 뒤 메모만 받아요 (저희만 한다고 하지 않아요)</p></div>
</div>
</div>
<div class="foot"><div>출처 · 브라보마이라이프 (응급안전안심서비스 약 30만 가구) · 안부드림·케어웍스·CaseNet AI 홈페이지 (2026-12-11 확인) · 데일리안 2026-12-04 (서울대 건강·돌봄 AI 연구센터 등 2024년 연구, 기관 440곳 중 56%) · 안심하이·와플랫은 팀 조사 내용이라 원문 미확인</div><div class="pg">10</div></div>
</section></div>
<script>
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
</script>
"""
html = "<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>경쟁사 1장</title><style>" + base + CSS + "</style></head><body>" + BODY.replace("__PW__", person("w")).replace("__PS__", person("s")) + "</body></html>"
io.open(os.path.join(D, "경쟁사.html"), "w", encoding="utf-8").write(html)
print("ok", len(html))
