"""Kontrol af printfiler mod spillets grundkort. Køres med pypdf."""
from pathlib import Path
import json,re,unicodedata
from pypdf import PdfReader
root=Path(__file__).resolve().parents[1]
cards=json.loads((root/'06-Kort/kort.json').read_text('utf-8'))
props=json.loads((root/'05-Grafik/rekvisitter.json').read_text('utf-8'))
def read(file,count):
    pdf=PdfReader(root/file)
    assert len(pdf.pages)==count, file
    return [p.extract_text() for p in pdf.pages]
def flat(s):
    return ''.join(k.lower() for k in unicodedata.normalize('NFC',s) if k.isalnum())
sheets=read('07-Print/Spillekort-A4.pdf',16)
for name,a,b in [('Spilleregler',0,1),('36-kort',1,13),('Blanke-kort',13,14),('Pointark',14,15),('Stemmekort',15,16)]:
    assert sheets[a:b]==read('07-Print/'+name+'.pdf',b-a),name
for c in cards:
    page=next(p for p in sheets[1:13] if re.search(r'KUN FORTÆLLEREN\s*/\s*'+c['id'],p))
    assert re.search(c['id']+r'\s+FACIT\s*'+str(1+c['correct']),page),c['id']
    block = page[page.find('KUN FORTÆLLEREN'):]
    part = next(p for p in block.split('KUN FORTÆLLEREN') if c['id'] in p)
    for t in (c['scene'],c['question'],c['secret'],*c['items'],*c['answers']):
        assert flat(t) in flat(part),(c['id'],t)
print('36 kort, 36 facit, 216 ting, 108 svar og fem PDF-udtræk OK')
tiles=read('07-Print/Rekvisitter-A4.pdf',8)
for p in props:
    assert flat(p['name']) in flat(tiles[(p['id']-1)//25]),p['name']
print('200 navne på 8 ark OK')
read('Designguide.pdf',13)
read('09-Invitationer/Invitation-A5.pdf',1)
print('13 sider i designguiden og 1 invitation OK')
