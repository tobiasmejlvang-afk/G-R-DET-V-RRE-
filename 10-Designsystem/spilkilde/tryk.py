"""Gendan de fire trykfiler med Python 3.10+, reportlab og pypdf.
Kør fra projektroden: python 10-Designsystem/spilkilde/tryk.py
"""
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata

from pypdf import PdfReader, PdfWriter
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import registerFont, stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[2]
PRINT = ROOT / '07-Print'
W, H = A4
MARGIN, TOP = 12 * mm, 16.5 * mm
STEP = (H - 2 * TOP) / 3
MID = W / 2
L, R = MARGIN + 11, MID + 11
COL = MID - MARGIN - 22
INK, MUTED = '#201322', '#594F60'
FONTS = {'dm': 'DMSans_400Regular', 'bold': 'DMSans_700Bold',
         'mono': 'DMMono_400Regular', 'title': 'BarlowCondensed_700Bold_Italic',
         'number': 'BarlowCondensed_700Bold'}
# Designpakkens kontrastfarver til hvidt papir.
STYLES = {
    'bjarne': ('#AF1238', '#FFEAF0', '#E9A0B1', 'GØR DET VÆRRE!'),
    'finn': ('#085346', '#E7F5F0', '#94CDBF', 'INDKALD ET VIDNE'),
    'connie': ('#472186', '#F0EAFE', '#BBA4EE', 'SLÅ MEDHØR TIL'),
}


def data(path):
    return json.loads((ROOT / path).read_text('utf-8-sig'))


THEMES = data('10-Designsystem/temaer.json')['themes']


def line(c, x, y, value, font='dm', size=10, color=INK, *,
         track=0, align='left', italic=False):
    """Alle y-mål læses ned fra øverste kant af siden eller det aktuelle kort."""
    width = stringWidth(value, font, size) + track * (len(value) - 1)
    if align == 'right':
        x -= width
    if align == 'center':
        x -= width / 2
    t = c.beginText()
    t.setTextTransform(1, 0, 0.18 if italic else 0, 1, x, -y)
    t.setFont(font, size)
    t.setFillColor(HexColor(color))
    t.setCharSpace(track)
    t.textOut(value)
    t.setCharSpace(0)
    c.drawText(t)


def wrap(value, font, size, width):
    lines = []
    for word in value.split():
        if stringWidth(word, font, size) > width:
            return []
        if not lines or stringWidth(lines[-1] + ' ' + word, font, size) > width:
            lines.append(word)
        else:
            lines[-1] += ' ' + word
    # Undgå meget korte enker på sidste linje, når der er plads til et ord mere.
    if len(lines) > 1 and len(lines[-1]) < 8 and ' ' in lines[-2]:
        head, tail = lines[-2].rsplit(' ', 1)
        if stringWidth(tail + ' ' + lines[-1], font, size) <= width:
            lines[-2:] = [head, tail + ' ' + lines[-1]]
    return lines


def block(c, x, top, width, height, value, font, size, minimum,
          *, center=False, color=INK, italic=False, leading=1.12, maxlines=4):
    while size >= minimum - 0.001:
        rows = wrap(value, font, size, width - (2 if italic else 0))
        extent = (1 + (len(rows)-1) * leading) * size
        if rows and extent <= height and len(rows) <= maxlines:
            baseline = top + size * .77 + ((height - extent)/2 if center else 0)
            for i, row in enumerate(rows):
                line(c, x, baseline + i*size*leading, row, font, size, color, italic=italic)
            return
        size = round(size - .1, 2)
    raise ValueError(f'Teksten kan ikke stå på kortet: {value}')


def box(c, x, top, width, height, radius, color):
    c.setFillColor(HexColor(color))
    c.roundRect(x, -top-height, width, height, radius, fill=1, stroke=0)


def stroke(c, x1, y1, x2, y2, color, weight=.5):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(weight)
    c.line(x1, -y1, x2, -y2)


def number(c, x, y, host, k, ink):
    c.setFillColor(HexColor(ink))
    if host == 'bjarne':
        shape = c.beginPath()
        shape.moveTo(x-10.5, -y-8.5)
        shape.lineTo(x-7.5, -y+8.5)
        shape.lineTo(x+10.5, -y+8.5)
        shape.lineTo(x+7.5, -y-8.5)
        shape.close()
        c.drawPath(shape, stroke=0, fill=1)
    else:
        c.circle(x, -y, 9.5, stroke=0, fill=1)
        c.setStrokeColor(HexColor('#E9A43B' if host == 'finn' else '#0CCBDF'))
        c.setLineWidth(.9)
        if host == 'finn':
            c.setDash(2.5, 1.65)
            c.circle(x, -y, 8, stroke=1, fill=0)
            c.setDash()
        else:
            c.circle(x, -y, 9, stroke=1, fill=0)
    line(c, x, y+4.25, str(k), 'title' if host == 'bjarne' else 'number',
         12.1, '#FFFFFF', align='center')


def quote(value):
    # En replik med et citat har allerede egne anførselstegn.
    return value if '»' in value or '«' in value else '»'+value+'«'


def card(c, row):
    host, code = row['host'], row['id']
    ink, tint, border, action = STYLES[host]
    line(c, L, 18, 'KUN FORTÆLLEREN    /    '+code, 'bold', 8.1, ink, track=.55)
    box(c, L+COL-54, 6.6, 54, 16, 3, ink)
    line(c, L+COL-27, 17.9, 'FACIT   '+str(row['correct']+1),
         'bold', 8.5, '#FFFFFF', align='center')
    block(c, L, 25, COL, 35, row['secret'], 'bold', 11.8, 9.3,
          center=True, leading=1.1, maxlines=3)
    box(c, L, 62, COL, 63, 5, tint)
    line(c, L+8, 74.4, 'VÆLG TO AF DE SEKS TING', 'bold', 7.9, ink, track=.55)
    for k, item in enumerate(row['items']):
        x, y = L + (k % 2)*COL/2, 89.7 + (k//2)*13.9
        c.setFillColor(HexColor(ink))
        c.circle(x+9.2, -y+2.9, 1.3, stroke=0, fill=1)
        block(c, x+15, y-10.3, COL/2-20, 15, item, 'dm', 9.95, 8, center=True, maxlines=1)
    line(c, L, 140.6, action, 'bold', 8.2, ink, track=.55)
    block(c, L, 146.4, COL, 43.5, row['twist'], 'dm', 10.25, 9)
    stroke(c, L, 192, L+COL, 192, border)
    line(c, L, 205, 'EFTER AFSLØRINGEN', 'bold', 8.2, ink, track=.55)
    block(c, L, 210.5, COL, 34, quote(row['punch']), 'dm', 10.15, 8.9, italic=True, maxlines=3)
    # Højre halvdel er den eneste, bordet må se før afsløringen.
    portrait = ROOT / '02-Figurer' / 'Portraetter' / (host+'.png')
    c.drawImage(str(portrait), R, -46.5, 37, 37, mask='auto', preserveAspectRatio=True)
    line(c, R+45, 22, THEMES[host]['name'].upper(), 'title', 15.8, ink)
    line(c, R+COL, 21, code, 'mono', 9, MUTED, align='right')
    block(c, R+45, 27.7, COL-45, 23.8, row['scene'], 'dm', 10.35, 9.2, color=MUTED, maxlines=2)
    block(c, R, 53.2, COL, 41.7, row['question'], 'bold', 16.65, 12.35,
          center=True, leading=1.08, maxlines=3)
    for k, answer in enumerate(row['answers']):
        y = 98 + 28.5 * k
        stroke(c, R, y, R+COL, y, border)
        number(c, R+11, y+14.2, host, k+1, ink)
        block(c, R+30, y+2.5, COL-30, 23.5, answer, 'bold', 12.15, 10.35,
              center=True, leading=1.08, maxlines=2)
    box(c, R, 187, COL, 53, 5, tint)
    line(c, R+8, 199.7, 'ÅBNINGSREPLIK', 'bold', 7.9, ink, track=.55)
    block(c, R+8, 204.6, COL-16, 32.6, quote(row['opening']), 'dm', 10, 8.7,
          italic=True, maxlines=3)


def render(cards, title, offset=0, total=None):
    if len(cards) % 3:
        raise ValueError('Antal kort skal være deleligt med tre.')
    stream = BytesIO()
    c = Canvas(stream, pagesize=A4, pageCompression=1, invariant=True, lang='da-DK')
    c.setTitle(title)
    c.setAuthor('GØR DET VÆRRE!')
    for start in range(0, len(cards), 3):
        group = cards[start:start+3]
        host = group[0]['host']
        ink = STYLES[host][0]
        c.translate(0, H)
        line(c, MARGIN, 33, 'GØR DET VÆRRE!', 'title', 17, '#B5123F')
        code = group[0]['id']+'–'+group[-1]['id']
        adult = 'UNDER DISKEN    /    ' if len(group[0]['id']) == 4 else ''
        line(c, W-MARGIN, 32.5, adult+THEMES[host]['host'].upper()+'    /    '+code,
             'bold', 8.5, ink, align='right', track=.55)
        line(c, MARGIN, H-24, 'Klip langs de hele linjer. Fold langs de stiplede med teksten udad.',
             'dm', 8.5, MUTED)
        line(c, W-MARGIN, H-24, f'18+    /    {offset + start//3 + 1:02} af {total or len(cards)//3}',
             'mono', 8.5, ink, align='right')
        for k, row in enumerate(group):
            c.saveState()
            c.translate(0, -TOP - k*STEP)
            try:
                card(c, row)
            except ValueError as exc:
                raise ValueError(row['id']+' '+str(exc)) from exc
            c.restoreState()
        edge = '#807986'
        for i in range(4):
            y = TOP + i * STEP
            stroke(c, MARGIN, y, W-MARGIN, y, edge)
        for x in (MARGIN, W-MARGIN):
            stroke(c, x, TOP, x, H-TOP, edge)
        c.setDash(2.4, 3.3)
        stroke(c, MID, TOP, MID, H-TOP, edge)
        c.showPage()
    c.save()
    return stream.getvalue()


def check(pdf, cards):
    """Bekræft både de trykte ord og deres placering på den korrekte halvdel."""
    def flat(s):
        return ''.join(unicodedata.normalize('NFC', s).split())
    pages = PdfReader(BytesIO(pdf)).pages
    if len(pages) * 3 != len(cards):
        raise ValueError('Forkert sideantal')
    for n, sheet in enumerate(pages):
        chunks = sheet.extract_text().split('KUN FORTÆLLEREN')[1:]
        if len(chunks) != 3:
            raise ValueError('Forventede tre kort på arket')
        for k, piece in enumerate(chunks):
            row = cards[3*n+k]
            key = row['id']
            if not re.search(key+r'\s+FACIT\s*'+str(1+row['correct']), piece):
                raise ValueError('Kontrollér facit på '+key)
            left, right = re.split(re.escape(THEMES[row['host']]['name'].upper()) + r'\s+' + key, piece, maxsplit=1)
            for text in [row['secret'], *row['items'], row['twist'], row['punch']]:
                if flat(text) not in flat(left):
                    raise ValueError(key+' mangler på venstre side: '+text)
            for text in [row['scene'], row['question'], *row['answers'], row['opening']]:
                if flat(text) not in flat(right):
                    raise ValueError(key+' mangler på højre side: '+text)


def main():
    for font, name in FONTS.items():
        registerFont(TTFont(font, str(ROOT / '03-Skrifter' / (name+'.ttf'))))
    base = data('06-Kort/kort.json')
    extra = data('06-Kort/Under-disken-18plus.json')
    if len(base) != 36 or len(extra) != 108:
        raise ValueError('Forventede 36 grundkort og 108 voksenkort')
    files = {}
    for filename, title, rows, page, total in [
         ('36-kort.pdf', 'GØR DET VÆRRE! · Grundpakken', base, 1, 16),
         ('Under-disken-108-kort.pdf', 'Under disken · 108 kort', extra, 0, 36),
         ('Alle-144-kort.pdf', 'GØR DET VÆRRE! · Alle 144 kort', base+extra, 0, 48)]:
        pdf = render(rows, title, page, total)
        check(pdf, rows)
        files[filename] = pdf
    # Kopiér regler, blanke kort og point- og stemmeark fra pakkens delfiler.
    merged = PdfWriter()
    for part in ('Spilleregler.pdf', '36-kort.pdf', 'Blanke-kort.pdf', 'Pointark.pdf', 'Stemmekort.pdf'):
        reader = PdfReader(BytesIO(files[part]) if part in files else PRINT / part)
        for sheet in reader.pages:
            merged.add_page(sheet)
    merged.add_metadata({'/Title':'GØR DET VÆRRE! · Spilleregler og kort', '/Author':'GØR DET VÆRRE!'})
    if hasattr(merged, 'compress_identical_objects'):
        merged.compress_identical_objects()
    result = BytesIO()
    merged.write(result)
    files['Spillekort-A4.pdf'] = result.getvalue()
    for name, blob in files.items():
        (PRINT/name).write_bytes(blob)
        print(f'{name} - {len(blob):,} byte')


if __name__ == '__main__':
    main()

