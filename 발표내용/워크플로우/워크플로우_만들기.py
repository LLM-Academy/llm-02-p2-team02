# -*- coding: utf-8 -*-
# 워크플로우 후보 "라": 사람 캐릭터와 메모가 움직이는 한 장. 혼자 열리는 html 하나로 만든다.
import os, io, sys
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D, "base.css"), encoding="utf-8").read()

def person(kind):
    if kind == "w":   # 활동가
        body, hair = "#e08a1e", '<path d="M34 70 Q30 20 70 20 Q110 20 106 70 L106 84 Q100 60 96 50 Q70 38 44 50 Q40 60 34 84Z" fill="#3a2a22"/>'
        extra = '<rect x="50" y="128" width="40" height="26" rx="5" fill="#fff" opacity=".85"/><rect x="56" y="135" width="28" height="4" rx="2" fill="#e08a1e"/><rect x="56" y="143" width="18" height="4" rx="2" fill="#e08a1e"/>'
    else:             # 관리자
        body, hair = "#6d4fc4", '<path d="M36 66 Q34 22 70 22 Q106 22 104 66 Q98 46 70 44 Q42 46 36 66Z" fill="#2b2233"/><circle cx="70" cy="20" r="11" fill="#2b2233"/>'
        extra = '<circle cx="57" cy="66" r="9" fill="none" stroke="#2b2233" stroke-width="2.5"/><circle cx="83" cy="66" r="9" fill="none" stroke="#2b2233" stroke-width="2.5"/><path d="M66 66h8" stroke="#2b2233" stroke-width="2.5"/>'
    return ('<svg viewBox="0 0 140 220" width="100%%" height="100%%">'
            '<rect x="50" y="176" width="16" height="40" rx="7" fill="#3b3550"/><rect x="74" y="176" width="16" height="40" rx="7" fill="#3b3550"/>'
            '<path d="M28 186 Q28 104 70 104 Q112 104 112 186 Z" fill="%s"/>'
            '<g class="arm"><rect x="100" y="118" width="16" height="56" rx="8" fill="%s"/><circle cx="108" cy="176" r="9" fill="#f7d9bd"/></g>'
            '<circle cx="70" cy="64" r="34" fill="#f7d9bd"/>%s'
            '<circle cx="57" cy="66" r="3.6" fill="#2b2233"/><circle cx="83" cy="66" r="3.6" fill="#2b2233"/>'
            '<circle cx="48" cy="76" r="5" fill="#f3a9a0" opacity=".6"/><circle cx="92" cy="76" r="5" fill="#f3a9a0" opacity=".6"/>'
            '<ellipse class="mouth" cx="70" cy="81" rx="7" ry="3" fill="#b4483f"/>%s</svg>') % (body, body, hair, extra)

AI = ('<svg viewBox="0 0 150 170" width="100%" height="100%">'
      '<path d="M75 26V10" stroke="#4a2e97" stroke-width="5" stroke-linecap="round"/><circle class="ant" cx="75" cy="9" r="8" fill="#ffc94d"/>'
      '<rect x="6" y="86" width="20" height="40" rx="10" fill="#8a6ee0"/><rect x="124" y="86" width="20" height="40" rx="10" fill="#8a6ee0"/>'
      '<rect x="20" y="26" width="110" height="120" rx="34" fill="#6d4fc4"/>'
      '<rect x="34" y="46" width="82" height="58" rx="22" fill="#fff"/>'
      '<g class="eyes"><circle cx="58" cy="74" r="8" fill="#2b2233"/><circle cx="92" cy="74" r="8" fill="#2b2233"/><circle cx="61" cy="71" r="2.6" fill="#fff"/><circle cx="95" cy="71" r="2.6" fill="#fff"/></g>'
      '<path d="M62 120 Q75 132 88 120" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'
      '<rect x="44" y="146" width="18" height="18" rx="8" fill="#4a2e97"/><rect x="88" y="146" width="18" height="18" rx="8" fill="#4a2e97"/></svg>')

CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.slide{cursor:pointer}
.badge{position:absolute;right:72px;top:46px;font-size:18px;font-weight:800;color:#fff;background:var(--am);border-radius:999px;padding:8px 20px}
.scene{position:relative;flex:none;height:400px;border-radius:24px;background:linear-gradient(180deg,#faf8ff 0%,#f3eefc 100%);border:1px solid var(--pl2);overflow:hidden}
.scene *{transition:all .8s cubic-bezier(.3,.9,.3,1)}
.still *{transition:none!important;animation:none!important}
.ground{position:absolute;left:0;right:0;bottom:0;height:63px;background:#e9e1fa}
.inner{position:absolute;left:50%;top:0;width:1456px;height:470px;margin-left:-728px;transform:scale(.85);transform-origin:50% 0}
.tag{position:absolute;left:16px;top:14px;font-size:18px;font-weight:800;color:#fff;background:var(--pd);border-radius:999px;padding:7px 18px;z-index:3}
.asis{flex:none;height:112px;border-radius:20px;background:var(--gr);border:1px solid var(--grb);display:flex;align-items:center;gap:14px;padding:0 20px}
.asis .tg{flex:none;font-size:18px;font-weight:800;color:#fff;background:var(--grd);border-radius:999px;padding:7px 18px}
.asis .c{flex:1;display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--grb);border-radius:14px;padding:8px 14px;height:88px;min-width:0}
.asis .c .p{flex:none;width:44px;height:69px}.asis .c .e{flex:none;font-size:40px}
.asis .c h4{font-size:20px;font-weight:800;line-height:1.25;letter-spacing:-.02em}
.asis .c small{display:block;font-size:15.5px;font-weight:700;color:var(--ink2);margin-top:3px}
.asis .c small b{color:#c4342b;font-size:18px}
.asis .ar{flex:none;color:var(--grd);font-size:28px;font-weight:800}
.asis .x{flex:none;font-size:17px;font-weight:800;color:#c4342b;background:#fdecea;border:1px solid #f1bdb7;border-radius:12px;padding:8px 14px;line-height:1.3;text-align:center}
.cap .tm{margin-left:auto;flex:none;font-size:16px;font-weight:800;letter-spacing:0;color:var(--am);background:var(--aml);border:2px dashed var(--amb);border-radius:12px;padding:7px 14px}

.zone{position:absolute;bottom:14px;font-size:19px;font-weight:800;text-align:center;line-height:1.25}
.zone small{display:block;font-size:14.5px;font-weight:700;opacity:.75}
.track{position:absolute;top:262px;height:0;border-top:5px dotted var(--pl2)}
.actor{position:absolute;opacity:.42;filter:saturate(.6)}
.actor.w{left:70px;top:150px;width:170px;height:266px}
.actor.ai{left:652px;top:214px;width:150px;height:170px}
.actor.sw{left:1262px;top:150px;width:170px;height:266px}
.s1 .w,.s3 .w,.s2 .ai,.s4 .ai,.s5 .ai,.s6 .sw{opacity:1;filter:none;animation:bob 1.1s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-9px)}}
.s1 .w .mouth{animation:talk .32s ease-in-out infinite;transform-origin:70px 81px;transform-box:view-box}
@keyframes talk{50%{transform:scaleY(2.6)}}
.arm{transform-origin:108px 122px;transform-box:view-box}
.s1 .w .arm,.s3 .w .arm,.s6 .sw .arm{animation:wave .7s ease-in-out infinite}
@keyframes wave{50%{transform:rotate(-38deg)}}
.sw svg{transform:scaleX(-1)}
.ai .eyes{animation:blink 2.4s infinite;transform-origin:75px 74px;transform-box:view-box}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.s2 .ai .ant,.s4 .ai .ant,.s5 .ai .ant{animation:glow .5s ease-in-out infinite}
@keyframes glow{50%{fill:#fff;r:11}}
/* 말풍선 */
.bubble{position:absolute;left:236px;top:58px;width:330px;background:#fff;border:3px solid var(--am);border-radius:26px;padding:18px 22px;font-size:23px;font-weight:800;line-height:1.4;opacity:0;transform:scale(.3);transform-origin:0 100%}
.bubble::after{content:"";position:absolute;left:14px;bottom:-22px;border:11px solid transparent;border-top-color:var(--am)}
.bubble b{display:block;font-size:15px;color:var(--am);margin-bottom:4px}
.s1 .bubble{opacity:1;transform:scale(1)}
/* 건너가는 종이 */
.paper{position:absolute;left:250px;top:120px;width:230px;background:#fff;border:3px solid var(--p);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:7px;box-shadow:0 12px 26px rgba(74,46,151,.22);opacity:0;transform:scale(.4)}
.paper .k{font-size:16px;font-weight:800;color:var(--pd)}
.paper .chip{margin:0;align-self:flex-start;font-size:16px;padding:4px 12px}
.paper .ok{position:absolute;right:-18px;top:-18px;width:54px;height:54px;border-radius:50%;background:#2e9e5b;color:#fff;font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center;transform:scale(0);border:4px solid #fff}
.s2 .paper{left:612px;top:18px;opacity:1;transform:scale(1)}
.s3 .paper{left:250px;top:92px;opacity:1;transform:scale(1);border-color:var(--am)}
.ge3 .paper .ok{transform:scale(1)}
.ge4 .paper{left:1010px;top:96px;opacity:0;transform:scale(.35)}
/* 휴대폰 */
.phone{position:absolute;left:226px;top:300px;width:54px;height:92px;border-radius:12px;background:#1d1a26;border:3px solid #1d1a26}
.phone i{position:absolute;inset:5px;border-radius:7px;background:#fff}
.s1 .phone i{background:#ffe1a8}.s3 .phone i{background:#c9f0d8}
/* 모니터 */
.mon{position:absolute;left:880px;top:54px;width:360px;height:292px;border:10px solid #1d1a26;border-radius:18px;background:#fff;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.mon::after{content:"";position:absolute;left:50%;bottom:-36px;width:120px;height:26px;margin-left:-60px;background:#1d1a26;clip-path:polygon(24% 0,76% 0,100% 100%,0 100%)}
.mon .tt{font-size:16px;font-weight:800;color:var(--ink3)}
.rows{position:relative;height:126px}
.rw{position:absolute;left:0;right:0;height:36px;border-radius:9px;background:var(--gr);border:1px solid var(--grb);display:flex;align-items:center;padding:0 12px;font-size:16px;font-weight:800;color:transparent}
.rw.r1{top:0}.rw.r2{top:44px}.rw.r3{top:88px;opacity:0}
.ge4 .rw.r1{top:44px}.ge4 .rw.r2{top:88px}
.ge4 .rw.r3{top:0;opacity:1;background:var(--pd);border-color:var(--pd);color:#fff}
.sug{position:relative;border-radius:12px;border:2px dashed var(--p);background:var(--pll);padding:9px 96px 9px 12px;font-size:16.5px;font-weight:800;color:var(--pd);line-height:1.35;opacity:0;transform:translateX(-260px) scale(.5)}
.sug small{display:block;font-size:13.5px;color:var(--ink3)}
.ge5 .sug{opacity:1;transform:none}
.ge6 .sug{border-style:solid;border-color:var(--am);background:var(--aml)}
.stamp{position:absolute;right:2px;top:-12px;width:86px;height:86px;border-radius:50%;border:5px solid #c4342b;color:#c4342b;background:rgba(255,255,255,.9);font-size:25px;font-weight:800;display:flex;align-items:center;justify-content:center;transform:rotate(-12deg) scale(3);opacity:0}
.ge6 .stamp{transform:rotate(-12deg) scale(1);opacity:1;transition:all .45s cubic-bezier(.5,1.8,.5,1) .3s}
/* 저장 표시 */
.send{position:absolute;left:520px;top:300px;font-size:19px;font-weight:800;color:#fff;background:var(--p);border-radius:999px;padding:8px 20px;opacity:0;transform:translateX(-120px)}
.s4 .send{opacity:1;transform:translateX(330px)}
/* 아래 한 줄과 단계 띠 */
.cap{flex:none;height:58px;display:flex;align-items:center;gap:14px;font-size:28px;font-weight:800;letter-spacing:-.02em}
.cap .n{flex:none;width:52px;height:52px;border-radius:50%;background:var(--pd);color:#fff;display:flex;align-items:center;justify-content:center;font-size:25px}
.cap .wh{flex:none;font-size:18px;border-radius:999px;padding:6px 16px;background:var(--pl);color:var(--pd)}
.cap.hu .n{background:var(--am)}.cap.hu .wh{background:var(--aml);color:var(--am)}
.cap.ru .n{background:var(--grd)}.cap.ru .wh{background:var(--gr);color:var(--grd)}
.cap span.sub{font-size:21px;font-weight:700;color:var(--ink3)}
.strip{flex:none;display:flex;gap:8px}
.strip div{flex:1;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;border:1px solid var(--line);color:var(--ink3);background:#fff;transition:all .4s}
.strip div.on{color:#fff;background:var(--pd);border-color:var(--pd);transform:translateY(-3px)}
.strip div.hu.on{background:var(--am);border-color:var(--am)}
.strip div.ru.on{background:var(--grd);border-color:var(--grd)}
.strip div.done{background:var(--pll);color:var(--pd);border-color:var(--pl2)}
.hint{position:absolute;right:16px;top:12px;font-size:14px;font-weight:700;color:var(--ink3)}
"""

HTML = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>워크플로우 후보 라 · 움직이는 그림</title>
<style>%s%s</style></head><body><div class="wrap" id="wrap"><section class="slide" id="slide" style="position:relative">
<div class="badge">As-is → To-be</div>
<div class="hd"><div class="bar"></div><div class="eb">02 무엇을 만들었나요 — 사용자 워크플로우</div><h1>방문 뒤 남긴 <em>메모 한 건</em>이 <em>승인까지</em> 이어져요</h1></div>
<div class="bd" style="gap:10px;margin:14px 0 10px">
 <div class="asis"><div class="tg" style="border-radius:16px;text-align:center;line-height:1.25">As-is<br>지금</div>
  <div class="c"><div class="p">__PW__</div><div><h4>방문 뒤 차 안과 집에서 적어요</h4><small>3~5명 기록에 <b>20~30분</b> · 기관 A</small></div></div><div class="ar">›</div>
  <div class="c" style="flex:.7"><div class="e">📞</div><div><h4>전화로 전해요</h4></div></div><div class="ar">›</div>
  <div class="c"><div class="p">__PS__</div><div><h4>들은 내용을 다시 적어요</h4><small>기록·보고에 <b>10~30분</b>(기관 A) ~ <b>평균 2시간</b>(기관 C)</small></div></div>
  <div class="x">같은 내용을<br>두 번 적어요</div></div>
 <div class="scene s1 ge1" id="scene">
  <div class="ground"></div><div class="tag">To-be · 바뀐 뒤</div><div class="inner">
  <div class="track" style="left:250px;width:400px"></div><div class="track" style="left:806px;width:70px"></div>
  <div class="zone" style="left:40px;width:230px;color:var(--am)">활동가<small>사람 · 휴대폰</small></div>
  <div class="zone" style="left:612px;width:230px;color:var(--pd)">AI · 규칙<small>우리 서비스</small></div>
  <div class="zone" style="left:960px;width:440px;color:var(--am)">관리자<small>사람 · 컴퓨터 화면</small></div>
  <div class="actor w">%s</div><div class="phone"><i></i></div>
  <div class="actor ai">%s</div>
  <div class="mon"><div class="tt">먼저 챙길 목록</div>
   <div class="rows"><div class="rw r1"></div><div class="rw r2"></div><div class="rw r3">▲ 최근 4주 중 2주 나빠짐</div></div>
   <div class="sug"><small>연결할 도움 · 제안</small>📍 같은 동 경로당<br>📍 같은 구 복지관<div class="stamp">승인</div></div>
  </div>
  <div class="actor sw">%s</div>
  <div class="bubble"><b>🎙️ 방문 뒤 30초 메모</b>"죽이 반 넘게 남아 있었고요… 말씀이 적으셨어요."</div>
  <div class="paper"><div class="k">업무일지 초안</div><span class="chip">식사량 소량</span><span class="chip">틀니 통증</span><span class="chip">경로당 미이용</span><div class="ok">✓</div></div>
  <div class="send">저장 ▶ 기록이 넘어가요</div>
  <div class="hint">화면을 누르거나 → 키 : 다음 · ← 키 : 이전 · 예시는 가상 어르신</div>
 </div></div>
 <div class="cap" id="cap"></div>
 <div class="strip" id="strip"></div>
</div>
<div class="foot"><div>출처 · 인터뷰 서면 답 (기관 A·C, 12곳 중 3곳·4명 응답, 기관 B는 "오래 걸리지 않는다") · project.md 5-0절 · 정채은 에이전트B 문서 (2026-12-11 변경) · 재훈 "2026-12-14 오늘 한 일" · [확인 필요] 발표 날 실제 연결</div><div class="pg">6</div></div>
</section></div>
<script>
var S=[["hu","활동가","방문을 마치고 휴대폰에 말해요",""],
["ai","AI","항목과 업무일지 초안으로 정리해요",""],
["hu","활동가","읽고 고친 뒤 저장해요","저장해야 기록이 돼요"],
["ru","규칙","먼저 챙길 목록을 바로 다시 계산해요",""],
["ai","규칙 + AI","연결할 도움을 제안해요",""],
["hu","관리자","근거를 보고 승인해요","채택해야 후속 업무가 돼요"]];
var SHORT=["말해요","초안으로 정리","읽고 저장","목록에 반영","도움 제안","승인"];
var st=1,timer=null,sc=document.getElementById('scene'),cap=document.getElementById('cap'),strip=document.getElementById('strip');
strip.innerHTML=S.map(function(s,i){return '<div class="'+s[0]+'">'+(i+1)+' · '+SHORT[i]+'</div>'}).join('');
function show(n){st=n;var c='scene s'+n;for(var i=1;i<=n;i++)c+=' ge'+i;sc.className=c;var s=S[n-1];
 cap.className='cap '+s[0];cap.innerHTML='<div class="n">'+n+'</div><div class="wh">'+s[1]+'</div>'+s[2]+(s[3]?' <span class="sub">· '+s[3]+'</span>':'')+'<span class="tm">바뀐 뒤 걸리는 시간 · ○분 (아직 재지 않았어요)</span>';
 [].forEach.call(strip.children,function(d,i){d.classList.toggle('on',i==n-1);d.classList.toggle('done',i<n-1)});}
function next(){show(st>=6?1:st+1)}
function auto(){clearInterval(timer);timer=setInterval(next,3200)}
document.getElementById('slide').onclick=function(){next();auto()};
document.onkeydown=function(e){if(e.key=='ArrowRight'||e.key==' '){next();auto()}if(e.key=='ArrowLeft'){show(st<=1?6:st-1);auto()}};
function fit(){var w=document.getElementById('wrap'),k=Math.min(innerWidth/1600,innerHeight/900);w.style.transform='scale('+k+') translate(-50%%,-50%%)';}
addEventListener('resize',fit);fit();
var h=parseInt(location.hash.slice(1));
if(h>=1&&h<=6){document.body.className='still';show(h)}else{show(1);auto()}
</script></body></html>"""

out = (HTML % (base, CSS, person("w"), AI, person("s"))).replace("__PW__", person("w")).replace("__PS__", person("s"))
io.open(os.path.join(D, "워크플로우.html"), "w", encoding="utf-8").write(out)
print("ok", len(out))
