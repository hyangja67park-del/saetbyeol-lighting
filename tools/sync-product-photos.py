#!/usr/bin/env python3
"""샛별조명 상품 DB(구글 시트) → 홈페이지 상품 사진 동기화.

시트에서 '주문 가능 여부'가 '주문 가능'이고 사진 링크가 있는 상품만 골라
대표 사진을 내려받아 saetbyeol-photos/db/ 에 webp로 저장하고,
saetbyeol-assets/product-photos.json 에 파일ID → 경로 목록을 기록합니다.

홈페이지는 이 JSON을 읽어 사진을 자기 사이트에서 바로 내려줍니다.
(구글 드라이브 썸네일 주소는 빠르게 여러 장을 받으면 429로 막히기 때문에,
 내려받은 사진을 사이트에 두고 못 받은 것만 드라이브 주소로 대신합니다.)

사용법:  python3 tools/sync-product-photos.py [--force]
"""
import csv
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta

from PIL import Image

SHEET_ID = '1mWqyYMr-lxDnEUuuYr2I1wbhVv4P-0rykymbi8C2X7g'
SHEET_NAME = '상품 DB'
CSV_URL = ('https://docs.google.com/spreadsheets/d/' + SHEET_ID +
           '/gviz/tq?tqx=out:csv&sheet=' + urllib.parse.quote(SHEET_NAME))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO_DIR = os.path.join(ROOT, 'saetbyeol-photos', 'db')
MANIFEST = os.path.join(ROOT, 'saetbyeol-assets', 'product-photos.json')
KST = timezone(timedelta(hours=9))
MAX_SIDE = 1000


def fetch(url, tries=4, wait=2.0):
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (saetbyeol-photos-sync)'})
        try:
            with urllib.request.urlopen(req, timeout=40) as response:
                return response.read(), response.headers.get('Content-Type', '')
        except urllib.error.HTTPError as error:
            last = error
            if error.code in (429, 500, 502, 503, 504):
                time.sleep(wait * (attempt + 1))
                continue
            raise
        except Exception as error:  # noqa: BLE001 - 네트워크 오류는 재시도
            last = error
            time.sleep(wait * (attempt + 1))
    raise RuntimeError('내려받기 실패: ' + url + ' / ' + str(last))


def drive_file_id(value):
    text = str(value or '').strip()
    for pattern in (r'/file/d/([A-Za-z0-9_-]{20,})', r'[?&]id=([A-Za-z0-9_-]{20,})', r'^([A-Za-z0-9_-]{25,})$'):
        found = re.search(pattern, text)
        if found:
            return found.group(1)
    return ''


def scan(value):
    return re.sub(r'\s+', '', str(value or '')).lower()


def rows_from_sheet():
    body, _ = fetch(CSV_URL)
    rows = list(csv.reader(io.StringIO(body.decode('utf-8-sig'))))
    header_at = next((i for i, row in enumerate(rows)
                      if any(scan(cell) == '상품번호' for cell in row)), -1)
    if header_at < 0:
        raise RuntimeError('시트에서 상품번호 머리글을 찾지 못했습니다.')
    header = [scan(cell) for cell in rows[header_at]]

    def column(*names):
        for name in names:
            key = scan(name)
            if key in header:
                return header.index(key)
            near = [(len(cell), at) for at, cell in enumerate(header)
                    if key in cell and len(cell) <= len(key) + 12]
            if near:
                return min(near)[1]
        return -1

    number_at = column('상품번호')
    name_at = column('상품명')
    category_at = column('카테고리')
    price_at = column('판매가격')
    order_at = column('주문가능여부')
    picks = [column('대표이미지링크'), column('실물원본url'), column('보조이미지링크'),
             column('공간연출이미지링크'), column('사진링크')]
    picks = [at for at in picks if at >= 0]
    products, seen = [], set()
    for row in rows[header_at + 1:]:
        if scan(row[order_at] if order_at < len(row) else '') != '주문가능':
            continue
        number = (row[number_at] if number_at < len(row) else '').strip()
        name = (row[name_at] if name_at < len(row) else '').strip()
        if not number or not name or scan(number) in seen:
            continue
        file_id = ''
        for at in picks:
            file_id = drive_file_id(row[at] if at < len(row) else '')
            if file_id:
                break
        if not file_id:
            continue
        seen.add(scan(number))
        products.append({
            'id': number,
            'name': name,
            'category': (row[category_at] if 0 <= category_at < len(row) else '').strip(),
            'price': scan(row[price_at]) if 0 <= price_at < len(row) else '',
            'fileId': file_id,
        })
    return products


def save_photo(file_id):
    target = os.path.join(PHOTO_DIR, file_id + '.webp')
    if os.path.exists(target) and os.path.getsize(target) > 2000:
        return target, False
    body, kind = fetch('https://lh3.googleusercontent.com/d/' + file_id + '=w1600')
    if not kind.startswith('image/'):
        raise RuntimeError('사진이 아닙니다(' + kind + '): ' + file_id)
    image = Image.open(io.BytesIO(body)).convert('RGB')
    if max(image.size) > MAX_SIDE:
        ratio = MAX_SIDE / max(image.size)
        image = image.resize((max(1, round(image.width * ratio)), max(1, round(image.height * ratio))), Image.LANCZOS)
    image.save(target, 'WEBP', quality=82, method=6)
    return target, True


def main():
    force = '--force' in sys.argv
    os.makedirs(PHOTO_DIR, exist_ok=True)
    products = rows_from_sheet()
    print('주문 가능 + 사진 있는 상품:', len(products))
    photos, failed = {}, []
    for index, product in enumerate(products, 1):
        file_id = product['fileId']
        if force:
            target = os.path.join(PHOTO_DIR, file_id + '.webp')
            if os.path.exists(target):
                os.remove(target)
        try:
            path, downloaded = save_photo(file_id)
            photos[file_id] = os.path.relpath(path, ROOT).replace(os.sep, '/')
            print(('  + ' if downloaded else '  = ') + product['id'] + ' ' + product['name'])
            if downloaded:
                time.sleep(1.2)  # 드라이브가 한꺼번에 여러 장을 막지 않도록 천천히
        except Exception as error:  # noqa: BLE001 - 한 장 실패해도 나머지는 계속
            failed.append((product['id'], product['name'], str(error)))
            print('  ! ' + product['id'] + ' ' + str(error))
    manifest = {
        'updated': datetime.now(KST).strftime('%Y-%m-%d %H:%M'),
        'sheetId': SHEET_ID,
        'products': {product['id']: {'name': product['name'], 'fileId': product['fileId']} for product in products},
        'photos': photos,
    }
    with open(MANIFEST, 'w', encoding='utf-8') as handle:
        json.dump(manifest, handle, ensure_ascii=False, indent=1, sort_keys=True)
        handle.write('\n')
    print('사진', len(photos), '개 / 실패', len(failed), '개 →', os.path.relpath(MANIFEST, ROOT))
    for row in failed:
        print('  실패:', row)
    return 0


if __name__ == '__main__':
    sys.exit(main())
