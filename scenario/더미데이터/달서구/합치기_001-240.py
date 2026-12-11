# -*- coding: utf-8 -*-
"""_001-050.csv와 _051-240.csv를 이어 붙여 _001-240.csv 5장을 만들어요 (내용은 바꾸지 않아요).
실행: python 합치기_001-240.py
"""
import csv, os
HERE = os.path.dirname(os.path.abspath(__file__))
for name in ('어르신', '선정조사', '제공계획', '방문기록', '근거'):
    a = list(csv.reader(open(os.path.join(HERE, name + '_001-050.csv'), encoding='utf-8-sig')))
    b = list(csv.reader(open(os.path.join(HERE, name + '_051-240.csv'), encoding='utf-8-sig')))
    assert a[0] == b[0], name + ' 칸 이름이 달라요'
    with open(os.path.join(HERE, name + '_001-240.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f).writerows(a + b[1:])
    print(name, len(a) - 1, '+', len(b) - 1, '=', len(a) + len(b) - 2)
