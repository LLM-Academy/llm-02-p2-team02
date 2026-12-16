# -*- coding: utf-8 -*-
"""슬라이드.html + 대본_10분.md 로 '연습.html' 을 만들어요.

연습.html = 왼쪽에 슬라이드, 오른쪽에 그 쪽의 대본과 쉬운 설명, 위에 초시계.
쓰는 법 (이 폴더에서):  python 연습_만들기.py
슬라이드나 대본을 고친 뒤 다시 실행하면 연습.html 이 새로 만들어져요.
(미리보기.html 을 고쳤으면 먼저 슬라이드_만들기.py 를 실행해요.)
"""
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DECK = os.path.join(HERE, u'슬라이드.html')
SCRIPT = os.path.join(HERE, u'대본_10분.md')
OUT = os.path.join(HERE, u'연습.html')

# ---------------------------------------------------------------- 쉬운 설명
# 쪽마다: easy = 쉽게 말하면 / words = 말 풀이 / care = 조심할 것 / qa = 질문이 나오면
# 숫자는 발표내용.md 와 근거자료.md 에 있는 것만 썼어요.
NOTES = [
 {  # 1 표지
  'easy': [u'이 쪽에서는 한 문장만 남기면 돼요: "어르신은 그대로 두고, 찾아가는 사람의 기록을 돕는다."',
           u'천천히, 또박또박 말해요. 발표 끝에서 같은 문장으로 마쳐요.'],
  'care': [u'서비스 이름은 아직 정해지지 않았어요. 이름 없이 시작해요.'],
 },
 {  # 2 목차
  'easy': [u'발표 순서를 네 가지 질문으로 알려 주는 쪽이에요. 한 문장만 말하고 바로 넘겨요.'],
 },
 {  # 3-1
  'easy': [u'정부가 어르신 집에 사람을 보내 안부를 살피는 서비스가 있어요.',
           u'일하는 사람은 둘이에요. 찾아가는 사람(생활지원사)과, 뒤에서 관리하고 도움을 이어 주는 사람(전담복지사).',
           u'그래서 "본 것을 적고 알리는 일"이 이 서비스의 중심이라는 말로 끝내요.'],
  'words': [u'노인맞춤돌봄서비스 = 정부가 하는 어르신 돌봄 서비스 이름',
            u'연계 = 어르신에게 다른 기관의 도움을 이어 주는 것'],
  'qa': [u'숫자의 출처: 어르신 32,159명·생활지원사 2,002명은 경북매일 2026-09 기사, 15명·16명은 사업안내 76·78쪽이에요.'],
 },
 {  # 3-2
  'easy': [u'기록은 꼭 해야 하는 일이에요. 그런데 적는 칸은 하나뿐이고, 적는 방법은 기관마다 달라요.',
           u'화면의 숫자 세 개는 말하지 않고 화면에 맡겨요. "그래서 현장에 물어봤다"로 다음 쪽에 넘겨요.'],
  'care': [u'고독사 9.7명은 전체 인구 기준이에요. "노인 고독사 2위"라고 말하면 안 돼요.',
           u'241명은 수성구 한 곳의 숫자예요. 대구 평균이 아니에요.'],
  'qa': [u'"고독사와 기록이 무슨 상관이죠?" → 살필 어르신이 늘고 있다는 배경이에요. 저희가 푸는 문제는 그 어르신을 찾아가는 사람의 기록 부담이에요.'],
 },
 {  # 3-3
  'easy': [u'12곳에 물어서 3곳, 네 분이 답했어요. 그중 2곳이 "기록이 가장 번거롭다"고 했어요.',
           u'한 곳은 "오래 걸리지 않는다"고 했어요. 숨기지 않고 말해요. 그래서 "기록이 부담인 현장"을 겨냥한다고 해요.',
           u'이 발표에서 가장 센 근거예요. 인용문은 천천히 읽어요.'],
  'care': [u'기관 이름은 말하지 않아요. "한 기관", "또 다른 기관"이라고 해요.',
           u'"2시간"은 한 분이 어림해서 답한 값이에요. "저희가 이 2시간을 줄인다"고 말하지 않아요.'],
  'qa': [u'"답한 곳이 너무 적지 않나요?" → 맞아요. 3곳 네 분이에요. 그래서 모든 현장이 아니라 "답한 세 기관 중 두 곳"이라고 말씀드렸어요.'],
 },
 {  # 4
  'easy': [u'말하면 → 업무일지 초안이 되고 → 전담복지사 화면에 올라가요.',
           u'AI는 초안과 제안까지만 해요. 저장은 생활지원사, 승인은 전담복지사가 해요. 이 말이 발표 내내 되풀이돼요.'],
  'words': [u'업무일지 = 방문한 뒤에 쓰는 기록',
            u'특이사항 = 평소와 달라진 점'],
  'qa': [u'"어르신 말을 녹음하나요?" → 아니에요. 방문을 마친 뒤 생활지원사가 혼자 말한 메모만 받아요.',
         u'"정부 시스템을 대신하나요?" → 아니에요. 대신하지 않아요.'],
 },
 {  # 5
  'easy': [u'한 문장으로 지나가는 쪽이에요. 여섯 단계를 손으로 짚으면서 말하고 바로 넘겨요.',
           u'자세한 것은 뒤의 실제 화면(7장)이 보여 줘요.'],
 },
 {  # 6
  'easy': [u'소리가 글이 되고, 글이 항목과 초안이 되고, AI가 지어낸 말이 있는지 검사하고, 사람이 확인한 것만 저장돼요.',
           u'초록 실선은 지금 되는 길, 주황 점선은 아직 잇고 있는 길이에요.'],
  'words': [u'Deepgram = 소리를 글로 바꾸는 서비스',
            u'구글 제미나이 = 글을 항목으로 나누고 초안을 쓰는 AI',
            u'Cloudflare D1 = 기록을 넣어 두는 저장소(DB)'],
  'care': [u'주황 점선 이야기는 2026-12-11 재훈 님 답 기준이에요. 발표 날 상태에 맞춰 고쳐요.'],
  'qa': [u'"실제로 되는 건 어디까지죠?" → 생활지원사 쪽은 움직여요. 저장된 기록을 전담복지사 쪽 AI가 읽는 부분은 잇고 있어요.'],
 },
 {  # 7-1
  'easy': [u'생활지원사는 말하고, 확인하고, 저장해요. 화면 8개를 넘기면서 4개만 말해요.',
           u'힘줄 곳: ④ AI가 되묻는다, ⑤ 근거를 보여 준다, ⑦ 저장해야 기록이 된다.'],
  'words': [u'태그 = 메모를 항목별로 나눈 꼬리표. 예: 식사량 "소량"'],
  'care': [u'이 화면은 12/11 시연 화면을 찍은 것이에요. 혜림 님 화면은 그 뒤에 바뀌었어요.',
           u'"(말 없이 ▶)"는 아무 말 없이 화면만 넘겨요. 넘길 때 1초쯤 쉬어요.'],
 },
 {  # 7-2
  'easy': [u'전담복지사는 "먼저 볼 어르신과 그 이유", "연결할 도움"을 AI에게 받아 보고, 결정은 직접 해요.',
           u'힘줄 곳: ② 이유를 함께 보여 준다, ⑨ 승인은 사람만 한다.'],
  'care': [u'마지막에 "미리 정한 예시 결과로 움직이는 화면"이라고 먼저 말해요. 발표 날 실제 AI로 움직이면 이 문장을 바꿔요.',
           u'여기 어르신은 "3주 연속 소량"이에요. 5장의 예시(2주 연속)와 다른 어르신이에요.'],
 },
 {  # 8
  'easy': [u'다른 기술은 어르신에게 기계나 AI를 붙여요. 저희는 어르신을 찾아가는 사람을 도와요.',
           u'세 종류를 한 문장씩만 말하고, 56%와 2,002명으로 마쳐요.'],
  'qa': [u'"안부드림 앱을 쓰면 되지 않나요?" → 안부드림에도 생활지원사가 말로 기록하는 기능이 있어요. 다른 점은 시작하는 곳이에요. 안부드림은 AI가 어르신과 통화하는 데서 시작하고, 저희는 어르신이 AI를 만나지 않아요.',
         u'56%의 출처: 서울대 건강·돌봄 AI 연구센터와 독거노인종합지원센터의 2024년 연구를 데일리안(2026-12-04)이 보도한 것이에요.'],
 },
 {  # 9
  'easy': [u'믿을 만한지 세 가지로 확인했어요: ① 현장 인터뷰, ② AI가 지어내면 "확인 필요"로 표시하는 장치, ③ 시험에 쓴 가상 데이터 검사.',
           u'못 한 것도 스스로 말해요: 실제 AI의 정확도, 기록 시간이 줄었는지.'],
  'care': [u'"오류가 없다"고 말하지 않아요. "검사 69개에서 걸린 것은 일부러 둔 예외 3개뿐"이라고 해요.',
           u'글을 읽은 것은 AI 둘이에요. 사람이 읽었다고 말하지 않아요. 고칠 곳은 사람이 정했어요.'],
  'qa': [u'"그래서 시간이 얼마나 줄었나요?" → 아직 재지 못했어요. 한 기관에서 먼저 써 보며 재는 것이 다음에 할 일이에요.',
         u'"가상 데이터로 한 검증이 의미가 있나요?" → 실제 어르신 정보는 쓸 수 없어서 가상 데이터를 만들었고, 그 데이터가 말이 되는지 확인한 거예요. 서비스의 효과를 확인한 것은 아니에요.'],
 },
 {  # 10
  'easy': [u'다섯 명이 일을 나눴고, 문서 하나와 같은 규칙으로 맞췄어요.',
           u'가장 좋은 이야기는 뒤쪽이에요: 현장 이야기를 듣고 목표를 바꿨다. 여기에 힘을 줘요.'],
  'words': [u'PR(합치기 요청) = 각자 한 작업을 하나로 모으자고 올리는 요청'],
  'care': [u'화면의 "PR 4건, 저장 기록 44건"은 12/11 숫자예요. 12/14 아침에는 5건, 66건이었어요. 발표 전에 다시 세요.',
           u'채은 님이 발표하면 자기 이야기는 "저는"이라고 해요.'],
 },
 {  # 11
  'easy': [u'기대하는 것 두 가지: 기록 부담이 줄고, 어르신의 변화를 더 일찍 알아채요.',
           u'어르신이 AI를 만나지 않으니 생기지 않는 걱정이 있고, AI가 틀릴 때는 사람이 저장하고 승인해서 막아요.',
           u'못 푼 것도 말하고, 첫 쪽의 한 문장으로 마쳐요.'],
  'care': [u'화면에 칸이 많아요. 다 읽지 않아요. 대본에 있는 것만 말해요.',
           u'"남성 노인 60%" 숫자는 말하지 않아요. 제작사의 분석이고 저희 이야기가 아니에요.'],
  'qa': [u'"이미 두 곳에 입력하는데 세 번째 입력 창이 되지 않나요?" → 맞아요. 정부 시스템과 이어지지 않아서 따로 입력해요. 아직 못 푼 문제로 화면에 적었어요.'],
 },
]


def md_inline(t):
    t = t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`(.+?)`', r'\1', t)
    return t


def parse_script(path):
    s = io.open(path, encoding='utf-8').read().replace('\r\n', '\n')
    end = s.find(u'## 전체 대본에서 뺀 것')
    body = s[s.index('## [1/'):end if end > 0 else len(s)]
    out = []
    for sec in re.split(r'\n(?=## \[)', body):
        head, _, rest = sec.partition('\n')
        m = re.search(r'\((\d+)초\)', head)
        secs = int(m.group(1)) if m else 0
        title = re.sub(r'^## \[\d+/\d+\]\s*', '', head)
        title = re.sub(r'\s*\(\d+초\)\s*$', '', title)
        paras = []
        for p in re.split(r'\n\s*\n', rest):
            p = p.strip()
            if not p or p == '---' or p == u'▶':
                continue
            kind = 'say'
            step = -1
            if p.startswith('>'):
                kind = 'memo'
                p = re.sub(r'^>\s?', '', p, flags=re.M)
            m2 = re.match(u'\\*\\*([①②③④⑤⑥⑦⑧⑨])\\*\\*', p)
            if m2:
                step = u'①②③④⑤⑥⑦⑧⑨'.index(m2.group(1))
            silent = u'(말 없이' in p
            p = p.replace(u'▶', '').strip()
            paras.append({'k': kind, 'step': step, 'silent': silent, 'h': md_inline(p)})
        chars = len(re.sub(r'\s', '', re.sub(r'<[^>]+>', '', ''.join(
            x['h'] for x in paras if x['k'] == 'say' and not x['silent']))))
        out.append({'title': title, 'secs': secs, 'paras': paras, 'chars': chars})
    return out


deck = io.open(DECK, encoding='utf-8').read()
script = parse_script(SCRIPT)
n_slides = deck.count('<div class="slide-box" data-title=')
if len(script) != n_slides or len(NOTES) != n_slides:
    sys.exit(u'쪽 수가 맞지 않아요: 슬라이드 %d, 대본 %d, 쉬운 설명 %d' % (n_slides, len(script), len(NOTES)))

css = u'''<style>
:root{--pw:clamp(380px,36vw,620px)}
.deck{right:var(--pw)!important}
.stage .slide-box{width:min(calc(100vw - var(--pw) - 28px),calc((100vh - 74px) * 16 / 9))!important}
.bar .hint{display:none}
.list{right:calc(var(--pw) + 16px)}
#pp{position:fixed;top:0;right:0;bottom:0;width:var(--pw);background:#fbfcfb;color:#1c2321;display:flex;flex-direction:column;border-left:1px solid #cfd8d5;font-family:inherit;z-index:4}
#pp .top{padding:10px 14px;background:#16201d;color:#e8f1ee;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#pp .clock{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums;min-width:92px}
#pp .clock.over{color:#ffb27a}
#pp .tinfo{flex:1;min-width:150px;font-size:12.5px;line-height:1.45;color:#b9c8c3}
#pp .tinfo b{color:#fff;font-variant-numeric:tabular-nums}
#pp .top button{font:inherit;font-size:13px;color:#e8f1ee;background:#24332f;border:1px solid #3a4d47;border-radius:8px;padding:6px 10px;cursor:pointer}
#pp .top button.go{background:#2b8a7e;border-color:#2b8a7e;font-weight:700}
#pp .scroll{flex:1;overflow:auto;padding:14px 16px 30px}
#pp h2{font-size:15px;margin:0 0 2px;color:#1f6a61}
#pp .meta{font-size:12px;color:#6b7a76;margin-bottom:10px}
#pp .say p{font-size:var(--fs,18px);line-height:1.65;margin:0 0 .75em;word-break:keep-all}
#pp .say p.stp{padding:6px 10px;border-radius:8px;border-left:4px solid transparent;margin-left:-10px;color:#8b9793}
#pp .say p.stp.cur{background:#e3f2ef;border-left-color:#2b8a7e;color:#1c2321}
#pp .say p.stp.done{color:#b4bdba}
#pp .say p.silent{font-style:italic}
#pp .say p.memo{font-size:13px;line-height:1.5;background:#fff6ea;border:1px dashed #e0a458;border-radius:8px;padding:7px 10px;color:#7a4a10}
#pp .help{margin-top:14px;border-top:2px solid #dfe6e3;padding-top:10px}
#pp .help h3{font-size:13px;margin:12px 0 4px;color:#1f6a61}
#pp .help h3.care{color:#b25a00}
#pp .help h3.qa{color:#5b4aa8}
#pp .help ul{margin:0;padding-left:18px}
#pp .help li{font-size:14px;line-height:1.55;margin-bottom:4px;word-break:keep-all}
#pp .laps{margin-top:16px;font-size:13px;display:none}
#pp .laps.on{display:block}
#pp .laps table{border-collapse:collapse;width:100%}
#pp .laps td,#pp .laps th{border-bottom:1px solid #e3e9e7;padding:4px 6px;text-align:left;font-variant-numeric:tabular-nums}
#pp .laps td.slow{color:#b25a00;font-weight:700}
#pp.editing .say p,#pp.editing .help li{outline:1px dashed #2b8a7e;outline-offset:2px;background:#fffef5;color:#1c2321}
#pp.editing .say p:focus,#pp.editing .help li:focus{outline:2px solid #2b8a7e;background:#fff}
body.ppediting .stage [data-pped]{outline:1px dashed #2b8a7e;outline-offset:1px;cursor:text}
body.ppediting .stage [data-pped]:focus{outline:2px solid #e0802b;background:#fffef5}
#pp .keys{font-size:11.5px;color:#8fa39d;padding:6px 14px;background:#f0f4f2;border-top:1px solid #dfe6e3}
</style>'''

panel = u'''<div id="pp">
  <div class="top">
    <div class="clock" id="ppclock">0:00</div>
    <div class="tinfo">이 쪽 <b id="ppcur">0:00</b> / 목표 <b id="ppgoal">0:00</b><br>지금쯤이면 <b id="ppcum">0:00</b>까지 · 전체 목표 <b id="pptot">0:00</b></div>
    <button type="button" class="go" id="ppstart">시작 (S)</button>
    <button type="button" id="ppreset">처음부터 (R)</button>
    <button type="button" id="pplaps">기록 (T)</button>
    <button type="button" id="ppedit">고치기 (E)</button>
    <button type="button" id="ppdlh">고친 화면 내려받기</button>
    <button type="button" id="ppdlm">대본만 내려받기</button>
    <button type="button" id="ppminus">글자 −</button>
    <button type="button" id="ppplus">글자 +</button>
  </div>
  <div class="scroll" id="ppscroll">
    <h2 id="pptitle"></h2>
    <div class="meta" id="ppmeta"></div>
    <div class="say" id="ppsay"></div>
    <div class="help" id="pphelp"></div>
    <div class="laps" id="pplapbox"></div>
  </div>
  <div class="keys">→ 다음 · ← 이전 · S 초시계 · R 처음부터 · T 쪽별 시간 · E 고치기 (글을 눌러 고친 뒤 "고친 화면 내려받기"를 누르면 고친 내용이 든 새 파일이 다운로드 폴더에 생겨요)</div>
</div>'''

js = u'''<script>
(function(){
var D=JSON.parse(document.getElementById('ppdata').textContent), SC=D.sc, NT=D.nt, editing=false;
var boxes=[].slice.call(document.querySelectorAll('.stage .slide-box'));
var $=function(i){return document.getElementById(i);};
var cur=-1, running=false, t0=0, acc=0, slideStart=0, laps=SC.map(function(){return 0;});
var total=SC.reduce(function(a,b){return a+b.secs;},0);
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%%60)).slice(-2);}
function now(){return running?acc+(Date.now()-t0)/1000:acc;}
function idx(){for(var i=0;i<boxes.length;i++) if(boxes[i].classList.contains('on')) return i; return 0;}
function stepNow(){var w=boxes[cur].querySelector('.walk .dots .on');return w?parseInt(w.getAttribute('data-i'),10):-1;}
function count(s){var d=document.createElement('div'),n=0;s.paras.forEach(function(p){if(p.k==='say'&&!p.silent){d.innerHTML=p.h;n+=d.textContent.replace(/\\s/g,'').length;}});return n;}
function meta(){var s=SC[cur];s.chars=count(s);var all=SC.reduce(function(a,b){return a+b.chars;},0);
  $('ppmeta').textContent='목표 '+s.secs+'초 · 이 쪽 '+s.chars+'자 · 전체 '+all+'자'+(editing?' · 고치는 중 (대본과 슬라이드의 글을 눌러 바로 고쳐요)':'');}
function setEditable(){[].forEach.call(document.querySelectorAll('#ppsay p,#pphelp li'),function(x){x.contentEditable=editing?'true':'false';});
  document.getElementById('pp').classList.toggle('editing',editing); document.body.classList.toggle('ppediting',editing);
  boxes.forEach(function(b){ if(b.querySelector('.walk')) return;
    [].forEach.call(b.querySelectorAll('.slide *'),function(el){
      if(el.closest('svg')||el.namespaceURI!=='http://www.w3.org/1999/xhtml') return;
      if(!editing){ if(el.hasAttribute('data-pped')){el.removeAttribute('contenteditable');el.removeAttribute('data-pped');} return; }
      if(el.closest('[data-pped]')) return;
      var has=[].some.call(el.childNodes,function(n){return n.nodeType===3&&n.textContent.trim();});
      if(has){el.setAttribute('contenteditable','true');el.setAttribute('data-pped','1');}
    }); });}
function pristineWithSlides(){
  var doc=new DOMParser().parseFromString('<!doctype html><html><body>'+window.__PRISTINE+'</body></html>','text/html');
  var pb=doc.querySelectorAll('.stage .slide-box');
  boxes.forEach(function(b,i){ if(b.querySelector('.walk')||!pb[i]) return;
    var c=b.cloneNode(true); [].forEach.call(c.querySelectorAll('[data-pped]'),function(el){el.removeAttribute('contenteditable');el.removeAttribute('data-pped');});
    pb[i].innerHTML=c.innerHTML; });
  return doc.body.innerHTML; }
function pull(){ if(cur<0) return; var s=SC[cur];
  [].forEach.call($('ppsay').querySelectorAll('p'),function(p){var i=parseInt(p.getAttribute('data-i'),10); if(s.paras[i]) s.paras[i].h=p.innerHTML.replace(/<br\\s*\\/?>/g,'\\n');});
  var nt=NT[cur]; [].forEach.call($('pphelp').querySelectorAll('ul'),function(u){var a=[];[].forEach.call(u.querySelectorAll('li'),function(l){var t=l.innerHTML.replace(/<br\\s*\\/?>/g,' ').trim(); if(t) a.push(t);}); nt[u.getAttribute('data-key')]=a;});
  meta(); }
function toggleEdit(){ if(editing) pull(); editing=!editing; $('ppedit').textContent=editing?'고치기 끝 (E)':'고치기 (E)'; render(); }
function save(name,text,type){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
function stamp(){var d=new Date(),p=function(x){return ('0'+x).slice(-2);};return p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes());}
function dlHtml(){ if(editing) pull(); $('ppdata').textContent=JSON.stringify({sc:SC,nt:NT}).replace(/<\\//g,'<\\\\/');
  var sc=[].map.call(document.querySelectorAll('body script[data-keep], body script:not([data-cap])'),function(x){return x.outerHTML;});
  var seen={},out=[];sc.forEach(function(x){if(!seen[x]){seen[x]=1;out.push(x);}});
  var cap=document.querySelector('script[data-cap]').outerHTML;
  save('연습_고친것_'+stamp()+'.html','<!doctype html>\\n<html lang="ko">\\n'+document.head.outerHTML+'\\n<body>\\n'+pristineWithSlides()+cap+'\\n'+out.join('\\n')+'\\n</body>\\n</html>\\n','text/html;charset=utf-8'); }
function dlMd(){ if(editing) pull(); var d=document.createElement('div'),L=['# 발표 대본 (10분 안) — 연습 화면에서 고친 것','','- 내려받은 때: '+new Date().toLocaleString('ko-KR'),'','---',''];
  SC.forEach(function(s,i){L.push('## ['+(i+1)+'/'+SC.length+'] '+s.title+' ('+s.secs+'초)','');
    s.paras.forEach(function(p){d.innerHTML=p.h.replace(/<b>/g,'**').replace(/<\\/b>/g,'**');var t=d.textContent;L.push(p.k==='memo'?'> '+t:t,'');}); L.push('▶','');});
  L.push('---','','## 쉬운 설명',''); var K={easy:'쉽게 말하면',words:'말 풀이',care:'조심할 것',qa:'질문이 나오면'};
  NT.forEach(function(n,i){L.push('### '+(i+1)+'. '+SC[i].title,'');for(var k in K){if(n[k]&&n[k].length){L.push('**'+K[k]+'**','');n[k].forEach(function(x){d.innerHTML=x;L.push('- '+d.textContent);});L.push('');}}});
  save('대본_10분_고친것_'+stamp()+'.md',L.join('\\n'),'text/markdown;charset=utf-8'); }
function render(){
  var s=SC[cur], nt=NT[cur]||{};
  $('pptitle').textContent=(cur+1)+' / '+SC.length+' · '+s.title;
  meta();
  $('ppsay').innerHTML=s.paras.map(function(p,i){
    var c=p.k==='memo'?'memo':(p.step>=0?'stp':'');
    if(p.silent) c+=' silent';
    return '<p class="'+c+'" data-i="'+i+'" data-step="'+p.step+'">'+p.h.replace(/\\n/g,'<br>')+'</p>';
  }).join('');
  var h='';
  function blk(cls,ttl,key){var arr=nt[key]; if((arr&&arr.length)||editing) h+='<h3 class="'+cls+'">'+ttl+'</h3><ul data-key="'+key+'">'+(arr&&arr.length?arr:['']).map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>';}
  blk('','쉽게 말하면','easy'); blk('','말 풀이','words'); blk('care','조심할 것','care'); blk('qa','질문이 나오면','qa');
  $('pphelp').innerHTML=h; setEditable();
  $('ppgoal').textContent=fmt(s.secs);
  var cum=0; for(var i=0;i<=cur;i++) cum+=SC[i].secs; $('ppcum').textContent=fmt(cum);
  $('ppscroll').scrollTop=0; mark();
}
function mark(){
  var st=stepNow(), ps=$('ppsay').querySelectorAll('p.stp'), target=null;
  [].forEach.call(ps,function(p){var k=parseInt(p.getAttribute('data-step'),10);
    p.classList.toggle('cur',k===st); p.classList.toggle('done',st>=0&&k<st); if(k===st) target=p;});
  if(target&&target.scrollIntoView) target.scrollIntoView({block:'nearest'});
}
function sync(){
  var i=idx();
  if(i!==cur){ if(editing) pull(); if(cur>=0&&running){laps[cur]+=now()-slideStart;} slideStart=now(); cur=i; render(); }
  else mark();
}
function tick(){
  var t=now(); $('ppclock').textContent=fmt(t); $('ppclock').classList.toggle('over',t>600);
  var here=(cur>=0?laps[cur]:0)+(running?t-slideStart:0); $('ppcur').textContent=fmt(here);
}
function start(){ if(running){acc=now();laps[cur]+=acc-slideStart;running=false;$('ppstart').textContent='이어서 (S)';}
  else{t0=Date.now();slideStart=acc;running=true;$('ppstart').textContent='멈춤 (S)';} }
function reset(){running=false;acc=0;slideStart=0;laps=SC.map(function(){return 0;});$('ppstart').textContent='시작 (S)';tick();showLaps(false);}
function showLaps(on){
  var b=$('pplapbox'); if(on===undefined) on=!b.classList.contains('on');
  if(on){var L=laps.slice(); if(running&&cur>=0) L[cur]+=now()-slideStart;
    var h='<h3>쪽별 걸린 시간</h3><table><tr><th>쪽</th><th>걸린 시간</th><th>목표</th></tr>';
    SC.forEach(function(s,i){h+='<tr><td>'+(i+1)+'. '+s.title+'</td><td class="'+(L[i]>s.secs*1.25?'slow':'')+'">'+fmt(L[i])+'</td><td>'+fmt(s.secs)+'</td></tr>';});
    h+='<tr><th>합계</th><th>'+fmt(now())+'</th><th>'+fmt(total)+'</th></tr></table>'; b.innerHTML=h;}
  b.classList.toggle('on',on); if(on) b.scrollIntoView({block:'nearest'});
}
function fs(d){var r=document.getElementById('pp'),v=parseInt(getComputedStyle(r).getPropertyValue('--fs'))||18;r.style.setProperty('--fs',Math.max(13,Math.min(30,v+d))+'px');}
[['ppedit',toggleEdit],['ppdlh',dlHtml],['ppdlm',dlMd],['ppstart',start],['ppreset',reset],['pplaps',function(){showLaps();}],['ppminus',function(){fs(-1);}],['ppplus',function(){fs(1);}]].forEach(function(a){
  $(a[0]).addEventListener('click',function(e){a[1]();e.currentTarget.blur();});});
document.getElementById('pp').addEventListener('keydown',function(e){ if(e.target&&e.target.isContentEditable) e.stopPropagation(); });
document.getElementById('pp').addEventListener('input',function(){ if(editing) pull(); });
document.querySelector('.stage').addEventListener('keydown',function(e){ if(e.target&&e.target.isContentEditable) e.stopPropagation(); });
document.addEventListener('keydown',function(e){ if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(e.key==='e'||e.key==='E') toggleEdit(); else if(e.key==='s'||e.key==='S') start(); else if(e.key==='r'||e.key==='R') reset(); else if(e.key==='t'||e.key==='T') showLaps(); });
$('pptot').textContent=fmt(total);
new MutationObserver(sync).observe(document.querySelector('.stage'),{subtree:true,attributes:true,attributeFilter:['class']});
sync(); setInterval(tick,250);
})();
</script>'''

data_sc = json.dumps(script, ensure_ascii=False).replace('</', '<\\/')
data_nt = json.dumps(NOTES, ensure_ascii=False).replace('</', '<\\/')
out = deck.replace(u'<title>발표 슬라이드 (넘겨 보기)</title>', u'<title>발표 연습 (슬라이드 + 대본 + 쉬운 설명)</title>')
out = out.replace('</head>', css + '\n</head>', 1)
j = out.index('<script', out.index('<body'))   # 본문에서 첫 스크립트 앞: 아직 아무것도 바뀌지 않은 상태를 담아 둬요
cap = u'<script data-cap="1">window.__PRISTINE=document.body.innerHTML.replace(/<script data-cap[\\s\\S]*$/,"");</' + u'script>'
data = u'<script type="application/json" id="ppdata">{"sc":%s,"nt":%s}</' % (data_sc, data_nt) + u'script>'
out = out[:j] + panel + '\n' + cap + '\n' + data + '\n' + out[j:]
i = out.rindex('</body>')
out = out[:i] + (js % ()) + '\n' + out[i:]
io.open(OUT, 'w', encoding='utf-8', newline='\n').write(out)
sys.stdout.reconfigure(encoding='utf-8')
print(u'연습 화면을 만들었어요 (%d쪽, 목표 합계 %d초) → %s' % (n_slides, sum(x['secs'] for x in script), OUT))
