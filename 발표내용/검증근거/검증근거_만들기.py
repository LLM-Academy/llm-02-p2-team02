# -*- coding: utf-8 -*-
import os, io
D=os.path.dirname(os.path.abspath(__file__))
base=io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
CSS="""
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.base{display:flex;align-items:center;gap:14px;background:var(--pll);border:1px solid var(--pl2);border-radius:14px;padding:8px 18px;font-size:21px;font-weight:700;flex:none}
.base b{color:var(--p)}
.base .sp{flex:1}
.cols{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;flex:1;min-height:0}
.q{border-radius:18px;border:1px solid var(--pl2);background:#fff;padding:14px 20px;display:flex;flex-direction:column;gap:10px}
.q .qt{display:flex;align-items:center;gap:10px;font-size:27px;font-weight:800;line-height:1.25;letter-spacing:-.02em}
.num{flex:none;width:42px;height:42px;border-radius:50%;background:var(--p);color:#fff;font-weight:800;font-size:24px;display:flex;align-items:center;justify-content:center}
.how{font-size:22px;color:var(--ink2);font-weight:700;line-height:1.35}
.res{flex:1;background:var(--pll);border-radius:14px;padding:10px 16px;display:flex;flex-direction:column;justify-content:center;gap:4px}
.res .n{font-size:54px;font-weight:800;color:var(--p);letter-spacing:-.03em;line-height:1.1}
.res .n small{font-size:26px;color:var(--ink);font-weight:800;margin-left:6px}
.res .d{font-size:22px;font-weight:700;color:var(--ink2);line-height:1.35}
.tag{font-size:16px;font-weight:800;color:#fff;background:var(--grd);border-radius:999px;padding:1px 10px;margin-left:6px;vertical-align:middle}
.honest{background:var(--aml);border:1px solid var(--amb);border-radius:12px;padding:8px 16px;font-size:18px;color:var(--am);font-weight:700;line-height:1.4;flex:none}
"""
BODY="""
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">03 믿을 만한가요 — 검증 근거</div>
<h1>세 가지 질문을 <em>이렇게 확인</em>했어요</h1></div>
<div class="bd" style="gap:10px;margin:10px 0 8px">
<div class="base">기준은 <b>2026 노인맞춤돌봄 사업안내·업무매뉴얼</b>에서 가져왔어요 <span class="sp"></span> 데이터는 <b>원문과 대조</b> · 기능은 <b>기준을 가져와 설계</b></div>
<div class="cols">
 <div class="q"><div class="qt"><span class="num">1</span>문제가 진짜 있나요?</div>
  <div class="how">대구 12곳에 연락해 현장에 묻고, 사업안내 숫자로 직접 계산했어요</div>
  <div class="res"><div class="n">3곳 4명<small>이 답했어요</small></div><div class="d">두 곳은 "기록이 가장 번거롭다", 한 곳은 "오래 걸리지 않는다"</div></div>
  <div class="res"><div class="n">주 100분<small>/ 어르신 1명</small></div><div class="d">하루 5시간·주 25시간 ÷ 15명 (직접 계산)<br>업무일지는 "당일 근무시간 안에"</div></div></div>
 <div class="q"><div class="qt"><span class="num">2</span>AI가 없는 말을 지어내지 않나요?</div>
  <div class="how">AI가 쓴 내용을 메모와 맞춰 보는 자동 시험을 만들었고, 근거 없으면 "확인 필요"로 표시해요</div>
  <div class="res"><div class="n">113개<small>자동 시험</small></div><div class="d">2026-12-14 기준 · 가짜 제미나이로 돌린 시험이고 실제 AI 시험은 아직이에요</div></div>
  <div class="res"><div class="n">131 / 136건<small>(96%)</small></div><div class="d">태그가 기대대로 나온 가상 메모<br>우리가 만든 메모와 정답이라 현장 정확도는 몰라요</div></div></div>
 <div class="q"><div class="qt"><span class="num">3</span>시험 데이터는 믿을 만한가요?</div>
  <div class="how">가상 어르신 241명을 다섯 가지 방법으로 확인했어요</div>
  <div class="res"><div class="n">69개 검사<small>진짜 걸림 0</small></div><div class="d">통과 61 · 일부러 둔 예외 8 (까닭을 적어 둠)</div></div>
  <div class="res"><div class="n">8 / 8<small>심은 오류를 잡음</small></div><div class="d">처음엔 6개, 검사를 보강한 뒤 8개 · 사업안내 112쪽 점수 표와 원문 대조 · 세 분의 기록 95건은 AI 둘이 교차 확인</div></div></div>
</div>
<div class="honest">[아직 못 한 것] 실제 AI 정확도 · 기록 시간이 줄었는지 · 기능을 매뉴얼 쪽수별로 맞춰 본 표 · 고친 데이터를 DB에 넣은 뒤 다시 맞춰 보기 · 모든 데이터는 가상이에요</div>
</div>
<div class="foot"><div>출처 · 인터뷰 재훈 interview/ · 사업안내 76·78·87·99·112쪽 · 업무매뉴얼 110쪽 · 자동 시험 재훈 음성_에이전트/tests (12/14 커밋 기록) · 태그 시험 2026-12-11_더미_태그시험_001-240.csv · 데이터 scenario/더미데이터/달서구_240_최종/검사결과.md · 어르신 수 241명(E-241 추가, 직접 확인)</div><div class="pg">11</div></div>
</section></div>
<script>function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}addEventListener('resize',fit);fit();</script>
"""
io.open(os.path.join(D,"검증근거.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>검증 근거</title><style>"+base+CSS+"</style></head><body>"+BODY+"</body></html>");print("ok")
