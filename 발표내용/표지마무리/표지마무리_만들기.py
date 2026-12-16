# -*- coding: utf-8 -*-
import os, io
D=os.path.dirname(os.path.abspath(__file__))
base=io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
mk=io.open(os.path.join(D,"..","워크플로우","워크플로우_만들기.py"),encoding="utf-8").read()
ns={}; exec(mk[mk.index("def person"):mk.index("CSS = ")],ns); person=ns["person"]
CSS="""
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.cv{height:900px;background:linear-gradient(135deg,#f4f0ff 0%,#fff 55%);display:flex;flex-direction:column;justify-content:center;padding:0 110px;position:relative;overflow:hidden}
.cv .bar{width:70px;height:8px;border-radius:4px;background:var(--p);margin-bottom:26px}
.cv .k{font-size:30px;font-weight:800;color:var(--p);letter-spacing:-.01em;margin-bottom:22px}
.cv h1{font-size:84px;line-height:1.18;font-weight:800;letter-spacing:-.04em;margin:0}
.cv h1 em{font-style:normal;color:var(--p)}
.cv .sub{font-size:34px;font-weight:700;color:var(--ink2);margin-top:34px}
.cv .team{position:absolute;left:110px;bottom:70px;font-size:28px;font-weight:700;color:var(--ink2);line-height:1.6}
.cv .team b{color:var(--ink);font-size:32px}
.cv .chars{position:absolute;right:90px;bottom:70px;display:flex;align-items:flex-end;gap:26px}
.cv .chars .c{width:150px;height:230px}
.cv .chars .c.s{width:170px;height:250px}
.cv .chars .arr{font-size:46px;font-weight:800;color:var(--p);padding-bottom:90px}
.cv .thx{font-size:34px;font-weight:800;color:var(--p);margin-bottom:16px}
.cv .q{display:inline-block;margin-top:40px;font-size:38px;font-weight:800;color:#fff;background:var(--p);border-radius:999px;padding:12px 40px;align-self:flex-start}
"""
def page(inner):
    return "<!doctype html><html lang='ko'><head><meta charset='utf-8'><style>"+base+CSS+"</style></head><body><div class='wrap' id='wrap'><section class='slide cv'>"+inner+"</section></div><script>function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}addEventListener('resize',fit);fit();</script></body></html>"
chars=f'<div class="chars"><div class="c">{person("w")}</div><div class="arr">→</div><div class="c s">{person("s")}</div></div>'
cover=f'''<div class="bar"></div><div class="k">연심 · 실전 AX 프로젝트 최종 발표</div>
<h1>어르신은 그대로 두고,<br><em>활동가와 관리자의 기록</em>을 도와요</h1>
<div class="sub">대구 · 노인맞춤돌봄서비스 보조 AI 서비스</div>
<div class="team"><b>채은 · 은혜 · 혜림 · 재훈 · 해나</b><br>2026년 12월 18일</div>{chars}'''
close=f'''<div class="bar"></div><div class="thx">감사합니다</div>
<h1>어르신은 그대로 두고,<br><em>찾아가는 사람의 기록</em>을 도와요</h1>
<div class="sub">판단과 결정은 사람이 해요</div>
<div class="q">질문을 받겠습니다</div>
<div class="team"><b>연심 · 채은 · 은혜 · 혜림 · 재훈 · 해나</b><br>대구 · 노인맞춤돌봄서비스 보조 AI 서비스</div>{chars}'''
io.open(os.path.join(D,"표지.html"),"w",encoding="utf-8").write(page(cover))
io.open(os.path.join(D,"마무리.html"),"w",encoding="utf-8").write(page(close));print("ok")
