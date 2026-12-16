"""Read-only checks for the Danish GØR DET VÆRRE! 1.1 design bundle."""
import sys, json, io, re, unicodedata, wave, zipfile
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image

def main(package, custom=None):
    root = Path(package)
    archive = zipfile.ZipFile(root) if root.is_file() else None
    if archive:
        bases = [n[:-len('06-Kort/kort.json')] for n in archive.namelist() if n.endswith('06-Kort/kort.json')]
        if len(bases)!=1:
            raise ValueError('Forventede én projektmappe med 06-Kort/kort.json')
        prefix=bases[0]
        names = [name[len(prefix):] for name in archive.namelist() if name.startswith(prefix)]
    else:
        root=root.resolve()
        names=[f.relative_to(root).as_posix() for f in root.rglob('*') if f.is_file()]
    def read(name):
        if name not in files: raise FileNotFoundError(name)
        if archive:
            if archive.getinfo(prefix+name).file_size>64*1024**2: raise ValueError('For stor fil')
            return archive.read(prefix+name)
        path=(root/name).resolve()
        if not path.is_relative_to(root): raise ValueError('Ugyldig sti')
        return path.read_bytes()
    def load(name): return json.loads(read(name).decode('utf-8-sig'))
    files=set(names)
    warnings, errors = [], []
    def check(value,message):
        if not value: errors.append(message)
    check(len(files)==len(names),'Dublerede stier')
    result={'fejl':errors,'bemærkninger':warnings}
    props=load('05-Grafik/rekvisitter.json')
    norm=lambda s: unicodedata.normalize('NFC',' '.join(s.split())).lower()
    keys = {norm(x['name']):x for x in props}
    check(len(keys)==len(props)==200 and {p['id'] for p in props}==set(range(1,201)), 'Rekvisitnavne eller numre')
    check(len({x['file'] for x in props})==len(props),'Samme fil til flere rekvisitter')
    index=defaultdict(set)
    limits={'scene':60,'secret':90,'question':57,'opening':110,'twist':143,'punch':115}
    def valid(s,size):
        return isinstance(s,str) and s.strip() and len(s.encode('utf-16-le',errors='surrogatepass'))<=2*size and not re.search(r'[\x00-\x1f\x7f]',s)
    def cards(rows,base):
        seen,used,hosts,facit,missing=set(),set(),Counter(),Counter(),[]
        count=0
        if not isinstance(rows,list) or not 1<=len(rows)<=300: raise ValueError('Kortantal skal være 1–300')
        for n,c in enumerate(rows):
            if not isinstance(c,dict): errors.append('Kort '+str(n+1));continue
            k,h=c.get('id'),c.get('host')
            if not isinstance(k,str) or not re.fullmatch('[BFC][0-9]{2,3}',k) or not int(k[1:]) or \
               h not in ('bjarne','finn','connie') or h[0].upper()!=k[0]:
                errors.append('Vært/ID på kort '+str(n+1));continue
            check(k not in seen,k+' dubleret')
            seen.add(k);hosts[h]+=1
            right=c.get('correct')
            if type(right) not in (int,float) or right not in (0,1,2): errors.append(k+' facit')
            else: facit[int(right)+1]+=1
            for field,limit in limits.items(): check(valid(c.get(field),limit),k+' '+field)
            for field,num,limit in [('items',6,20),('answers',3,36)]:
                a=c.get(field)
                if not isinstance(a,list) or len(a)!=num or not all(valid(x,limit) for x in a):
                    errors.append(k+' '+field); continue
                check(len(set(map(norm,a)))==num,k+' dublerede '+field)
                if field=='items':
                    for item in map(norm,a):
                        if item not in keys:
                            missing.append(k+' '+item);continue
                        if base: index[item].add(k)
                        used.add(item);count+=1
        if missing: (errors if base else warnings).append({'kun_tekst':missing})
        result['grundkort' if base else 'ekstra']={'kort':len(rows),'værter':dict(hosts),'svar_numre':dict(facit),
           'placeringer_med_billede':count,'forskellige_motiver':len(used)}
        return seen
    basic=load('06-Kort/kort.json')
    base=cards(basic,True)
    check(len(base)==36,'Antal grundkort')
    for key,p in keys.items():check(set(p['cards'])==index[key],p['file']+' relationer')
    extra='06-Kort/Under-disken-18plus.json'
    if custom or extra in files:
        raw=Path(custom).read_bytes() if custom else read(extra)
        check(len(raw)<=2*1024**2,'Mere end 2 MiB')
        rows=json.loads(raw.decode('utf-8-sig'))
        ids=cards(rows,False)
        if base & ids:warnings.append({'erstatter':sorted(base & ids)})
    for file,pattern,kind in [('Spil.html',r'const\s+data\s*=\s*(?=\{)','game'),
           ('06-Kort/Kortvaerksted.html',r'<script id="data" type="application/json">\s*','editor'),
           ('05-Grafik/Rekvisitter.html',r'const box\s*=\s*','gallery')]:
        text=read(file).decode('utf-8-sig')
        m=None if kind!='game' and 'id="gdv-library"' in text else re.search(pattern,text)
        if not m:
            # Updated editor and gallery embed the same library as static JSON.
            m=re.search(r'<script id="gdv-library" type="application/json">\s*',text)
            if not m:
                warnings.append(file+' kræver manuel sammenligning');continue
            data=json.JSONDecoder().raw_decode(text,m.end())[0]
            check(data.get('base')==basic and data.get('props')==props,file+' bibliotek')
            if not custom and extra in files:check(data.get('adult')==rows,file+' udvidelse')
            continue
        data=json.JSONDecoder().raw_decode(text,m.end())[0]
        if kind=='game':
            check(data['cards']==basic,file+' kortdata')
            if not custom and extra in files:check(data.get('adult')==rows,file+' voksenkort')
            check(set(map(norm,data['props']))==set(keys),file+' motiver')
        else:check(data==(props if kind=='gallery' else basic),file+' data')
    components=load('04-Komponenter/oversigt.json')
    counts={k:len(v) for k,v in components.items()}
    check(counts==dict(ikoner=48,finn=46,bjarne=46,connie=46),'Komponentantal')
    result['komponenter']=counts
    for host,values in components.items():
        for v in values:
            for ext in ['.png','.svg']:
                path='04-Komponenter/'+host+'/'+v['key']+ext
                check(path in files,path)
    sizes=Counter()
    for name in sorted(files):
        try:
            if name.lower().endswith('.svg'):
                svg=ET.fromstring(read(name))
                check(svg.tag.split('}')[-1]=='svg',name+' rod')
                sizes['svg']+=1
            if name.lower().endswith(('.png','.webp')):
                with Image.open(io.BytesIO(read(name))) as img:img.verify()
                sizes['raster']+=1
            if name.startswith('08-Lyd/') and name.endswith('.wav'):
                with wave.open(io.BytesIO(read(name))) as w:
                    frames=w.getnframes()
                    check(frames>0 and len(w.readframes(frames))==frames*w.getnchannels()*w.getsampwidth(),name)
                    sizes['wav']+=1
        except Exception as e: errors.append(name+' '+str(e))
    check(sizes['wav']==9,'Lyde')
    for p in props:
        stem='05-Grafik/Rekvisitter/'+p['file']
        check(stem+'.svg' in files,stem+'.svg')
        try:
            with Image.open(io.BytesIO(read(stem+'.png'))) as im:
                check(im.size==(1024,1024),stem+' mål')
                alpha=im.convert('RGBA').getchannel('A')
                check(alpha.getextrema()[0]==0 and alpha.getextrema()[1]>0,stem+' alfa')
                box=alpha.getbbox()
                if not box or min(box[0],box[1],1024-box[2],1024-box[3])<3:warnings.append(stem+' kant')
                sizes['rekvisit_png']+=1
        except Exception as e: errors.append(stem+' '+str(e))
    result['medier']=dict(sizes)
    if archive:archive.close()
    return result

if __name__=='__main__':
    if len(sys.argv) not in (2,3):sys.exit('kontrol.py <projektmappe-eller-zip> [kort.json]')
    try:report=main(*sys.argv[1:])
    except Exception as e:report={'fejl':[str(e)]}
    print(json.dumps(report,ensure_ascii=False,indent=2))
    sys.exit(1 if report['fejl'] else 0)
