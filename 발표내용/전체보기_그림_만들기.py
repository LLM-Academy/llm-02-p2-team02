# -*- coding: utf-8 -*-
# 그림(PNG)을 파일 하나에 담아 위에서 아래로 늘어놓는다. 안쪽 화면(iframe)을 쓰지 않아서 어디서든 보인다.
import io, os, base64
D = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(D,"화면캡처","전체")
items=[("00_표지","1. 표지","최종 발표 · 2026-12-18"),
("0_제도소개","2. 제도 소개","활동가·관리자 호칭을 여기서 정해요"),
("1_문제정의_1쪽","3. 문제정의 ① 한 사람의 몫과 끊어진 기록",""),
("3_시장성","4. 문제정의 ② 시장성 (전국 → 대구 → 우리 자리)","장기요양 · KDI 2043 전망 포함"),
("5_서비스소개","5. 서비스 소개 + 왜 AI","해결책은 여기서 한 번만"),
("4_워크플로우_처음","6. 워크플로우 (처음)","실제 화면은 캐릭터가 움직이는 6단계예요 · html은 워크플로우/워크플로우.html"),
("5_워크플로우_끝","6. 워크플로우 (끝)","바뀐 뒤 걸리는 시간은 ○분 (아직 안 쟀어요)"),
("12_아키텍처","7. 구조와 핵심 기능 3개","기술을 고른 이유(작게) · 핵심 기능 ①②③이 어디서 일하는지"),
("6_에이전트_활동가","8. 에이전트 ① 활동가 화면","실제 데모 화면 · 12/11 예시 모드 · 어떤 AI로"),
("7_에이전트_관리자","9. 에이전트 ② 관리자 화면","실제 데모 화면 · 7가지 중 사회참여만"),
("7_경쟁사","10. 기존 서비스와 무엇이 다른가","안부드림과의 차이 포함"),
("9_검증근거","11. 검증 근거","질문 3개 · 숫자 · 아직 못 한 것"),
("10_협업과정","12. 협업 과정","역할 · 규칙 · PR 11건 · 목표 변경"),
("11_기대효과한계","13. 기대효과와 한계","기대 · 설계로 답한 문제 · 아직 못 푼 문제"),
("14_마무리","14. 마무리 · 질문","")]
parts=[]
for f,t,s in items:
    b=base64.b64encode(io.open(os.path.join(G,f+".png"),"rb").read()).decode()
    parts.append('<section><h2>%s</h2><p>%s</p><img src="data:image/png;base64,%s"></section>'%(t,s,b))
html="""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>발표 자료 전체 보기 (그림)</title>
<style>body{margin:0;background:#e9e6f0;font-family:Pretendard,"Malgun Gothic",sans-serif;color:#1d1a26}
header{padding:24px 32px 8px}header h1{margin:0;font-size:26px}header p{margin:6px 0 0;color:#6b6580;font-size:15px}
section{max-width:1200px;margin:22px auto;padding:0 20px}section h2{font-size:20px;margin:0}section p{margin:3px 0 10px;color:#6b6580;font-size:14.5px}
img{width:100%;display:block;border-radius:12px;box-shadow:0 4px 18px rgba(60,40,120,.15);background:#fff}</style></head><body>
<header><h1>발표 자료 전체 보기 (그림판)</h1><p>2026-12-15 기준 · 에이전트 장은 핵심 기능 3개가 정해진 뒤 새로 만들어요 · 초안4 나머지 장은 아직 원본 그대로예요</p></header>
"""+"\n".join(parts)+"</body></html>"
io.open(os.path.join(D,"전체보기_그림.html"),"w",encoding="utf-8").write(html)
print(len(html)//1024,"KB")
