# -*- coding: utf-8 -*-
import os, io
D=os.path.dirname(os.path.abspath(__file__))
base=io.open(os.path.join(D,"base.css"),encoding="utf-8").read()
CSS="""
body{background:#fff;margin:0}
.wrap{position:fixed;left:50%;top:50%;width:1600px;height:900px;transform-origin:0 0}
.hd h1{font-size:42px}
.top{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;flex:1;min-height:0}
.roles{display:flex;flex-direction:column;gap:8px}
.r{flex:1;display:flex;align-items:center;gap:14px;border-radius:14px;border:1px solid var(--pl2);background:var(--pll);padding:6px 16px}
.nm{flex:none;width:86px;font-size:29px;font-weight:800;color:var(--p)}
.mk{flex:1;min-width:0}
.mk .a{font-size:22px;font-weight:800;line-height:1.25}
.mk .b{font-size:19px;font-weight:700;color:var(--ink2);line-height:1.3}
.pr{flex:none;font-size:17px;font-weight:800;color:#fff;background:var(--p);border-radius:999px;padding:2px 11px;margin-left:4px;white-space:nowrap}
.rules{display:flex;flex-direction:column;gap:8px}
.ru{flex:1;border-radius:14px;border:1px solid var(--pl2);background:#fff;padding:8px 18px;display:flex;flex-direction:column;justify-content:center;gap:2px}
.ru .t{font-size:24px;font-weight:800;display:flex;align-items:center;gap:10px}
.ru .t i{font-style:normal;flex:none;width:36px;height:36px;border-radius:50%;background:var(--p);color:#fff;font-size:21px;display:flex;align-items:center;justify-content:center}
.ru .d{font-size:19.5px;font-weight:700;color:var(--ink2);line-height:1.35}
.num{display:flex;gap:10px}
.num div{flex:1;background:var(--p);color:#fff;border-radius:12px;padding:6px 12px;text-align:center}
.num b{font-size:34px;display:block;line-height:1.15}
.num span{font-size:16.5px;font-weight:700;opacity:.92}
.dec{flex:none;display:flex;align-items:center;gap:16px;border-radius:16px;background:var(--aml);border:1px solid var(--amb);padding:10px 20px}
.dec .l{flex:none;font-size:22px;font-weight:800;color:var(--am);width:170px;line-height:1.3}
.dec .bx{flex:1;background:#fff;border-radius:12px;border:1px solid var(--line);padding:8px 14px;font-size:21px;font-weight:700;line-height:1.35}
.dec .bx small{display:block;font-size:16.5px;color:var(--ink3);font-weight:700}
.dec .bx.n{border:2px solid var(--p)}
.dec .ar{font-size:34px;font-weight:800;color:var(--p)}
"""
def role(n,a,b,pr): return f'<div class="r"><div class="nm">{n}</div><div class="mk"><div class="a">{a}</div><div class="b">{b}</div></div><span class="pr">{pr}</span></div>'
R="".join([
 role("채은","관리자 화면의 AI (우선순위·연계) · 최종 발표","에이전트B 최종본 정리","PR #10"),
 role("은혜","활동가 화면의 AI · PPT","업무일지 작성 · 방문 전 알림 · 확인 요청","PR #6 #7 #9"),
 role("혜림","화면 만들기 (UI·UX)","웹 뼈대, 활동가·관리자 화면 합치기","PR #3 #11"),
 role("재훈","DB · 배포 · 인터뷰 · 검증","인터뷰 12곳 연락, 음성 메모 프로그램·자동 시험, DB","PR #2 #5"),
 role("해나","가상 데이터 · 발표 내용","팀 규칙 정리, 달서구 가상 어르신 241명","PR #4 #8")])
BODY=f"""
<div class="wrap" id="wrap"><section class="slide" style="position:relative">
<div class="hd"><div class="bar"></div><div class="eb">03 어떻게 만들었나요 — 협업 과정</div>
<h1>5명이 일을 나누고 맞췄고, <em>현장 이야기를 듣고 방향을 바꿨어요</em></h1></div>
<div class="bd" style="gap:10px;margin:10px 0 8px">
<div class="top">
 <div class="roles">{R}</div>
 <div class="rules">
  <div class="ru"><div class="t"><i>1</i>기준 문서 하나</div><div class="d">정한 것과 안 정한 것을 한 문서에 적고, "미정은 혼자 채우지 않아요"</div></div>
  <div class="ru"><div class="t"><i>2</i>5명의 AI에게 같은 규칙</div><div class="d">숫자엔 출처, 자기 역할 파일만 고치기, 남이 정할 일은 넘기기</div></div>
  <div class="ru"><div class="t"><i>3</i>각자 작업하고 합치기 요청으로 모아요</div><div class="d">main에 바로 올리지 않고 PR로 합쳐요</div></div>
  <div class="num"><div><b>PR 11건</b><span>10건 합침 · 1건 검토 중</span></div><div><b>저장 147건</b><span>12/8 이후, 전체 브랜치</span></div></div>
 </div>
</div>
<div class="dec"><div class="l">가장 큰 결정<br>인터뷰를 듣고 주 목표를 바꿨어요</div>
 <div class="bx">12/10까지<small>"작은 변화를 쌓고 비교해 전달할 방법이 없어서 위험 신호가 사고 뒤에야 보고된다"</small></div>
 <div class="ar">→</div>
 <div class="bx n">12/11부터 (인터뷰 2곳 3명의 답을 보고)<small>"보고·기록 시간을 줄이고 편하게 기록하게 한다"</small></div></div>
</div>
<div class="foot"><div>출처 · 역할 project.md 10절 (2026-12-10 팀 결정) · PR 11건과 합친 날: GitHub 저장소 PR 목록 (2026-12-15 직접 확인) · 저장 기록 147건: git 기록, 2026-12-08 이후 모든 브랜치 (직접 셈, 합치기 기록 포함) · 규칙 project.md 13절, CLAUDE.md · 목표 변경 project.md 2·8절 (2026-12-11 팀 결정)</div><div class="pg">12</div></div>
</section></div>
<script>function fit(){{var k=Math.min(innerWidth/1600,innerHeight/900);document.getElementById('wrap').style.transform='scale('+k+') translate(-50%,-50%)'}}addEventListener('resize',fit);fit();</script>
"""
io.open(os.path.join(D,"협업과정.html"),"w",encoding="utf-8").write("<!doctype html><html lang='ko'><head><meta charset='utf-8'><title>협업 과정</title><style>"+base+CSS+"</style></head><body>"+BODY+"</body></html>");print("ok")
