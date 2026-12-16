# -*- coding: utf-8 -*-
# 14장을 한 파일로 (그림 방식: 어디서든 보임). 워크플로우는 6단계를 → 키로 넘겨요.
import io, os, base64, json
D=os.path.dirname(os.path.abspath(__file__)); G=os.path.join(D,"그림")
# (장 번호, 제목, 목표 초, [그림 파일들])
S=[(1,"표지",15,["01"]),(2,"제도 소개",40,["02"]),(3,"문제정의 ① 한 사람의 몫과 끊어진 기록",55,["03"]),
(4,"문제정의 ② 시장성",50,["04"]),(5,"서비스 소개 + 왜 AI",55,["05"]),
(6,"워크플로우 (As-is → To-be, 6단계)",50,["06a","06b","06c","06d","06e","06f"]),
(7,"구조와 핵심 기능 3개",40,["07"]),(8,"에이전트 ① 활동가 화면",45,["08"]),(9,"에이전트 ② 관리자 화면",50,["09"]),
(10,"기존 서비스와 무엇이 다른가",45,["10"]),(11,"검증 근거",50,["11"]),(12,"협업 과정",40,["12"]),
(13,"기대효과와 한계",45,["13"]),(14,"마무리·질문",15,["14"])]
frames=[]; meta=[]
for n,t,sec,fs in S:
    for k,f in enumerate(fs):
        b=base64.b64encode(io.open(os.path.join(G,f+".png"),"rb").read()).decode()
        frames.append("data:image/png;base64,"+b); meta.append({"s":n,"t":t,"sec":sec,"sub":k+1,"subs":len(fs)})
total=sum(x[2] for x in S)
html="""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>최종 발표 14장</title>
<style>
html,body{margin:0;height:100%;background:#111;overflow:hidden;font-family:Pretendard,"Malgun Gothic",sans-serif}
#stage{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
#img{max-width:100vw;max-height:100vh;aspect-ratio:16/9;width:auto;height:auto;background:#fff;object-fit:contain}
.hud{position:fixed;color:#fff;background:rgba(20,16,40,.72);border-radius:10px;padding:6px 12px;font-size:14px;line-height:1.4;z-index:5;transition:opacity .25s}
#bar{right:12px;bottom:8px;font-size:12px;opacity:.5;padding:3px 8px}#bar:hover{opacity:1}#timer{right:12px;top:12px;text-align:right}
#hint{left:50%;top:12px;transform:translateX(-50%)}
#list{position:fixed;inset:0;background:rgba(15,12,30,.94);color:#fff;z-index:9;display:none;padding:30px 50px;overflow:auto}
#list h2{margin:0 0 12px;font-size:24px}#list table{border-collapse:collapse;width:100%;max-width:900px;font-size:18px}
#list td,#list th{padding:7px 10px;border-bottom:1px solid #3a3560;text-align:left}#list tr.row{cursor:pointer}#list tr.row:hover{background:#2c2750}
#list .sum{color:#ffd37a;font-weight:700}
.over{color:#ff8f8f}
body.clean .hud{opacity:0}
</style></head><body><div id="stage"><img id="img" alt=""></div>
<div class="hud" id="bar"></div><div class="hud" id="timer"></div>
<div class="hud" id="hint">← → 넘기기 · T 시간 시작/멈춤 · R 시간 처음부터 · L 목록 · H 표시 숨기기 · F 전체 화면</div>
<div id="list"><h2>14장 · 목표 시간 합계 __TOTAL__ (10분 = 600초)</h2><table id="tb"></table><p style="color:#bbb;margin-top:14px">장을 누르면 그 장으로 가요 · Esc로 닫아요</p></div>
<script>
var F=__FRAMES__, M=__META__, i=0, started=false, t0=0, acc=0, TARGET=__TOTAL_SEC__;
var img=document.getElementById('img'),bar=document.getElementById('bar'),tm=document.getElementById('timer');
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
function cum(slide){var c=0;M.forEach(function(m,k){if(m.s<slide&&m.sub===1)c+=m.sec});return c}
function show(k){i=Math.max(0,Math.min(F.length-1,k));img.src=F[i];var m=M[i];
 bar.textContent=m.s+' / 14 · '+m.t+(m.subs>1?' ('+m.sub+'/'+m.subs+')':'')+' · 이 장 목표 '+m.sec+'초 · 여기까지 목표 '+fmt(cum(m.s)+m.sec)}
function elapsed(){return acc+(started?(Date.now()-t0)/1000:0)}
function tick(){var e=elapsed(),m=M[i],tgt=cum(m.s)+m.sec;var d=e-tgt;
 tm.innerHTML='경과 '+fmt(e)+' / '+fmt(TARGET)+(started||e>0?'<br>'+(d>5?'<span class="over">목표보다 '+fmt(d)+' 늦음</span>':(d<-5?'목표보다 '+fmt(-d)+' 빠름':'목표대로')):'<br>T를 눌러 시작')}
setInterval(tick,500);
function toggle(){if(started){acc=elapsed();started=false}else{t0=Date.now();started=true}tick()}
function reset(){started=false;acc=0;tick()}
document.addEventListener('keydown',function(e){var k=e.key;
 if(k==='ArrowRight'||k==='PageDown'||k===' '){show(i+1);e.preventDefault()}
 else if(k==='ArrowLeft'||k==='PageUp'){show(i-1)}
 else if(k==='Home')show(0);else if(k==='End')show(F.length-1);
 else if(k==='t'||k==='T')toggle();else if(k==='r'||k==='R')reset();
 else if(k==='h'||k==='H')document.body.classList.toggle('clean');
 else if(k==='f'||k==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}
 else if(k==='l'||k==='L')document.getElementById('list').style.display='block';
 else if(k==='Escape')document.getElementById('list').style.display='none'});
document.getElementById('stage').addEventListener('click',function(e){show(e.clientX<innerWidth*0.3?i-1:i+1)});
var tb=document.getElementById('tb');tb.innerHTML='<tr><th>#</th><th>장</th><th>목표</th><th>여기까지</th></tr>';
M.forEach(function(m,k){if(m.sub!==1)return;var r=document.createElement('tr');r.className='row';r.innerHTML='<td>'+m.s+'</td><td>'+m.t+'</td><td>'+m.sec+'초</td><td>'+fmt(cum(m.s)+m.sec)+'</td>';r.onclick=function(){document.getElementById('list').style.display='none';show(k)};tb.appendChild(r)});
var s=document.createElement('tr');s.innerHTML='<td></td><td class="sum">합계</td><td class="sum">'+TARGET+'초</td><td class="sum">'+fmt(TARGET)+'</td>';tb.appendChild(s);
var h=parseInt(location.hash.slice(1));if(h>=1&&h<=14){for(var k=0;k<M.length;k++){if(M[k].s===h){i=k;break}}}
show(i);tick();setTimeout(function(){document.getElementById('hint').style.opacity=0},6000);
</script></body></html>"""
html=html.replace("__FRAMES__",json.dumps(frames)).replace("__META__",json.dumps(meta,ensure_ascii=False)).replace("__TOTAL_SEC__",str(total)).replace("__TOTAL__","%d초"%total)
out=os.path.join(D,"발표_14장.html"); io.open(out,"w",encoding="utf-8").write(html)
print("ok",total,"초", round(os.path.getsize(out)/1e6,1),"MB")
