# -*- coding: utf-8 -*-
"""달서구 나머지 17개 행정동(E-051 ~ E-240이 사는 동)의 아파트와 골목 좌표를 카카오 로컬 API로 받아
아파트_좌표_카카오.csv, 골목_좌표_카카오.csv 뒤에 덧붙여요.

- 앞의 6개 동(성당·두류1.2·두류3·감삼·죽전·장기동)은 건드리지 않아요. E-001 ~ E-050이 바뀌지 않게 하려는 거예요.
- 아파트: "대구 달서구 ○○동 아파트"로 장소 검색 → 분류에 "아파트"가 있는 것만 → 좌표로 행정동 조회.
  한 동에 8곳까지. 이름에 주공·맨션·임대가 들어간 단지를 먼저 넣어요 (오래된 단지를 먼저 고르려는 짐작이에요).
- 골목 좌표: 동마다 12곳. 그 동 아파트 근처 ±0.002도 안에 찍고 소수점 3자리로 반올림, 행정동이 맞는 것만.
- 키: 홈 폴더의 kakao_rest_key.txt (좌표받기_카카오.py와 같아요). 저장소에 올리지 않아요.
- 이미 덧붙인 동은 건너뛰어요. 다시 돌려도 같은 줄이 또 붙지 않아요.
"""
import csv, os, random, time
from 좌표받기_카카오 import key, call, HERE

NEW = ['용산1동', '용산2동', '이곡1동', '이곡2동', '신당동', '본리동', '월성1동', '월성2동', '진천동', '유천동',
       '상인1동', '상인2동', '상인3동', '도원동', '송현1동', '송현2동', '본동']
QUERY = ['용산동', '이곡동', '신당동', '본리동', '월성동', '진천동', '대천동', '유천동', '상인동', '도원동', '송현동', '본동', '월암동', '대곡동']
OLD = ['주공', '맨션', '임대']

def main():
    k = key()
    apt_fn, alley_fn = os.path.join(HERE, '아파트_좌표_카카오.csv'), os.path.join(HERE, '골목_좌표_카카오.csv')
    have = {r['행정동'] for r in csv.DictReader(open(apt_fn, encoding='utf-8-sig'))}
    todo = [d for d in NEW if d not in have]
    if not todo: print('덧붙일 동이 없어요'); return
    found, seen = {}, set()
    for q in QUERY:
        for page in (1, 2, 3):
            js = call('search/keyword.json', k, query='대구 달서구 %s 아파트' % q, page=page, size=15)
            for d in js.get('documents', []):
                nm = d.get('place_name', '')
                if '아파트' not in d.get('category_name', '') or '예정' in nm or d['id'] in seen: continue
                if '달서구' not in d.get('address_name', ''): continue
                seen.add(d['id'])
                h = [g for g in call('geo/coord2regioncode.json', k, x=d['x'], y=d['y']).get('documents', []) if g.get('region_type') == 'H']
                time.sleep(0.05)
                if not h or h[0]['region_3depth_name'] not in todo: continue
                found.setdefault(h[0]['region_3depth_name'], []).append(
                    [q, nm, d.get('road_address_name', ''), d.get('address_name', '').replace('대구 달서구 ', ''),
                     '%.6f' % float(d['y']), '%.6f' % float(d['x']), h[0]['region_3depth_name'], h[0]['code'], '장소 검색: 대구 달서구 %s 아파트' % q])
            if js.get('meta', {}).get('is_end', True): break
            time.sleep(0.1)
    rows = []
    for dong in todo:
        l = found.get(dong, []); l.sort(key=lambda r: not any(w in r[1] for w in OLD))     # 안정 정렬: 주공·맨션·임대 먼저
        rows += l[:8]; print(dong, '아파트', len(l), '곳 찾음 →', [r[1] for r in l[:8]])
    with open(apt_fn, 'a', encoding='utf-8-sig', newline='') as f: csv.writer(f).writerows(rows)
    R = random.Random(20261213); alley = []
    for dong in todo:
        base = [(float(r[4]), float(r[5])) for r in rows if r[6] == dong]; got = set(); tries = 0
        while base and len(got) < 12 and tries < 200:
            tries += 1; la, lo = R.choice(base)
            y, x = round(la + R.uniform(-.002, .002), 3), round(lo + R.uniform(-.002, .002), 3)
            if (y, x) in got: continue
            h = [g for g in call('geo/coord2regioncode.json', k, x=x, y=y).get('documents', []) if g.get('region_type') == 'H']
            time.sleep(0.05)
            if h and h[0].get('region_3depth_name') == dong: got.add((y, x)); alley.append([dong, '%.3f' % y, '%.3f' % x])
        print(dong, '골목 좌표', len(got), '곳 (시도', tries, '번)')
    with open(alley_fn, 'a', encoding='utf-8-sig', newline='') as f: csv.writer(f).writerows(alley)

if __name__ == '__main__':
    main()
