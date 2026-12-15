# -*- coding: utf-8 -*-
"""어르신이 하신 말씀을 '~다'에서 실제로 말하는 투('~해', '~해요')로 바꿔요. 만들기_240_v3.py가 불러 써요."""
import re
CHO, JUNG = 588, 28
def dec(ch): c = ord(ch) - 0xAC00; return c // CHO, c % CHO // JUNG, c % JUNG
def com(a, b, c): return chr(0xAC00 + a * CHO + b * JUNG + c)
V = {v: i for i, v in enumerate('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ')}
B_IR = set('춥덥겹갑럽렵쉽갑깝볍겁렵섭롭겁둡곱접혁귀엽무'); S_IR = {'낫', '붓', '잇', '젓', '짓'}
B_REG = set('입잡좁씹뽑접집붙굽잡')
RIEUL = {'튼': '틀', '돈': '돌', '건': '걸', '만든': '만들', '든': '들', '난': '나', '산': '살', '는': '늘', '안': '알', '존': '졸', '연': '열', '슨': '슬', '저문': '저물', '지난': '지나'}
NOUN = ('끼', '놀이터', '사이', '산더미', '의지', '일과', '전부', '정도', '필수', '말동무', '도', '나도', '혼자', '시계', '최고', '얘기', '이야기', '하나', '때', '오래', '그대로', '반짇고리', '자리', '앞치마', '별미', '재미', '솜씨', '숫자', '거', '덕분')
def join(st, ieung):                       # 줄기 + 아/어
    if st.endswith('하'): return st[:-1] + '해'
    if st == '이' : return '이야'
    a, b, c = dec(st[-1]); head = st[:-1]
    bright = b in (V['ㅏ'], V['ㅑ'], V['ㅗ'])
    if c:
        if c == 7 and st[-1] in '듣걷깨싣': return head + com(a, b, 8) + ('아' if bright else '어')
        if c == 17 and st[-1] not in B_REG: return head + com(a, b, 0) + ('와' if st[-1] in '곱돕' else '워')
        if c == 19 and st[-1] in S_IR: return head + com(a, b, 0) + ('아' if bright else '어')
        if c == 27 and st[-1] in '랗맣갛': return head + com(a, V['ㅐ'], 0)
        if c == 27 and st[-1] in '옇': return head + com(a, V['ㅖ'], 0)
        return st + ('아' if bright else '어')
    if st[-1] == '르' and st not in ('따르', '치르', '들르'):
        pa, pb, pc = dec(head[-1]); return head[:-1] + com(pa, pb, 8) + ('라' if pb in (V['ㅏ'], V['ㅗ']) else '러')
    if b == V['ㅡ']:
        pb = dec(head[-1])[1] if head and '가' <= head[-1] <= '힣' else V['ㅓ']
        return head + com(a, V['ㅏ'] if pb in (V['ㅏ'], V['ㅗ']) else V['ㅓ'], 0)
    if b in (V['ㅏ'], V['ㅓ'], V['ㅐ'], V['ㅔ'], V['ㅕ']): return st
    if b == V['ㅗ']: return head + com(a, V['ㅘ'], 0)
    if b == V['ㅜ']: return head + com(a, V['ㅝ'], 0)
    if b == V['ㅣ']: return head + com(a, V['ㅕ'], 0)
    if b == V['ㅚ']: return head + com(a, V['ㅙ'], 0)
    return st + '어'
def word(w, yo):
    """마지막 낱말 하나를 바꿔요."""
    y = '요' if yo else ''
    b = w[:-1]
    if w.endswith('다더라'): return w[:-3] + '대' + y
    SP = {'부푼다': '부풀어', '핀다': '피어', '내놓는다': '내놔', '조그맣다': '조그매', '그렇다': '그래', '이렇다': '이래', '저렇다': '저래'}
    if w in SP: return SP[w] + y
    if w == '아니다': return '아니에요' if yo else '아니야'
    if w == '보다': return '봐' + y
    if w.endswith('련다'): return w[:-2] + '려고' + y
    if re.search('(많|없|하)단다$', w): return w[:-2] + '대' + y
    if w.endswith('거다'): return w[:-1] + ('예요' if yo else '야')
    for n in NOUN:
        if w == n + '다' or len(n) > 1 and w.endswith(n + '다') and n in ('사이', '산더미', '의지', '일과', '전부', '정도', '필수', '말동무'): return n + ('예요' if yo else '야')
    if w.endswith('이다') and len(w) > 2 and dec(w[-3])[2]: return w[:-2] + ('이에요' if yo else '이야')
    c = dec(b[-1])[2]
    if c == 20 or c == 18: return b + '어' + y           # ㅆ, ㅄ 받침
    if b.endswith('는') and len(b) > 1 and dec(b[-2])[2]:
        st = b[:-1]
    elif c == 4 and not b.endswith('않'):                # ㄴ다
        x, v, _ = dec(b[-1]); st = None
        for s, r in RIEUL.items():
            if b == s or (s in ('만든', '든', '안', '연', '저문') and b.endswith(s) and len(b) - len(s) <= 1): st = b[:len(b) - len(s)] + r
        st = st or b[:-1] + com(x, v, 0)
    else: st = b
    return join(st, 0) + y
def spoken(t, yo):
    t = t.rstrip('.').rstrip()
    if not t.endswith(('다', '다더라')): return t
    i = t.rfind(' ') + 1
    return t[:i] + word(t[i:], yo)
