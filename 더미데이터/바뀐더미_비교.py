# -*- coding: utf-8 -*-
"""해나님이 바꾼 더미데이터를 DB에 든 통합본과 비교해서, 바뀐 어르신·기록만 골라요. DB에는 쓰지 않아요.

실행 (더미데이터 폴더에서):
  python 바뀐더미_비교.py 새폴더
  python 바뀐더미_비교.py 새폴더 --기준 해나님이_고치기_전_폴더
  python 바뀐더미_비교.py 새폴더 --까지 2026-12-15     DB에 그 날짜까지 기록이 들어가 있다고 보고 계산해요

- 새폴더: 해나님이 준 CSV가 든 폴더 (예: 받은파일/2026-12-14_해나 또는 git에서 꺼낸 폴더)
- --기준: 해나님이 '무엇을 고쳤는지' 알 때 쓰는 고치기 전 판. 안 주면 통합본을 기준으로 봐요.
  해나님 판이 통합본과 처음부터 다르면 (예: 해나님 원래 판에서 고침) 꼭 기준을 줘야 해요.
  기준을 주면: 기준→새 판에서 바뀐 칸만 통합본에 옮겨요. 통합본도 그 칸을 따로 고쳐 둔 곳은 '부딪힘'으로 따로 보여요.
- 정답_, 근거_ 파일은 읽지 않아요.

결과: 바뀐더미_비교결과/<날짜_시각>/
  비교결과.md          사람이 읽는 요약
  바뀐칸.csv           바뀐 칸 하나에 한 줄 (전 값 / 새 값)
  DB고칠것.json        바뀐더미_DB반영.mjs 가 읽는 파일
  태그다시_기록번호.txt  메모가 바뀌어 태그를 다시 붙여야 하는 기록 (DB에 이미 있는 12월 방문만)
"""
import csv, glob, json, os, sys, datetime as dt
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
MAIN = os.path.join(HERE, '달서구_240_통합본')
TODAY = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).date().isoformat()
TAG_START = '2026-12-01'                      # tag:dummy 가 태그를 붙이는 범위 (12월 방문)
NOT_IN_DB = {'위도', '경도', '아파트명', '줄거리유형', '줄거리'}   # db-dummy.mjs 가 어르신 표에 넣지 않는 칸
TAG_COLS = {'식사량', '상태', '변화한점', '체크해야할점', '긴급'}    # CSV에 있지만 태그와 엮인 칸
BUNDLE = '달서구'


def stop(msg):
    print('\n[멈춤] ' + msg); sys.exit(1)


def rd(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def load(folder):
    """폴더에서 어르신·선정조사·제공계획·방문기록(기준일이후 포함)을 읽어요. 범위(001-240, 001-050 등)는 가리지 않아요."""
    if not os.path.isdir(folder): stop('폴더가 없어요: ' + folder)
    out = {}
    for name in ('어르신', '선정조사', '제공계획'):
        files = sorted(glob.glob(os.path.join(folder, name + '_*.csv')))
        out[name] = [r for f in files for r in rd(f)] if files else None
    vf = [f for f in sorted(glob.glob(os.path.join(folder, '방문기록*.csv')))]
    out['방문기록'] = [r for f in vf for r in rd(f)] if vf else None
    out['_파일'] = [os.path.basename(f) for f in sorted(glob.glob(os.path.join(folder, '*.csv')))]
    if not any(out[n] for n in ('어르신', '선정조사', '제공계획', '방문기록')): stop('CSV를 하나도 못 찾았어요: ' + folder)
    return out


def vkey(r): return (r['사례번호'], r['일자'], r.get('시작시간') or '')
def vid(k): return '더미-%s-%s-%s-%s' % (BUNDLE, k[0], k[1], k[2].replace(':', ''))


def index(rows, key):
    d = {}
    for r in rows or []:
        k = key(r)
        if k in d: stop('같은 열쇠가 두 번 있어요: %s' % (k,))
        d[k] = r
    return d


def plans_by_elder(rows):
    d = {}
    for r in rows or []: d.setdefault(r['사례번호'], []).append(r)
    return d


def main():
    args = sys.argv[1:]
    if not args or args[0].startswith('--'): stop('새 폴더를 알려 주세요. 예: python 바뀐더미_비교.py 받은파일/해나_1214')
    global TODAY
    if '--까지' in args: TODAY = args[args.index('--까지') + 1]     # db-dummy 를 --까지 로 돌렸으면 같은 날짜를 줘요
    new_dir = os.path.abspath(args[0])
    base_dir = os.path.abspath(args[args.index('--기준') + 1]) if '--기준' in args else MAIN
    M, N = load(MAIN), load(new_dir)
    B = M if base_dir == MAIN else load(base_dir)
    cases = sorted({r['사례번호'] for n in ('어르신', '선정조사', '제공계획', '방문기록') for r in (N[n] or [])})
    if not cases: stop('새 폴더에 사례번호가 없어요.')
    known = {r['사례번호'] for r in M['어르신']}
    unknown = [c for c in cases if c not in known]

    changes = []        # 바뀐칸.csv 한 줄씩
    plan = {'만든시각': dt.datetime.now().isoformat(timespec='seconds'), '새폴더': new_dir, '기준폴더': base_dir,
            '어르신': [], '어르신_더함': [], '선정조사': [], '선정조사_더함': [], '제공계획': [], '방문기록_고침': [], '방문기록_더함': [], '방문기록_없어짐': []}
    clash = []          # 통합본도 따로 고친 칸

    def diff_cols(kind, key, b, n, m, skip=()):
        """b(기준)→n(새) 에서 바뀐 칸 중, 통합본 m 에 옮길 것을 돌려줘요."""
        out = {}
        for col, nv in n.items():
            if col in skip or col not in b: continue
            bv = b.get(col) or ''; nv = nv or ''
            if bv == nv: continue
            mv = (m.get(col) or '') if m else ''
            if m is not None and mv == nv: continue          # 통합본이 이미 같은 값
            if m is not None and mv != bv:
                clash.append((kind, key, col, bv, nv, mv)); continue
            out[col] = nv
            changes.append({'표': kind, '열쇠': key, '칸': col, '전': mv if m is not None else bv, '새': nv,
                            'DB에없는칸': '예' if col in NOT_IN_DB else ''})
        return out

    # ---- 어르신 ----
    if N['어르신']:
        bE, mE = index(B['어르신'], lambda r: r['사례번호']), index(M['어르신'], lambda r: r['사례번호'])
        newcols = [c for c in N['어르신'][0] if c not in M['어르신'][0]]
        for r in N['어르신']:
            k = r['사례번호']
            if k not in bE:
                if k not in mE:
                    plan['어르신_더함'].append(r)
                    changes.append({'표': '어르신', '열쇠': k, '칸': '(새 어르신)', '전': '', '새': r.get('가명') or '', 'DB에없는칸': ''})
                continue
            d = diff_cols('어르신', k, bE[k], r, mE.get(k))
            if d: plan['어르신'].append({'사례번호': k, '전': {c: mE[k].get(c) for c in d}, '새': d})   # DB에 없는 칸은 반영 스크립트가 걸러요
    else: newcols = []

    # ---- 선정조사 ----
    if N['선정조사']:
        f = lambda r: (r['사례번호'], r['문항'])
        bS, mS = index(B['선정조사'], f), index(M['선정조사'], f)
        for r in N['선정조사']:
            k = f(r)
            if k not in bS:
                if k not in mS: plan['선정조사_더함'].append(r)
                continue
            d = diff_cols('선정조사', '%s %s' % k, bS[k], r, mS.get(k))
            if d: plan['선정조사'].append({'사례번호': k[0], '문항': k[1], '전': {c: mS[k].get(c) for c in d}, '새': d})

    # ---- 제공계획: 계획번호가 순서로 붙어서 (더미-달서구-E-001-3) 어르신별로 순서대로 맞춰 봐요 ----
    if N['제공계획']:
        bP, mP, nP = plans_by_elder(B['제공계획']), plans_by_elder(M['제공계획']), plans_by_elder(N['제공계획'])
        for k, rows in nP.items():
            b, m = bP.get(k, []), mP.get(k, [])
            if len(b) != len(rows) or len(m) != len(b):
                plan['제공계획'].append({'사례번호': k, '줄수': {'통합본': len(m), '기준': len(b), '새': len(rows)}, '통째로': rows})
                changes.append({'표': '제공계획', '열쇠': k, '칸': '(줄 수가 바뀜)', '전': str(len(m)), '새': str(len(rows)), 'DB에없는칸': ''})
                continue
            for i, (bb, nn, mm) in enumerate(zip(b, rows, m), 1):
                d = diff_cols('제공계획', '%s #%d' % (k, i), bb, nn, mm)
                if d: plan['제공계획'].append({'계획번호': '더미-%s-%s-%d' % (BUNDLE, k, i), '사례번호': k, '전': {c: mm.get(c) for c in d}, '새': d})

    # ---- 방문기록 (기준일이후 포함) ----
    retag = []
    if N['방문기록']:
        bV, mV, nV = index(B['방문기록'], vkey), index(M['방문기록'], vkey), index(N['방문기록'], vkey)
        scope = set(cases)
        for k, r in nV.items():
            in_db = k[1] <= TODAY
            if k not in bV:
                plan['방문기록_더함'].append({'기록번호': vid(k), '지금_DB에_넣을때': in_db, '줄': r})
                changes.append({'표': '방문기록', '열쇠': vid(k), '칸': '(새 기록)', '전': '', '새': (r.get('메모') or '')[:80], 'DB에없는칸': ''})
                continue
            d = diff_cols('방문기록', vid(k), bV[k], r, mV.get(k))
            if not d: continue
            memo = '메모' in d
            item = {'기록번호': vid(k), '사례번호': k[0], '일자': k[1], '방식': r.get('방식'), 'DB에_있음': in_db,
                    '메모바뀜': memo, '전': {c: (mV.get(k) or {}).get(c) for c in d}, '새': d}
            plan['방문기록_고침'].append(item)
            if memo and in_db and k[1] >= TAG_START and r.get('방식') == '방문': retag.append(vid(k))
        for k in bV:
            if k[0] in scope and k not in nV:
                plan['방문기록_없어짐'].append({'기록번호': vid(k), '사례번호': k[0], 'DB에_있음': k[1] <= TODAY})
                changes.append({'표': '방문기록', '열쇠': vid(k), '칸': '(없어진 기록)', '전': (bV[k].get('메모') or '')[:80], '새': '', 'DB에없는칸': ''})

    # ---- 너무 많이 다르면 기준이 틀린 것 ----
    total_v = len(N['방문기록'] or [])
    moved = len(plan['방문기록_고침']) + len(plan['방문기록_더함']) + len(plan['방문기록_없어짐'])
    warn = []
    plan['기준의심'] = bool(total_v and moved > total_v * 0.3)
    if plan['기준의심']:
        warn.append('방문기록 %d건 중 %d건이 달라요. 해나님이 통합본이 아닌 다른 판에서 고쳤을 수 있어요. --기준 에 고치기 전 판을 주고 다시 돌려 보세요.' % (total_v, moved))
    if unknown: warn.append('통합본에 없는 새 사례번호 (새 어르신으로 더해요): ' + ', '.join(unknown[:20]))
    if newcols: warn.append('통합본에 없는 새 칸(무시함): ' + ', '.join(newcols))
    if clash: warn.append('통합본에서도 따로 고친 칸 %d개는 옮기지 않았어요. 아래 "부딪힘"을 보고 정해 주세요.' % len(clash))

    # ---- 쓰기 ----
    out = os.path.join(HERE, '바뀐더미_비교결과', dt.datetime.now().strftime('%Y-%m-%d_%H%M%S'))
    os.makedirs(out, exist_ok=True)
    plan['태그다시'] = retag; plan['경고'] = warn
    with open(os.path.join(out, 'DB고칠것.json'), 'w', encoding='utf-8') as f: json.dump(plan, f, ensure_ascii=False, indent=1)
    with open(os.path.join(out, '바뀐칸.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, ['표', '열쇠', '칸', '전', '새', 'DB에없는칸']); w.writeheader(); w.writerows(changes)
    with open(os.path.join(out, '태그다시_기록번호.txt'), 'w', encoding='utf-8') as f: f.write('\n'.join(retag) + ('\n' if retag else ''))

    fix = plan['방문기록_고침']; in_db = [x for x in fix if x['DB에_있음']]
    add_db = [x for x in plan['방문기록_더함'] if x['지금_DB에_넣을때']]
    gone_db = [x for x in plan['방문기록_없어짐'] if x['DB에_있음']]
    elders = sorted({x['사례번호'] for x in plan['어르신'] + plan['선정조사'] + plan['제공계획'] + fix + plan['어르신_더함']} | {x['줄']['사례번호'] for x in plan['방문기록_더함']} | {x['기록번호'][len('더미-' + BUNDLE + '-'):][:5] for x in plan['방문기록_없어짐']})
    L = ['# 바뀐 더미데이터 비교 (%s)' % plan['만든시각'], '',
         '- 새 폴더: `%s`' % new_dir, '- 기준: `%s`' % base_dir, '- 받은 파일: ' + ', '.join(N['_파일']),
         '- %s까지의 기록이 DB에 있다고 보고 계산했어요. 그 뒤 날짜는 `npm run db:dummy`가 날마다 새 값으로 넣어요.' % TODAY, '',
         '## 한눈에', '', '| 무엇 | 바뀐 수 | 그중 DB에 고칠 것 |', '|---|---|---|',
         '| 새 어르신 | %d명 | %d명 (조사 %d문항 같이) |' % (len(plan['어르신_더함']), len(plan['어르신_더함']), len(plan['선정조사_더함'])),
         '| 어르신 정보 | %d명 | %d명 |' % (len(plan['어르신']), len([x for x in plan['어르신'] if set(x['새']) - NOT_IN_DB])),
         '| 선정조사 | %d문항 | %d문항 |' % (len(plan['선정조사']), len(plan['선정조사'])),
         '| 제공계획 | %d줄 | %d줄 |' % (len(plan['제공계획']), len(plan['제공계획'])),
         '| 방문기록 고침 | %d건 | %d건 (그중 메모 바뀜 %d) |' % (len(fix), len(in_db), sum(x['메모바뀜'] for x in in_db)),
         '| 방문기록 새로 생김 | %d건 | %d건 |' % (len(plan['방문기록_더함']), len(add_db)),
         '| 방문기록 없어짐 | %d건 | %d건 (반영 때 --기록지우기 를 붙여야 지워요) |' % (len(plan['방문기록_없어짐']), len(gone_db)),
         '| **태그 다시 붙일 기록** | | **%d건** |' % len(retag), '',
         '바뀐 어르신: ' + (', '.join(elders) if elders else '없음'), '']
    if warn: L += ['## 먼저 볼 것', ''] + ['- ' + x for x in warn] + ['']
    if clash:
        L += ['## 부딪힘 (통합본도 따로 고친 칸, 옮기지 않음)', '', '| 표 | 열쇠 | 칸 | 기준 | 해나님 새 값 | 통합본 |', '|---|---|---|---|---|---|']
        L += ['| %s | %s | %s | %s | %s | %s |' % (a, b, c, s(d), s(e), s(g)) for a, b, c, d, e, g in clash[:50]] + ['']
    L += ['## 바뀐 칸 (앞 60개, 다 보려면 바뀐칸.csv)', '', '| 표 | 열쇠 | 칸 | 전 | 새 |', '|---|---|---|---|---|']
    L += ['| %s | %s | %s | %s | %s |' % (c['표'], c['열쇠'], c['칸'] + (' (DB에 없는 칸)' if c['DB에없는칸'] else ''), *around(c['전'], c['새'])) for c in changes[:60]]
    L += ['', '## 다음', '', '1. 위 표를 재훈님이 보고 허락하면',
          '2. `node --env-file=음성_에이전트/.env.local 더미데이터/바뀐더미_DB반영.mjs 더미데이터/바뀐더미_비교결과/<이 폴더>` 로 먼저 미리보기 (DB에 안 써요)',
          '3. 괜찮으면 같은 명령 뒤에 `--쓰기`',
          '4. 메모가 바뀐 기록은 반영 때 태그가 비워져요. 그다음 `음성_에이전트`에서 `npm run tag:dummy`로 다시 붙여요 (태그 없는 것만 해요)']
    with open(os.path.join(out, '비교결과.md'), 'w', encoding='utf-8') as f: f.write('\n'.join(L) + '\n')

    if '--새통합본' in args: write_main(plan, args[args.index('--새통합본') + 1])
    print('[됨] ' + out)
    print('  어르신 %d명 · 선정조사 %d · 제공계획 %d · 기록 고침 %d(DB %d) · 새 기록 %d(DB %d) · 없어진 기록 %d(DB %d) · 태그 다시 %d'
          % (len(plan['어르신']), len(plan['선정조사']), len(plan['제공계획']), len(fix), len(in_db),
             len(plan['방문기록_더함']), len(add_db), len(plan['방문기록_없어짐']), len(gone_db), len(retag)))
    for x in warn: print('  [주의] ' + x)


def write_main(plan, name):
    """통합본을 복사해 바뀐 것을 넣은 새 폴더를 만들어요 (예: 달서구_240_통합본_v2). 뒤 날짜 기록을 db:dummy -- --폴더 로 넣을 때 써요.
    통합본은 그대로 두고, 이미 있는 폴더에는 쓰지 않아요. 없어진 기록은 새 폴더에서도 빼요."""
    import shutil
    dst = os.path.join(HERE, name)
    if os.path.exists(dst): stop('이미 있는 폴더예요: ' + dst)
    shutil.copytree(MAIN, dst, ignore=shutil.ignore_patterns('팀원자료', '재료', '*.py', '*.xlsx', '*.md'))
    def edit(fname, fn):
        p = os.path.join(dst, fname)
        with open(p, encoding='utf-8-sig', newline='') as f: rd_ = csv.DictReader(f); head = rd_.fieldnames; rows = list(rd_)
        rows = fn(rows, head)
        with open(p, 'w', encoding='utf-8-sig', newline='') as f: w = csv.DictWriter(f, head); w.writeheader(); w.writerows(rows)
    E = {x['사례번호']: x['새'] for x in plan['어르신']}
    def fe(rows, head):
        for r in rows: r.update({k: v for k, v in E.get(r['사례번호'], {}).items() if k in head})
        return sorted(rows + [{h: n.get(h, '') for h in head} for n in plan['어르신_더함']], key=lambda r: r['사례번호'])
    S = {(x['사례번호'], x['문항']): x['새'] for x in plan['선정조사']}
    def fs(rows, head):
        for r in rows: r.update(S.get((r['사례번호'], r['문항']), {}))
        return sorted(rows + [{h: n.get(h, '') for h in head} for n in plan['선정조사_더함']], key=lambda r: r['사례번호'])   # 같은 사람 안 문항 순서는 그대로
    def fp(rows, head):
        whole = {x['사례번호']: x['통째로'] for x in plan['제공계획'] if x.get('통째로')}
        cell = {x['계획번호']: x['새'] for x in plan['제공계획'] if not x.get('통째로')}
        out, n = [], {}
        for r in rows:
            k = r['사례번호']
            if k in whole:
                if k not in n: out += [{h: w.get(h, '') for h in head} for w in whole[k]]; n[k] = 0
                continue
            n[k] = n.get(k, 0) + 1; r.update(cell.get('더미-%s-%s-%d' % (BUNDLE, k, n[k]), {})); out.append(r)
        for k, w in whole.items():
            if k not in n: out += [{h: x.get(h, '') for h in head} for x in w]      # 새 어르신의 계획
        return sorted(out, key=lambda r: r['사례번호'])
    V = {x['기록번호']: x['새'] for x in plan['방문기록_고침']}; gone = {x['기록번호'] for x in plan['방문기록_없어짐']}
    def fv(late):
        def f(rows, head):
            rows = [r for r in rows if vid(vkey(r)) not in gone]
            for r in rows: r.update({k: v for k, v in V.get(vid(vkey(r)), {}).items() if k in head})
            have = {vid(vkey(r)) for r in rows}
            for x in plan['방문기록_더함']:
                r = x['줄']
                if (r['일자'] > '2026-12-15') == late and x['기록번호'] not in have: rows.append({h: r.get(h, '') for h in head})
            return sorted(rows, key=lambda r: (r['사례번호'], r['일자'], r.get('시작시간') or ''))
        return f
    edit('어르신_001-240.csv', fe); edit('선정조사_001-240.csv', fs); edit('제공계획_001-240.csv', fp)
    edit('방문기록_001-240.csv', fv(False)); edit('방문기록_기준일이후_001-240.csv', fv(True))
    print('[됨] 새 통합본: ' + dst + '  (정답_·근거_는 옛 값 그대로예요. 해나님 판에 새 정답이 있으면 따로 바꿔 주세요)')


def around(a, b, n=45):
    """긴 글은 처음 달라진 곳 앞뒤만 보여 줘요."""
    a, b = a or '', b or ''
    if len(a) <= n and len(b) <= n: return s(a), s(b)
    i = next((j for j, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    st = max(0, i - 15)
    cut = lambda v: ('…' if st else '') + s(v[st:], n)
    return cut(a), cut(b)


def s(v, n=60):
    v = (v or '').replace('\n', ' ').replace('|', '/')
    return v if len(v) <= n else v[:n] + '…'


if __name__ == '__main__':
    main()
