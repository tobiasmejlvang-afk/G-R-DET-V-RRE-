'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.dirname(__dirname);
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const readJSON=name=>JSON.parse(read(name));
require('../10-Designsystem/kortdata.js');
const {validate,parse,serialize,maxBytes,limits}=globalThis.GDV;
const cards=readJSON('06-Kort/kort.json'),extra=readJSON('06-Kort/Under-disken-18plus.json');
const all=[...cards,...extra];
assert.equal(cards.length,36);
assert.equal(extra.length,108);
assert.deepEqual(validate(all),parse(serialize(all)));
assert.deepEqual(parse('\ufeff'+serialize(cards)),validate(cards));
const make=(length)=>Array.from({length},(_,i)=>({...cards[0],id:'B'+String(i+1).padStart(3,'0')}));
assert.equal(parse(serialize(make(300))).length,300);
const bad=x=>assert.throws(()=>validate([x]));
assert.throws(()=>validate(make(301)));
assert.throws(()=>validate([]));
assert.throws(()=>validate([cards[0],cards[0]]));
assert.throws(()=>parse('{'));
assert.throws(()=>parse('null'));
assert.throws(()=>parse(' '.repeat(maxBytes)+serialize(cards)));
assert.throws(()=>parse(' '.repeat(maxBytes-Buffer.byteLength(serialize(cards))+1)+serialize(cards)));
assert.equal(parse(' '.repeat(maxBytes-Buffer.byteLength(serialize(cards)))+serialize(cards)).length,36);
const c=cards[0];
for(const correct of [-1,3,'1',true,1.5,null])bad({...c,correct});
for(const id of ['B0','B00','B0011','C01','01',null])bad({...c,id});
for(const [key,n] of Object.entries(limits)) {
 const assign=value=>({...c,[key]:Array.isArray(c[key])?[value,...c[key].slice(1)]:value});
 validate([assign('x'.repeat(n))]);
 for (const s of [' ',null,'x'.repeat(n+1),'forkert\nlinje'])bad(assign(s));
}
bad({...c,items:['Æ','æ','Ø','Å','X','A']});
bad({...c,answers:['Å','A\u030a','Y']});
bad({...c,answers:c.answers.slice(1)});
bad({...c,items:c.items.slice(1)});
validate([{...c,items:['<i>æble</i>','Min gave','½ pose','Søndag','Ørevarmer','Årskort']}]);
bad({...c,answers:['En bil','En  bil','En cykel']});
bad({...c,items:['En pose','En\u00a0pose','Tre','Fire','Fem','Seks']});
assert.equal(globalThis.GDV.key('  Blå  Ørn '),'blå ørn');
const props=readJSON('05-Grafik/rekvisitter.json');
for (const name of ['05-Grafik/Rekvisitter.html','06-Kort/Kortvaerksted.html','Spil.html']){
 const content=read(name);
 assert.ok(content.replace('propSVG:JSON.parse(document.getElementById("gdv-vectors").textContent),','').includes(read('10-Designsystem/kortdata.js').trim().replace('root.GDV=Object.freeze({',name==='Spil.html'?'root.GDV=Object.freeze({':'root.GDV=Object.freeze({...JSON.parse(document.getElementById("gdv-library").textContent),')),name);
 if(name.startsWith('05-')){
   const vectors=JSON.parse(content.match(/<script id="gdv-vectors" type="application\/json">([^]*?)<\/script>/)[1]);
   assert.equal(Object.keys(vectors).length,200);
   for(const p of props)assert.equal(vectors[p.file],read('05-Grafik/Rekvisitter/'+p.file+'.svg'));
 }
 if(name==='Spil.html')continue;
 const library=JSON.parse(content.match(/<script id="gdv-library" type="application\/json">([^]*?)<\/script>/)[1]);
 assert.deepEqual(library,{base:cards,adult:extra,props});
}
const connie=cards.find(x=>x.id==='C01');
assert.equal(connie.correct,0);
const overview=readJSON('04-Komponenter/oversigt.json');
const componentHTML=read('04-Komponenter/Komponenter.html');
const components=JSON.parse(componentHTML.slice(componentHTML.indexOf('{"ikoner":'),componentHTML.indexOf(',style={"bjarne":')));
for(const id of ['B01','F01','C01']){
 const c=cards.find(x=>x.id===id);
 for(const source of [overview,components]){
  const label=key=>source[c.host].find(x=>x.key===key).text;
  assert.deepEqual([1,2,3].map(n=>label('svar-'+n)),c.answers);
  assert.equal(label('facit'),c.answers[c.correct]);
 }
}
assert.ok(read('04-Komponenter/finn/knap-benspaend.svg').includes(readJSON('10-Designsystem/temaer.json').themes.finn.special));
const code=read('Spil.html');
for(const n of fs.readdirSync(path.join(root,'08-Lyd')).filter(n=>n.endsWith('.wav'))){
 const b=fs.readFileSync(path.join(root,'08-Lyd',n));
 assert.ok(code.includes(b.toString('base64')),n);
}
console.log('PASS 144 cards, 300 / 301, byte limit, Unicode, invalid imports, data sync, C01, Finn, all embedded sounds');
