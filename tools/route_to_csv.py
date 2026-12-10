"""Copy the itinerary saved from the page (Supabase) into route.csv, which the Google Sheet reads."""
import csv, json, urllib.request

URL = 'https://ltkmaavbwpwhqlwicdet.supabase.co/rest/v1/route?id=eq.1&select=rows'
KEY = 'sb_publishable_kgSfSevaOLwUrc07YJ9n8A_rT7fnRND'  # public key, also in index.html
HEADER = ['סיווג', 'שם המקום', 'ימים', 'התחלה', 'סיום', 'אזור', 'קו רוחב', 'קו אורך', 'הערה', 'טווח (פתוח או פורח)', 'שיא']


def cell(v):
    # anyone using the page can write these values, so never let one start a formula
    return ('' if v is None else str(v)).lstrip('=+@\t\r\n')


req = urllib.request.Request(URL, headers={'apikey': KEY})
rows = json.load(urllib.request.urlopen(req, timeout=60))[0]['rows']
if not rows:
    raise SystemExit('no rows, route.csv left as is')
with open('route.csv', 'w', encoding='utf-8', newline='') as f:
    out = csv.writer(f, lineterminator='\n')
    out.writerow(HEADER)
    out.writerows([cell(v) for v in (list(r) + [''] * 11)[:11]] for r in rows)
