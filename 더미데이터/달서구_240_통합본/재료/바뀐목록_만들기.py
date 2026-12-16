# -*- coding: utf-8 -*-
"""v3와 통합본을 비교해 바뀐목록.xlsx를 만들어요. 실행: python 재료/바뀐목록_만들기.py"""
import csv, os, sys, runpy
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
sys.stdout.reconfigure(encoding='utf-8')
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); O = os.path.join(H, '..', '달서구_240_v3')
R = lambda d, n: list(csv.DictReader(open(os.path.join(d, n + '_001-240.csv'), encoding='utf-8-sig', newline='')))
PAIR = runpy.run_path(os.path.join(H, '재료', '바뀐_8명.py'))['PAIR']; E8 = set(PAIR) | set(PAIR.values())
wb = Workbook(); wb.remove(wb.active); N = {}
def sheet(name, head, width, rows):
    w = wb.create_sheet(name); w.append(head); N[name] = len(rows)
    for r in rows: w.append(r)
    for c, x in zip(w[1], width): c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='2F5D50'); w.column_dimensions[c.column_letter].width = x
    for r in w.iter_rows(min_row=2):
        for c in r: c.alignment = Alignment(wrap_text=True, vertical='top')
    w.freeze_panes = 'A2'; w.auto_filter.ref = w.dimensions
a, b = R(O, '선정조사'), R(H, '선정조사')
sheet('1 조사 응답', ['사례번호', '문항', '바꾸기 전', '바꾼 뒤', '바꾼 뒤 이유', '점수 전', '점수 뒤'], [10, 9, 14, 14, 50, 9, 9], [(y['사례번호'], y['문항'], x['응답'], y['응답'], y['이유'], int(x['점수']), int(y['점수'])) for x, y in zip(a, b) if (x['응답'], x['점수']) != (y['응답'], y['점수'])])
a, b = {x['사례번호']: x for x in R(O, '어르신')}, R(H, '어르신')
sheet('2 어르신 정보', ['사례번호', '칸', '바꾸기 전', '바꾼 뒤', '왜'], [10, 16, 60, 60, 22], [(y['사례번호'], c, a[y['사례번호']][c], y[c], '돌봄군이 바뀐 8명' if y['사례번호'] in E8 else '검토에서 고침' if (y['사례번호'], c) in (('E-077', '경제상태'), ('E-082', '강점및자원')) else '팀원 조사에 맞춤') for y in b for c in y if a[y['사례번호']][c] != y[c]])
F = lambda d: {(v['사례번호'], v['일자'], v['시작시간']): v for n in ('방문기록', '방문기록_기준일이후') for v in R(d, n)}
a, b = F(O), F(H); tooth = {s['사례번호'] for s in R(H, '선정조사') if s['문항'] == 'P-2' and s['응답'] != '자립'}
sheet('3 고친 기록', ['사례번호', '날짜', '방식', '메모 (전)', '메모 (뒤)', '초안 (전)', '초안 (뒤)'], [10, 12, 8, 60, 60, 40, 40], [(k[0], k[1], b[k]['방식'], a[k]['메모'], b[k]['메모'], a[k]['업무내용_초안'], b[k]['업무내용_초안']) for k in b if k[0] not in E8 and a[k] != b[k]])
sheet('4 새로 쓴 8명 기록', ['사례번호', '돌봄군', '날짜', '시작시간', '방식', '식사량', '메모', '업무내용 초안'], [10, 13, 12, 10, 8, 8, 70, 50], [(k[0], '중점돌봄군' if k[0] in PAIR else '일반돌봄군', k[1], k[2], v['방식'], v['식사량'], v['메모'], v['업무내용_초안']) for k, v in b.items() if k[0] in E8])
wb.save(os.path.join(H, '바뀐목록.xlsx')); print(N)
