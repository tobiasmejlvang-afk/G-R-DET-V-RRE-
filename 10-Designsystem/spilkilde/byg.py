"""Pak spillet som én offline HTML-fil med Python 3.10+."""
from pathlib import Path
import argparse, base64, hashlib, json, re
here=Path(__file__).resolve().parent
base=here.parents[1]
def uri(path):
 path=Path(path);mime={'.svg':'image/svg+xml','.wav':'audio/wav','.ttf':'font/ttf','.webp':'image/webp','.png':'image/png'}[path.suffix]
 return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
def doc(path):return (base/path).read_text(encoding="utf-8")
def js(j):return json.dumps(j,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
cli=argparse.ArgumentParser(description='Byg GØR DET VÆRRE! 1.1.1 lokalt')
cli.add_argument('--tools-only', action='store_true',help='Opdatér kun galleri og kortværksted')
cli.add_argument('--game-only', action='store_true',help='Opdatér kun spillet')
cli.add_argument('--portable', type=Path, help='Ekstra selvstændig HTML uden eksterne genveje')
args=cli.parse_args()
catalog=dict(base=json.loads(doc('06-Kort/kort.json')),adult=json.loads(doc('06-Kort/Under-disken-18plus.json')),props=json.loads(doc('05-Grafik/rekvisitter.json')))
rules=doc('10-Designsystem/kortdata.js')
if not args.game_only:
    vectors={p['file']:doc('05-Grafik/Rekvisitter/'+p['file']+'.svg') for p in catalog['props']}
    (base/'index.html').write_bytes((base/'Start.html').read_bytes())
    for path in ['05-Grafik/Rekvisitter.html','06-Kort/Kortvaerksted.html']:
        start,end='<!--KORTDATA-->','<!--/KORTDATA-->'
        page=doc(path)
        if start not in page:
            print('Ingen markør i',path)
            continue
        prefix,rest=page.split(start,1)
        suffix=rest.split(end,1)[-1]
        library='<script id="gdv-library" type="application/json">'+js(catalog)+'</script>'
        api=rules.replace('root.GDV=Object.freeze({','root.GDV=Object.freeze({...JSON.parse(document.getElementById("gdv-library").textContent),')
        library+='\n<script id="gdv-vectors" type="application/json">'+js(vectors)+'</script>'
        api=api.replace('...JSON.parse(document.getElementById("gdv-library").textContent),','...JSON.parse(document.getElementById("gdv-library").textContent),propSVG:JSON.parse(document.getElementById("gdv-vectors").textContent),')
        api+="""
// Begge værktøjer genbruger én lokal billedadresse pr. motiv, så filtrering
// og skift mellem kort ikke udløser en strøm af nye billedkald.
const propImages = new Map();
function propImage(file){
  if(!propImages.has(file)){
    const blob=new Blob([GDV.propSVG[file]],{type:'image/svg+xml;charset=utf-8'});
    propImages.set(file,URL.createObjectURL(blob));
  }
  return propImages.get(file);
}
"""
        (base/path).write_text(prefix+start+'\n'+library+'\n<script>'+api+'</script>\n'+end+suffix,encoding='utf-8')
        print('Indlejret bibliotek i',path)
if args.tools_only:raise SystemExit(0)
theme=json.loads(doc('10-Designsystem/temaer.json'))['themes']
themeCSS=re.sub(r'url\("\.\./03-Skrifter/([^"]+)"\)',lambda m:'url("'+uri(base/'03-Skrifter'/m.group(1))+'")',doc('10-Designsystem/temaer.css'))
icons={p.stem:p.read_text(encoding='utf-8').replace('#FFF8ED','currentColor') for p in (base/'04-Komponenter/ikoner').glob('*.svg')}
sounds={p.stem:uri(p) for p in (base/'08-Lyd').glob('*.wav')}
pics={p.stem:uri(p) for p in (base/'02-Figurer').glob('*.png')}
pics.update({'portrait-'+p.stem:uri(p) for p in (base/'02-Figurer/Portraetter').glob('*.svg')})
for name,file in {'logo':'01-Logo/Gor-det-vaerre-primaer.svg','bar':'05-Grafik/Neonbar.webp','guld':'05-Grafik/Guldramme.webp','chili':'05-Grafik/Neonkort.webp','disco':'05-Grafik/Diskotek.webp','mark':'01-Logo/Gor-det-vaerre-ordmaerke.svg','finnLogo':'01-Logo/finn-titel.svg','connieLogo':'01-Logo/connie-titel.svg'}.items():pics[name]=uri(base/file)
props={p['name']:uri(base/'05-Grafik/Rekvisitter'/(p['file']+'.svg')) for p in json.loads(doc('05-Grafik/rekvisitter.json'))}
data=dict(props=props,themes=theme,pics=pics,icons=icons,sounds=sounds,cards=catalog['base'],adult=catalog['adult'])
def localfile(name):
    p=here/name
    return p.read_text('utf-8') if p.exists() else ''
extra_css=localfile('vaert.css')+'\n'+localfile('finish.css')
# Brug de ni originale talmarkører i de tre universer.
for host in ('bjarne','finn','connie'):
    for n in range(1,4):
        image=uri(base/'04-Komponenter'/host/f'tal-{n}.svg')
        extra_css+=f'\nbody[data-host="{host}"] .answers .answer:nth-child({n}) .num{{--marker:url("{image}")}}'
out='''<!doctype html><html lang="da"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Gør det værre! · Bjarne Brandvarm &amp; venner</title><link rel="icon" href="'''+uri(base/'01-Logo/Bjarne-64.png')+'''"><meta name="theme-color" content="#190918"><style>'''+themeCSS+(here/'spil.css').read_text(encoding='utf-8')+'''</style></head>
<body data-host="bjarne"><div id="app"></div><dialog id="pop"></dialog><div id="note" role="status"></div>
<script>
const data='''+js(data)+';\n'+(here/'spil.js').read_text(encoding='utf-8')+'</script></body></html>'
out=out.replace('</style>',extra_css+'</style>',1).replace('<script>\nconst data=','<script>'+rules+'</script>\n<script>\nconst data=',1)
out=out.replace('<title>Gør det værre!','<meta name="application-version" content="1.1.1"><title>GØR DET VÆRRE!')
if 'window.GDV' not in out and 'root.GDV' not in out:raise RuntimeError('Fælles validering mangler')
# Den selvstændige HTML-fil skal stadig fungere uden eksterne filer.
install_head='<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><script defer src="./install.js"></script>'
(base/'Spil.html').write_text(out.replace('<title>',install_head+'<title>',1),encoding='utf-8')
# Skift kun offlinebibliotek ved ændringer af de filer, appen gemmer.
worker=base/'sw.js'
code=worker.read_text(encoding='utf-8')
paths=re.search(r'const resources = \[(.*?)\]\.map',code,re.S)[1]
digest=hashlib.sha256()
for path in re.findall(r"'([^']+)'",paths):
    digest.update((base/path).read_bytes())
code=re.sub(r"const cacheName = prefix \+ '[^']+';", "const cacheName = prefix + '"+digest.hexdigest()[:16]+"';", code)
worker.write_text(code, encoding='utf-8', newline='\n')
if args.portable:
    if args.portable.resolve() == (base/'Spil.html').resolve():raise ValueError('Vælg en separat fil')
    args.portable.write_text(out.replace('isStandalone:false','isStandalone:true',1), encoding='utf-8')
print('GØR DET VÆRRE! 1.1.1',len(data['cards']),'+',len(data['adult']),'kort')
