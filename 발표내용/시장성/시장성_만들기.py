# -*- coding: utf-8 -*-
# 시장성 1장: 전국 흐름 → 대구 → 우리 자리 (글자 적게, 크게)
import os, io
D = os.path.dirname(os.path.abspath(__file__))
base = io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
CSS = """
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:44px}
.cols{flex:1;min-height:0;display:flex;align-items:stretch}
.col{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:14px;border-radius:20px;padding:18px 22px;border:1px solid var(--line)}
.col.a{background:var(--pll);border-color:var(--pl2)}
.col.b{background:#fff;border-color:var(--pl2)}
.col.c{background:var(--p);border-color:var(--p);color:#fff;gap:16px}
.sep{flex:none;width:40px;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:800;color:var(--p)}
.tag{display:flex;align-items:center;gap:10px}
.tag i{font-style:normal;flex:none;width:38px;height:38px;border-radius:50%;background:var(--p);color:#fff;font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center}
.col.c .tag i{background:#fff;color:var(--p)}
.tag b{font-size:30px;letter-spacing:-.02em;line-height:1.2}
.big3{font-size:30px;font-weight:800;line-height:1.3;letter-spacing:-.02em}
.sub3{font-size:23px;color:var(--ink2);line-height:1.4;margin-top:2px}
.bar2{display:flex;align-items:center;gap:10px;margin-top:8px}
.bar2 .l{flex:none;width:92px;font-size:19px;font-weight:700;color:var(--ink3)}
.bar2 .b{height:36px;border-radius:9px;display:flex;align-items:center;padding-left:12px;font-size:21px;font-weight:800;color:#fff}
.b1{background:var(--pl2);color:var(--pd)!important}.b2{background:var(--p)}
.x{font-size:21px;font-weight:800;color:var(--am)}
table{border-collapse:collapse;width:100%;font-size:27px}
th{font-size:19px;color:var(--ink3);text-align:right;font-weight:700;padding:2px 8px}th:first-child{text-align:left}
td{padding:13px 8px;border-top:1px solid var(--line);text-align:right;font-weight:800;color:var(--pd)}td:first-child{text-align:left;color:var(--ink);font-weight:700}
td.dg{color:var(--p);background:var(--pll)}
.mini{background:#fff;border-radius:14px;padding:12px 16px;color:var(--ink)}
.mini .k{font-size:18px;font-weight:800;color:var(--p)}
.mini .v{font-size:24px;font-weight:800;line-height:1.35}
.col.c .lead{font-size:34px;font-weight:800;line-height:1.35;letter-spacing:-.02em}
.col.c .lead em{font-style:normal;background:rgba(255,255,255,.2);border-radius:8px;padding:0 6px}
.honest{background:var(--aml);border:1px solid var(--amb);border-radius:12px;padding:8px 16px;font-size:17px;line-height:1.4;color:var(--am);font-weight:700}
"""
BODY = """
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">01 왜 필요한가요 — 문제정의 ② 시장성 : 전국 → 대구 → 우리</div>
<h1>돌봄 수요는 전국에서 커지고, 대구는 비율이 더 높아서<br><em>기록과 판단 부담이 관리자 한 사람에게 모여요</em></h1></div>
<div class="bd" style="gap:10px;margin:12px 0 8px">
<div class="cols">
 <div class="col a">
  <div class="tag"><i>1</i><b>전국 · 수요와 지출이 커요</b></div>
  <div><div class="big3">혼자 사는 고령자 가구 2배</div>
    <div class="bar2"><span class="l">2026</span><span class="b b1" style="width:130px">247.6만</span></div>
    <div class="bar2"><span class="l">2052 전망</span><span class="b b2" style="width:250px">496.1만</span></div></div>
  <div><div class="big3">장기요양 인정자 10년 새 2배 이상</div><div class="sub3">46.8만(2015) → 123.5만(2025)<br>급여비용 약 17.7조 원 (+9.3%)</div></div>
  <div><div class="big3">2043년 수요 2.4배 이상</div><div class="sub3">요양보호사 99만 명 더 필요 (KDI 전망)</div></div>
 </div>
 <div class="sep">▶</div>
 <div class="col b">
  <div class="tag"><i>2</i><b>대구 · 비율이 더 높아요</b></div>
  <table><tr><th></th><th>전국</th><th>대구</th></tr>
   <tr><td>65세 이상</td><td>21.6%</td><td class="dg">22.5%</td></tr>
   <tr><td>이용 어르신</td><td>48.4만</td><td class="dg">3.1만</td></tr>
   <tr><td>활동가</td><td>3.6만</td><td class="dg">2,114명</td></tr>
   <tr><td>관리자</td><td>3,195명</td><td class="dg">178명</td></tr></table>
  <div class="mini"><div class="k">앞 쪽의 그 몫(15명 · 약 240명)이</div><div class="v">어르신이 늘수록 더 커져요</div></div>
  <div class="mini"><div class="k">2043년 요양보호사 1명이 맡을 인정자 (KDI)</div><div class="v">대구는 3.8명 넘는 지역에 포함</div></div>
 </div>
 <div class="sep">▶</div>
 <div class="col c">
  <div class="tag"><i>3</i><b>그래서 우리 자리는</b></div>
  <div class="lead">저희는 <em>사람의 기록과 판단</em> 부담이 가장 먼저 커진다고 봤어요</div>
  <div class="mini"><div class="k">시장은 이미 움직여요</div><div class="v">AI 안부·돌봄 공공 계약 43건<br>경기도 5개 시 방문 상담 AI 실증</div></div>
  <div class="mini"><div class="k">빈자리</div><div class="v">활동가의 방문 기록을 돕는 AI는 찾지 못했어요</div></div>
 </div>
</div>
<div class="honest">[확인 필요] 2052는 2022년 기준 추계 · 장기요양은 다른 제도 (수요의 배경) · 2043 수치는 "2023년 인정률이 이어진다"는 가정의 KDI 추산 · 고령친화산업 81.8조 원(2024, −4.0%)은 돌봄 시장이 아니라 쓰지 않았어요 △</div>
</div>
<div class="foot"><div>출처 · 독거노인종합지원센터 2026-10 · 통계청 2026 고령자통계 · 건보공단 장기요양 공시(2025) · 한의신문 2026-07-01 · KDI FOCUS 노인돌봄서비스 인력의 전망과 정책방향 (권정현, 2026-04-16) · 사업안내 4·9·76·78쪽 · 팀 조사 계약 43건</div><div class="pg">4</div></div>
</section></div>
<script>
function fit(){var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}
addEventListener('resize',fit);fit();
</script>
"""
io.open(os.path.join(D,"시장성.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>시장성</title><style>"+base+CSS+"</style></head><body>"+BODY+"</body></html>")
print("ok")
