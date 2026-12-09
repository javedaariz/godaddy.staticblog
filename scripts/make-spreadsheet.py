"""Build public/downloads/software-cost-comparison.xlsx.

Run:  python3 scripts/make-spreadsheet.py
The formulas mirror src/lib/pricing.ts (prices per billing period, promo on the base
price only, included users never charged twice, VAT converted per unit price and
rounded to the penny). scripts/check-spreadsheet.mjs recalculates the file with
LibreOffice and checks the sample totals against the calculator.
"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.utils import get_column_letter

OUT = 'public/downloads/software-cost-comparison.xlsx'
wb = Workbook()
ws = wb.active
ws.title = 'Compare'

INPUT = PatternFill('solid', fgColor='FFF7E0')
CALC = PatternFill('solid', fgColor='EEF6F3')
HEAD = PatternFill('solid', fgColor='1F7A66')
bold = Font(bold=True)
thin = Side(style='thin', color='DDDDDD')
box = Border(top=thin, bottom=thin, left=thin, right=thin)
money = '"£"#,##0.00'

ws['A1'] = 'Software cost comparison: 12 months'
ws['A1'].font = Font(bold=True, size=14)
ws['A2'] = 'Yellow cells are inputs. Green cells are calculated. Estimates only: check each provider\'s terms. From suggestionsblog.co.uk/tools/software-cost-calculator/'
ws['A2'].font = Font(italic=True, color='555555')

ws['A4'] = 'Users who need access'; ws['B4'] = 1
ws['A5'] = 'Show results'; ws['B5'] = 'ex VAT'
ws['A6'] = 'VAT rate'; ws['B6'] = 0.2; ws['B6'].number_format = '0%'
for c in ('B4', 'B5', 'B6'):
    ws[c].fill = INPUT; ws[c].border = box
for r in (4, 5, 6):
    ws.cell(r, 1).font = bold

PLANS = ['B', 'C', 'D', 'E']
rows = [
    # key, label, kind
    ('name', 'Plan name', 'in'),
    ('source', 'Pricing source (URL)', 'in'),
    ('checked', 'Date checked', 'in'),
    ('free', 'Genuinely free plan? (Yes/No)', 'in'),
    ('billing', 'Billing (Monthly/Annual)', 'in'),
    ('vatin', 'Prices entered (ex VAT/inc VAT)', 'in'),
    ('price', 'Regular price per billing period (£)', 'in'),
    ('promo', 'Introductory price per billing period (£, optional)', 'in'),
    ('promoN', 'Offer lasts (billing periods: months or years)', 'in'),
    ('inc', 'Users included (number or Unlimited)', 'in'),
    ('extra', 'Each extra user, per billing period (£)', 'in'),
    ('addM', 'Add-on per month, flat (£)', 'in'),
    ('addMU', 'Add-on per month, per user (£)', 'in'),
    ('addY', 'Add-on per year, flat (£)', 'in'),
    ('one', 'One-off charges (£)', 'in'),
    (None, '', 'gap'),
    ('periods', 'Billing periods in year 1', 'calc'),
    ('factor', 'VAT conversion factor', 'calc'),
    ('pn', 'Offer periods counted in year 1', 'calc'),
    ('xu', 'Extra users charged', 'calc'),
    ('vp', 'Regular price, shown basis', 'calc'),
    ('vpr', 'Introductory price, shown basis', 'calc'),
    ('vx', 'Extra user price, shown basis', 'calc'),
    ('vam', 'Monthly add-ons for all users, shown basis', 'calc'),
    ('vay', 'Yearly add-on, shown basis', 'calc'),
    ('vone', 'One-off charges, shown basis', 'calc'),
    ('missing', 'Missing details', 'calc'),
    (None, '', 'gap'),
    ('initial', 'Due today', 'out'),
    ('first', 'First-year total', 'out'),
    ('regA', 'Regular cost per year after the offer', 'out'),
    ('regM', 'Regular monthly equivalent after the offer', 'out'),
    ('diff', 'First-year difference vs cheapest', 'out'),
]
R = {}
r0 = 8
ws.cell(r0, 1, 'Item').font = Font(bold=True, color='FFFFFF')
ws.cell(r0, 1).fill = HEAD
for i, col in enumerate(PLANS):
    c = ws[f'{col}{r0}']; c.value = f'Plan {chr(65 + i)}'; c.font = Font(bold=True, color='FFFFFF'); c.fill = HEAD
row = r0 + 1
for key, label, kind in rows:
    if kind == 'gap':
        row += 1; continue
    R[key] = row
    ws.cell(row, 1, label).font = bold if kind == 'out' else Font()
    row += 1

def f(key, col):
    return f'{col}{R[key]}'

for col in PLANS:
    g = lambda k: f(k, col)
    U, SHOW, VAT = '$B$4', '$B$5', '$B$6'
    ws[g('periods')] = f'=IF({g("billing")}="Annual",1,12)'
    ws[g('factor')] = f'=IF({g("vatin")}={SHOW},1,IF({SHOW}="inc VAT",1+{VAT},1/(1+{VAT})))'
    ws[g('pn')] = f'=IF(OR({g("promo")}="",{g("free")}="Yes"),0,MIN(N({g("promoN")}),{g("periods")}))'
    ws[g('xu')] = f'=IF({g("inc")}="Unlimited",0,IF({g("inc")}="",0,MAX(0,{U}-{g("inc")})))'
    ws[g('vp')] = f'=IF({g("free")}="Yes",0,ROUND(N({g("price")})*{g("factor")},2))'
    ws[g('vpr')] = f'=ROUND(N({g("promo")})*{g("factor")},2)'
    ws[g('vx')] = f'=ROUND(N({g("extra")})*{g("factor")},2)'
    ws[g('vam')] = f'=ROUND(N({g("addM")})*{g("factor")},2)+ROUND(N({g("addMU")})*{g("factor")},2)*{U}'
    ws[g('vay')] = f'=ROUND(N({g("addY")})*{g("factor")},2)'
    ws[g('vone')] = f'=ROUND(N({g("one")})*{g("factor")},2)'
    ws[g('missing')] = (
        f'=IF({g("name")}="","",TRIM('
        f'IF(AND({g("free")}<>"Yes",{g("price")}=""),"price; ","")'
        f'&IF(AND({g("free")}<>"Yes",{g("vatin")}=""),"VAT basis; ","")'
        f'&IF(AND({g("inc")}="",{U}>1),"users included; ","")'
        f'&IF(AND({g("xu")}>0,{g("extra")}=""),"extra user price; ","")))'
    )
    ok = f'AND({g("name")}<>"",{g("missing")}="")'
    ws[g('initial')] = f'=IF({ok},IF({g("pn")}>0,{g("vpr")},{g("vp")})+{g("xu")}*{g("vx")}+IF({g("billing")}="Annual",12,1)*{g("vam")}+{g("vay")}+{g("vone")},"")'
    ws[g('first')] = f'=IF({ok},{g("vpr")}*{g("pn")}+{g("vp")}*({g("periods")}-{g("pn")})+{g("xu")}*{g("vx")}*{g("periods")}+{g("vam")}*12+{g("vay")}+{g("vone")},"")'
    ws[g('regA')] = f'=IF({ok},{g("vp")}*{g("periods")}+{g("xu")}*{g("vx")}*{g("periods")}+{g("vam")}*12+{g("vay")},"")'
    ws[g('regM')] = f'=IF({ok},ROUND({g("regA")}/12,2),"")'
    first_range = f'$B${R["first"]}:$E${R["first"]}'
    ws[g('diff')] = f'=IF({g("first")}="","",{g("first")}-MIN({first_range}))'
    for k, _, kind in rows:
        if not k: continue
        c = ws[g(k)]
        c.border = box
        c.fill = INPUT if kind == 'in' else CALC
        if k in ('price', 'promo', 'extra', 'addM', 'addMU', 'addY', 'one', 'vp', 'vpr', 'vx', 'vam', 'vay', 'vone', 'initial', 'first', 'regA', 'regM', 'diff'):
            c.number_format = money
        if kind == 'out':
            c.font = bold

# Sample comparison (matches tests in scripts/check-spreadsheet.mjs)
sample = {
    'B': dict(name='FreeAgent Sole trader, monthly', source='https://www.freeagent.com/pricing/', checked='2026-12-09', free='No', billing='Monthly', vatin='ex VAT', price=19, promo=9.5, promoN=6),
    'C': dict(name='Xero Simple', source='https://www.xero.com/uk/pricing-plans/simple-business/', checked='2026-12-09', free='No', billing='Monthly', vatin='ex VAT', price=7, promo=0.7, promoN=6),
    'D': dict(name='FreeAgent Sole trader, annual', source='https://www.freeagent.com/pricing/', checked='2026-12-09', free='No', billing='Annual', vatin='ex VAT', price=190, promo=95, promoN=1),
    'E': dict(name='Clear Books Sole Trader Free', source='https://www.clearbooks.co.uk/pricing/', checked='2026-12-09', free='Yes', billing='Monthly', vatin='ex VAT'),
}
for col, vals in sample.items():
    for k, v in vals.items():
        ws[f'{col}{R[k]}'] = v

dv1 = DataValidation(type='list', formula1='"Monthly,Annual"', allow_blank=True)
dv2 = DataValidation(type='list', formula1='"ex VAT,inc VAT"', allow_blank=True)
dv3 = DataValidation(type='list', formula1='"Yes,No"', allow_blank=True)
for dv in (dv1, dv2, dv3): ws.add_data_validation(dv)
dv2.add('B5')
for col in PLANS:
    dv1.add(f'{col}{R["billing"]}'); dv2.add(f'{col}{R["vatin"]}'); dv3.add(f'{col}{R["free"]}')

red = PatternFill('solid', fgColor='FDE2E1')
ws.conditional_formatting.add(f'B{R["missing"]}:E{R["missing"]}', FormulaRule(formula=[f'LEN(B{R["missing"]})>0'], fill=red))

ws.column_dimensions['A'].width = 52
for col in PLANS:
    ws.column_dimensions[col].width = 30
for rr in range(1, row + 1):
    ws.cell(rr, 1).alignment = Alignment(wrap_text=True, vertical='top')
ws.freeze_panes = 'B9'

h = wb.create_sheet('How to use')
notes = [
    'How to use this spreadsheet',
    '',
    '1. Set the number of users and whether you want results with or without VAT (cells B4 and B5 on the Compare sheet).',
    '2. For each plan, fill in the yellow cells. Prices are per billing period: monthly price for monthly plans, yearly price for annual plans.',
    '3. Introductory price: the price per billing period during the offer, and how many billing periods it lasts. The regular price applies after that.',
    '4. Users included are not charged again. Only users above that number are charged at the extra-user price. Type Unlimited if the plan has no limit.',
    '5. Set "Genuinely free plan?" to Yes only for a real £0 plan. A blank price is treated as missing, never as free.',
    '6. Record where each price came from and the date you checked it. Prices change often.',
    '',
    'What the results mean',
    'Due today: the first payment, including any yearly add-ons and one-off charges.',
    'First-year total: everything you pay in the first 12 months.',
    'Regular cost per year / monthly equivalent: what you pay once any offer has ended (excludes one-off charges).',
    '',
    'Rounding: each unit price is converted to the VAT basis you chose and rounded to the penny, the same as the online calculator.',
    'Not included: card-processing fees, price rises, and any discounts not entered.',
    'Sample data: plans from the Suggestions Blog accounting comparison, checked on 9 December 2026. Replace them with your own.',
]
for i, t in enumerate(notes, 1):
    h.cell(i, 1, t)
h['A1'].font = Font(bold=True, size=14)
h['A10'].font = bold
h.column_dimensions['A'].width = 120

wb.save(OUT)
print('wrote', OUT, 'rows', R)
