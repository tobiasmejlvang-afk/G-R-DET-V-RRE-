'use strict';
// node tests/lagring.cjs fra en vilkårlig mappe. Bruger kun fiktive kort og lokal lagring i hukommelsen.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const model=read('10-Designsystem/kortdata.js');
const gameSource=read('10-Designsystem/spilkilde/spil.js');
const data={
  themes:JSON.parse(read('10-Designsystem/temaer.json')).themes,
  cards:JSON.parse(read('06-Kort/kort.json')),
  adult:JSON.parse(read('06-Kort/Under-disken-18plus.json')),
  pics:{},icons:{},sounds:{},props:{}
};
const noop=()=>{};
function element(){
  return {addEventListener:noop,focus:noop,setAttribute:noop,replaceChildren:noop,
    querySelector:()=>null,querySelectorAll:()=>[],contains:()=>false,dataset:{},
    showModal(){this.open=true},close(){this.open=false}};
}
const db=new Map();
function tab(fault=''){
  const disabled=()=>{throw Error('Adgang nægtet')};
  const storage={
    getItem:k=>db.get(k)??null,
    setItem(k,v){
      if(fault==='full'&&k==='gdv.cards.v1')throw Error('Kvoten er opbrugt');
      db.set(k,v);
    },
    removeItem:k=>db.delete(k)
  };
  const ctx=vm.createContext({
    data,TextEncoder,console,document:{...element(),body:element(),querySelector:element,getElementById:element},
    setInterval:noop,clearInterval:noop,setTimeout:noop,clearTimeout:noop,scrollTo:noop,addEventListener:noop
  });
  ctx.window=ctx;
  Object.defineProperty(ctx,'localStorage',{get:fault==='blocked'?disabled:()=>storage});
  const run=s=>vm.runInContext(s,ctx);
  run(model);
  run(gameSource);
  return run;
}
const current=t=>JSON.parse(t('JSON.stringify({state,points:game?.points,id:game?.card.id,correct:game?.card.correct,answers:game?.card.answers,names})'));
const setup="names=['Anders','Asta','Tobias'];state='setup';mode='bjarne'";
const toGuess="begin();game.items=[1,4];goto('guess')";
const point="goto('points');game.wins.add(1);advance(false)";
const otherDeck="custom=[{...data.cards[0],answers:['Morgen','Middag','Aften'],correct:2}];source='alone';"

// To samtidige spil må ikke overskrive hinandens point og navne.
{
  const a=tab();a(setup+';'+toGuess);
  const old=tab();
  assert.deepEqual(current(old),current(a));
  a(point);
  assert.deepEqual(current(a).points,[0,1,0]);
  old("audioOn=false;save()");
  assert.deepEqual(current(tab()),current(a));
  assert.equal(old(otherDeck+'saveCards()'),false);
  assert.equal(db.has('gdv.cards.v1'),false);
  assert.deepEqual(current(tab()),current(a));
}

// Genindlæsning med for lidt plads til den nye B01 må aldrig vise gammelt facit på det nye kort.
{
  db.clear();
  const first=tab();
  first(setup);
  assert.equal(first("custom=[data.cards[0]]; source='alone';saveCards()"),true);
  first('save()');
  const a=tab('full');
  assert.equal(a(otherDeck+'saveCards()'),false);
  a(toGuess);
  assert.equal(current(a).correct,2);
  assert.equal(current(tab()).state,'setup');
  a(point);
  assert.deepEqual(current(a).points,[0,1,0]);
  assert.equal(current(tab()).state,'setup');
  const b=tab();
  assert.equal(b(otherDeck+'saveCards()'),true);
  b(toGuess);
  assert.deepEqual(current(tab()),current(b));
  assert.equal(current(tab()).correct,2);
  assert.equal(b("custom=[];source='base';saveCards()"),true);
  b("game=null;goto('setup')");
  assert.equal(tab()('custom.length'),0);
}

// Både grundkort og importerede kort kan spilles helt til resultatet uden lageradgang.
for(const custom of [false,true]){
  db.clear();
  const a=tab('blocked');
  a(setup);
  if(custom)assert.equal(a(otherDeck+'saveCards()'),false);
  a(toGuess+';'+point+';advance(true);advance(true)');
  assert.equal(current(a).state,'result');
  assert.deepEqual(current(a).points,[0,1,0]);
  a('begin()');
  assert.deepEqual(current(a).points,[0,0,0]);
  assert.equal(db.size,0);
}
console.log('PASS lagring, samtidige faner, kortkvote, genindlæsning, sletning og spil uden lageradgang');
