"""Recalculate the spreadsheet with LibreOffice and check it agrees with src/lib/pricing.ts.

Run: python3 scripts/check-spreadsheet.py   (needs LibreOffice `soffice` and Node 22+)
"""
import json, os, shutil, subprocess, sys, tempfile
from openpyxl import load_workbook

SRC = 'public/downloads/software-cost-comparison.xlsx'
R = dict(name=9, free=12, billing=13, vatin=14, price=15, promo=16, promoN=17, inc=18, extra=19, addM=20, addMU=21, addY=22, one=23, missing=35, initial=37, first=38, regA=39, regM=40)
COLS = 'BCDE'

def pence(x):
    return round(float(x) * 100)

def to_plan(cells):
    """Turn spreadsheet inputs into the PlanPrice shape the web calculator uses (pounds -> pence)."""
    g = lambda k: cells.get(k)
    addons = []
    if g('addM'): addons.append(dict(name='m', amount=pence(g('addM')), per='month'))
    if g('addMU'): addons.append(dict(name='mu', amount=pence(g('addMU')), per='month', perUser=True))
    if g('addY'): addons.append(dict(name='y', amount=pence(g('addY')), per='year'))
    if g('one'): addons.append(dict(name='o', amount=pence(g('one')), per='one-off'))
    inc = g('inc')
    return dict(
        name=g('name'), free=g('free') == 'Yes', billing='annual' if g('billing') == 'Annual' else 'monthly',
        price=0 if g('free') == 'Yes' else (pence(g('price')) if g('price') not in (None, '') else None),
        pricesIncludeVat=None if not g('vatin') else g('vatin') == 'inc VAT',
        includedSeats='unlimited' if inc == 'Unlimited' else (None if inc in (None, '') else int(inc)),
        extraSeat=pence(g('extra')) if g('extra') not in (None, '') else None,
        promo=dict(price=pence(g('promo')), periods=int(g('promoN'))) if g('promo') not in (None, '') and g('promoN') else None,
        addOns=addons,
    )

SCENARIOS = [
    ('sample as shipped', 1, 'ex VAT', {}),
    ('team of 3, inc VAT, seats and add-ons', 3, 'inc VAT', {
        'B': dict(inc=1, extra=5, addM=5, addMU=1.5, addY=120, one=50),
        'C': dict(inc='Unlimited', vatin='inc VAT', price=8.4, promo=0.84),
        'D': dict(inc=2, extra=50),
        'E': dict(addY=10),
    }),
]

def recalc(path, outdir):
    subprocess.run(['soffice', '--headless', '--calc', '--convert-to', 'xlsx', '--outdir', outdir, path], check=True, capture_output=True)
    return os.path.join(outdir, os.path.basename(path))

failures = 0
with tempfile.TemporaryDirectory() as tmp:
    for title, users, show, edits in SCENARIOS:
        wb = load_workbook(SRC)
        ws = wb['Compare']
        ws['B4'] = users; ws['B5'] = show
        for col, vals in edits.items():
            for k, v in vals.items():
                ws[f'{col}{R[k]}'] = v
        src = os.path.join(tmp, 'in', 'case.xlsx'); os.makedirs(os.path.dirname(src), exist_ok=True)
        wb.save(src)
        out = recalc(src, os.path.join(tmp, 'out'))
        vals = load_workbook(out, data_only=True)['Compare']
        cases, sheet = [], []
        for col in COLS:
            cells = {k: ws[f'{col}{r}'].value for k, r in R.items()}
            cases.append(dict(plan=to_plan(cells), seats=users, vat='inc' if show == 'inc VAT' else 'ex'))
            sheet.append({k: vals[f'{col}{R[k]}'].value for k in ('missing', 'initial', 'first', 'regA', 'regM')})
        res = json.loads(subprocess.run(['node', 'scripts/pricing-cli.ts'], input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)
        print(f'\n{title}: {users} user(s), {show}')
        for col, s, r, c in zip(COLS, sheet, res, cases):
            got = [pence(s[k]) if s[k] not in (None, '') else None for k in ('initial', 'first', 'regA', 'regM')]
            want = [r['initialDue'], r['firstYear'], r['regularAnnual'], r['regularMonthly']]
            ok = got == want
            failures += not ok
            print(f"  {'OK ' if ok else 'BAD'} {col} {c['plan']['name']}: sheet {got} calc {want}{'' if r['complete'] else ' missing ' + str(r['missing'])}")
print('\nAll spreadsheet totals match the calculator.' if not failures else f'\n{failures} mismatches')
sys.exit(1 if failures else 0)
