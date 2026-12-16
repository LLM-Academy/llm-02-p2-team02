# -*- coding: utf-8 -*-
"""미리보기.html 에서 슬라이드만 뽑아, 한 장씩 넘겨 보는 '슬라이드.html' 을 만들어요.

쓰는 법 (이 폴더에서):  python 슬라이드_만들기.py
미리보기.html 을 고친 뒤 다시 실행하면 슬라이드.html 이 새로 만들어져요.
"""
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, u'미리보기.html')
OUT = os.path.join(HERE, u'슬라이드.html')

h = io.open(SRC, encoding='utf-8').read()

style = h[h.index('<style'):h.index('</style>') + len('</style>')]
script = h[h.index('<script'):h.index('</script>') + len('</script>')]

pat = re.compile(
    r'<div class="page-label">(.*?)</div>\s*<div class="slide-box">\s*(<section class="slide.*?</section>)\s*</div>',
    re.S)
slides = []
for m in pat.finditer(h):
    label = re.sub(r'<span.*?</span>', '', m.group(1), flags=re.S).strip()
    slides.append((label, m.group(2)))
if not slides:
    sys.exit(u'슬라이드를 찾지 못했어요. 미리보기.html 의 구조가 바뀌었는지 확인해 주세요.')

deck_css = u'''<style>
html,body{height:100%}
body{padding:0;background:#16201d;overflow:hidden}
.deck{position:fixed;inset:0;display:flex;flex-direction:column}
.stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px 14px 6px}
.stage .slide-box{display:none;width:min(calc(100vw - 28px),calc((100vh - 74px) * 16 / 9))}
.stage .slide-box.on{display:block}
.stage .slide{box-shadow:0 10px 40px rgba(0,0,0,.45)}
.bar{height:54px;display:flex;align-items:center;gap:12px;padding:0 16px;color:#cfdad6;font-size:14px}
.bar .ttl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.bar .pgn{font-variant-numeric:tabular-nums;min-width:64px;text-align:center}
.bar button{font:inherit;color:#e8f1ee;background:#24332f;border:1px solid #3a4d47;border-radius:8px;padding:7px 14px;cursor:pointer}
.bar button:hover{background:#2f433d}
.bar button:disabled{opacity:.35;cursor:default}
.bar .hint{color:#8fa39d;font-size:12px}
.prog{height:4px;background:#24332f}
.prog i{display:block;height:100%;background:#2b8a7e;width:0;transition:width .2s}
.list{position:fixed;right:16px;bottom:66px;background:#fff;color:#1c2321;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.4);padding:8px;max-height:70vh;overflow:auto;display:none;width:min(420px,calc(100vw - 32px));z-index:5}
.list.on{display:block}
.list button{display:block;width:100%;text-align:left;font:inherit;font-size:14px;background:none;border:0;border-radius:8px;padding:8px 10px;cursor:pointer;color:inherit}
.list button:hover{background:#eef2f0}
.list button.cur{background:#e3f2ef;font-weight:700}
@media (max-width:700px){.bar .hint{display:none}}
:fullscreen .bar .hint{display:none}
</style>'''

parts = []
for i, (label, sec) in enumerate(slides):
    parts.append(u'<div class="slide-box" data-title="%s">\n%s\n</div>' % (label.replace('"', '&quot;'), sec))

deck_js = u'''<script>
(function(){
var boxes=[].slice.call(document.querySelectorAll('.stage .slide-box')),n=boxes.length,cur=0;
var ttl=document.getElementById('ttl'),num=document.getElementById('num'),bar=document.getElementById('progbar'),
    prev=document.getElementById('prev'),next=document.getElementById('next'),list=document.getElementById('list');
boxes.forEach(function(b,i){var x=document.createElement('button');x.type='button';x.textContent=(i+1)+'. '+b.getAttribute('data-title');
  x.addEventListener('click',function(){go(i);list.classList.remove('on');});list.appendChild(x);});
function walk(){return boxes[cur].querySelector('.walk');}
function step(w){var on=w.querySelector('.dots .on');return on?parseInt(on.getAttribute('data-i'),10):0;}
function go(i,atEnd){
  cur=Math.max(0,Math.min(n-1,i));
  boxes.forEach(function(b,k){b.classList.toggle('on',k===cur);});
  var w=walk(); if(w&&w._show) w._show(atEnd?w._n-1:0);
  ttl.textContent=boxes[cur].getAttribute('data-title'); num.textContent=(cur+1)+' / '+n;
  bar.style.width=((cur+1)/n*100)+'%'; prev.disabled=cur===0; next.disabled=cur===n-1&&!w;
  [].forEach.call(list.children,function(x,k){x.classList.toggle('cur',k===cur);});
  if(history.replaceState) history.replaceState(null,'','#'+(cur+1));
}
function fwd(){var w=walk(); if(w&&w._show&&step(w)<w._n-1){w._show(step(w)+1);return;} if(cur<n-1) go(cur+1);}
function back(){var w=walk(); if(w&&w._show&&step(w)>0){w._show(step(w)-1);return;} if(cur>0) go(cur-1,true);}
function full(){var d=document.documentElement; if(document.fullscreenElement) document.exitFullscreen(); else if(d.requestFullscreen) d.requestFullscreen();}
prev.addEventListener('click',back); next.addEventListener('click',fwd);
document.getElementById('full').addEventListener('click',full);
document.getElementById('menu').addEventListener('click',function(){list.classList.toggle('on');});
document.addEventListener('keydown',function(e){
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  var k=e.key;
  if(k==='ArrowRight'||k==='PageDown'||k===' '||k==='Enter'){e.preventDefault();fwd();}
  else if(k==='ArrowLeft'||k==='PageUp'||k==='Backspace'){e.preventDefault();back();}
  else if(k==='Home'){e.preventDefault();go(0);}
  else if(k==='End'){e.preventDefault();go(n-1);}
  else if(k==='f'||k==='F'){full();}
  else if(k==='Escape'){list.classList.remove('on');}
});
var sx=null;
document.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});
document.addEventListener('touchend',function(e){if(sx===null) return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){if(dx<0) fwd(); else back();}},{passive:true});
var h0=parseInt((location.hash||'').slice(1),10); go(h0>=1&&h0<=n?h0-1:0);
})();
</script>'''

doc = u'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>발표 슬라이드 (넘겨 보기)</title>
<!--
  이 파일은 "슬라이드_만들기.py"가 "미리보기.html"에서 자동으로 만든 것이에요.
  직접 고치지 말고, 미리보기.html 을 고친 뒤 슬라이드_만들기.py 를 다시 실행해 주세요.
  디자인 최종본이 아니에요. 내용의 원본은 "발표내용.md"예요.
-->
%s
%s
</head>
<body>
<div class="deck">
  <div class="stage">
%s
  </div>
  <div class="prog"><i id="progbar"></i></div>
  <div class="bar">
    <div class="ttl" id="ttl"></div>
    <span class="hint">← → 키로 넘겨요 · F 전체 화면</span>
    <button type="button" id="prev" aria-label="이전">◀</button>
    <span class="pgn" id="num"></span>
    <button type="button" id="next" aria-label="다음">▶</button>
    <button type="button" id="menu">목록</button>
    <button type="button" id="full">전체 화면</button>
  </div>
</div>
<div class="list" id="list"></div>
%s
%s
</body>
</html>
''' % (style, deck_css, u'\n'.join(parts), script, deck_js)

io.open(OUT, 'w', encoding='utf-8', newline='\n').write(doc)
sys.stdout.reconfigure(encoding='utf-8')
print(u'슬라이드 %d장을 만들었어요 → %s' % (len(slides), OUT))
