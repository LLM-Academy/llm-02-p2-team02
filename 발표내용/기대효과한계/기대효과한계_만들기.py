# -*- coding: utf-8 -*-
import os, io
D=os.path.dirname(os.path.abspath(__file__))
base=io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
CSS="""
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.cols{display:grid;grid-template-columns:1.05fr 1fr 1fr;gap:14px;flex:1;min-height:0}
.c{border-radius:18px;border:1px solid var(--pl2);background:#fff;padding:12px 18px;display:flex;flex-direction:column;gap:9px}
.c.hopeC{background:var(--pll)}
.c.limC{background:var(--aml);border-color:var(--amb)}
.ch{display:flex;align-items:center;gap:10px;font-size:27px;font-weight:800;letter-spacing:-.02em}
.num{flex:none;width:40px;height:40px;border-radius:50%;background:var(--p);color:#fff;font-weight:800;font-size:23px;display:flex;align-items:center;justify-content:center}
.limC .num{background:var(--am)}
.row{flex:1;background:#fff;border-radius:12px;border:1px solid var(--line);padding:6px 14px;display:flex;flex-direction:column;justify-content:center;gap:2px}
.row .w{font-size:21px;font-weight:800;color:var(--p)}
.row .n{font-size:19.5px;font-weight:700;color:var(--ink2);line-height:1.3}
.row .a{font-size:22px;font-weight:800;line-height:1.3}
.row .a em{font-style:normal;color:var(--p)}
.q{font-size:21px;font-weight:800;line-height:1.3}
.ans{font-size:21px;font-weight:700;line-height:1.3;color:var(--ink2)}
.ans b{color:var(--p)}
.lim .t{font-size:22px;font-weight:800;color:var(--am);line-height:1.3}
.lim .d{font-size:19.5px;font-weight:700;color:var(--ink2);line-height:1.3}
.slot{border:2px dashed var(--p);border-radius:12px;background:#fff;padding:6px 14px;font-size:22px;font-weight:800;text-align:center;color:var(--p)}
.slot small{display:block;font-size:16.5px;color:var(--ink3);font-weight:700}
.wide{flex:none;display:flex;align-items:center;gap:14px;border-radius:14px;background:var(--p);color:#fff;padding:8px 20px;font-size:21px;font-weight:700;line-height:1.35}
.wide b{flex:none;font-size:23px}
"""
BODY="""
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">04 앞으로 — 기대효과와 한계</div>
<h1>기록 부담이 <em>줄기를 기대해요</em>, 아직 못 푼 것도 말씀드려요</h1></div>
<div class="bd" style="gap:10px;margin:10px 0 8px">
<div class="cols">
 <div class="c hopeC"><div class="ch"><span class="num">1</span>기대하는 것</div>
  <div class="row"><div class="w">활동가</div><div class="n">지금: 귀가 후 집에서 적어요 (3~5명에 20~30분)</div><div class="a">→ 방문 직후 <em>말로 남기고 확인만</em> 해요</div></div>
  <div class="row"><div class="w">관리자</div><div class="n">지금: 전화로 들은 내용을 다시 적어요</div><div class="a">→ 정리된 기록을 <em>받아요, 다시 적지 않아요</em></div></div>
  <div class="row"><div class="w">어르신</div><div class="n">지금: 변화가 한 칸에 쌓이지 않아요</div><div class="a">→ 달라진 점을 <em>더 일찍</em> 알아채기를 기대해요</div></div>
  <div class="slot">20~30분 → ○분<small>아직 재지 않았어요 · 직접 재 볼 계획</small></div></div>
 <div class="c"><div class="ch"><span class="num">2</span>설계로 답한 문제</div>
  <div class="row"><div class="q">AI가 틀리면요?</div><div class="ans">→ <b>"확인 필요"</b>로 표시하고 사람이 확인해요</div></div>
  <div class="row"><div class="q">놓치면 누구 책임인가요?</div><div class="ans">→ AI는 <b>제안만</b>, 저장은 활동가, 승인은 관리자</div></div>
  <div class="row"><div class="q">AI가 감지한 뒤는 누가 하나요?</div><div class="ans">→ <b>관리자</b>가 확인하고 연계해요</div></div>
  <div class="row"><div class="q">어르신이 AI를 만나면 생기는 문제는요?</div><div class="ans">→ <b>생기지 않아요.</b> 어르신은 AI를 만나지 않아요</div></div></div>
 <div class="c limC"><div class="ch"><span class="num">3</span>아직 못 푼 문제</div>
  <div class="row lim"><div class="t">효과를 확인하지 못했어요</div><div class="d">써 본 현장이 없고 가상 어르신 241명으로만 봤어요 → 더미로 써 보며 기록 시간을 재요</div></div>
  <div class="row lim"><div class="t">정부 시스템과 이어지지 않아요</div><div class="d">따로 입력해요 → 서식 제10·13호 칸에 채워 파일로 저장하게 해요</div></div>
  <div class="row lim"><div class="t">비용과 개인정보</div><div class="d">무료 등급, 저장·음성·메모가 해외 서버로 가요 → 국내 서버로 옮기고 이름은 가려요</div></div></div>
</div>
<div class="wide"><b>넓힐 수 있는 곳</b> "찾아가서 상담하고 돌아와서 기록하는" 일은 다른 복지 현장에도 있어요. 경기도는 방문 상담을 말로 기록하는 AI를 5개 시에서 시험해요.</div>
</div>
<div class="foot"><div>출처 · 현재 기록 방식: 기관 A 인터뷰 (재훈 interview/) · 서식 제10호 · AI 책임: 코리아중앙데일리 2026-12-04 · 감지 뒤 대응: 국회입법조사처, 데일리안 2026-12-04 · 해외 서버·D1: 발표 질의대비 (2026-12-14) · 정부 시스템 한계: 아시아경제 2026-04-26 · 경기도 5개 시: 세계일보 2026-07-29 · 어르신 241명: 검사결과.md</div><div class="pg">13</div></div>
</section></div>
<script>function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}addEventListener('resize',fit);fit();</script>
"""
io.open(os.path.join(D,"기대효과한계.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>기대효과와 한계</title><style>"+base+CSS+"</style></head><body>"+BODY+"</body></html>");print("ok")
