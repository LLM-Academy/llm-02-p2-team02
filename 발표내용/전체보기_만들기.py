# -*- coding: utf-8 -*-
# 모든 장을 파일 하나(전체보기.html)에 담는다. 어디서 열어도 보이게 srcdoc로 넣는다.
import io, os, html
D = os.path.dirname(os.path.abspath(__file__))
items = [
 ("문제정의/문제정의.html","ok","새로 만듦","1. 문제정의 (2쪽)","문제와 우리가 할 일 · 시장조사. 활동가·관리자 호칭을 여기서 정해요"),
 ("시장성/시장성.html","ok","새로 만듦","1-2. 시장성 (1장)","전국 흐름 → 대구 → 우리 자리. 문제정의 2쪽 시장조사를 논리로 다시 짠 안"),
 ("워크플로우/워크플로우.html","ok","새로 만듦","3. 워크플로우","As-is → To-be, 캐릭터가 움직이는 6단계. 바뀐 뒤 시간은 ○분(아직 안 쟀어요)"),
 ("왜AI/왜AI.html","ok","새로 만듦","4. 왜 AI인가 (1장)","AI가 필요한 이유 3가지, AI·규칙·사람이 나눠 맡은 일"),
 ("경쟁사/경쟁사.html","ok","새로 만듦","5. 경쟁사 (1장)","다른 서비스는 어르신 앞, 저희는 활동가 뒤. 안부드림과의 차이"),
 ("화면캡처/후보/에이전트_후보_같은캐릭터.html","wip","보류 · 옛 안","6. 에이전트 (3장)","핵심 기능 3개가 정해지면 직군별 2장으로 다시 만들어요"),
 ("../../../Downloads/1215 최종ppt초안4.html","old","원본 · 안 고침","7. 초안4 전체 (28장)","나머지 장은 아직 원본 그대로예요"),
]
btn=[];frames=[]
for i,(p,c,t,b,s) in enumerate(items):
    src=io.open(os.path.join(D,p),encoding="utf-8").read()
    btn.append('<button data-i="%d"><span class="t %s">%s</span><b>%s</b><small>%s</small></button>'%(i,c,t,b,s))
    frames.append('<iframe id="f%d" srcdoc="%s"></iframe>'%(i,html.escape(src,quote=True)))
page="""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>발표 자료 전체 보기</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Pretendard,"Malgun Gothic",sans-serif;display:flex;height:100vh;background:#e9e6f0;color:#1d1a26}
nav{width:330px;flex:none;background:#fff;border-right:1px solid #e3dfec;overflow:auto;padding:16px 14px}
nav h1{font-size:18px;margin:0 0 4px}nav p{font-size:13px;color:#857f96;margin:0 0 14px;line-height:1.5}
button{display:block;width:100%;text-align:left;border:1px solid #e3dfec;background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:8px;cursor:pointer;font:inherit}
button b{font-size:15px;display:block}button small{font-size:12.5px;color:#4b4759;display:block;margin-top:3px;line-height:1.45}
button.on{border-color:#6d4fc4;background:#f7f4fd}
.t{display:inline-block;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px;margin-bottom:4px}
.ok{background:#dff3e6;color:#1f7a45}.wip{background:#fff4e0;color:#a35f00}.old{background:#f2f3f6;color:#56616c}
main{flex:1;min-width:0;position:relative}iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff;display:none}iframe.on{display:block}
</style></head><body>
<nav><h1>발표 자료 전체 보기</h1><p>왼쪽을 누르면 오른쪽에 열려요. 열린 화면을 한 번 누른 뒤 → ← 키로 넘겨요.</p>
"""+"\n".join(btn)+"""
</nav><main>"""+"\n".join(frames)+"""</main>
<script>
var bs=document.querySelectorAll('button'),fs=document.querySelectorAll('iframe');
function go(i){bs.forEach(function(x,j){x.classList.toggle('on',i==j)});fs.forEach(function(x,j){x.classList.toggle('on',i==j)});fs[i].focus()}
bs.forEach(function(b){b.onclick=function(){go(+b.dataset.i)}});go(0);
</script></body></html>"""
io.open(os.path.join(D,"전체보기.html"),"w",encoding="utf-8").write(page)
print("ok",len(page)//1024,"KB")
