'use strict';
const app=document.querySelector('#app'), pop=document.querySelector('#pop'), note=document.querySelector('#note');
const {pics,icons,themes,sounds,cards}=data, hosts=Object.keys(themes);
const GDVapi=window.GDV, keyProp=x=>GDVapi.key(x);
const lookup=new Map(Object.entries(data.props).map(([k,v])=>[keyProp(k),v]));
const prop=x=>lookup.has(keyProp(x))?'<img class="prop" loading="lazy" decoding="async" src="'+lookup.get(keyProp(x))+'" alt="">':'';
const modes={bjarne:'Gør det værre!',finn:'Fuld forklaring',connie:'På medhør!'};
const about={bjarne:'Bjarne blander sig, netop som din forklaring begynder at lyde troværdig. Bordet kan smide en ekstra ting ind i historien eller stille et nærgående spørgsmål.',finn:'Finn indkalder et vidne. Din sidemand kender heller ikke svaret, men skal bakke dig op. Du har ti sekunder til at få de to forklaringer til at passe sammen.',connie:'Læg en opdigtet besked. Efter den første sætning skifter Connie lytteren ud. Tal videre, som om intet var hændt. Ingen rigtige opkald eller optagelser.'};
const promptText={bjarne:'Gør det værre!',finn:'Indkald et vidne',connie:'Slå medhør til'};
const ownPrompt={bjarne:'En tredje ting eller et spørgsmål.',finn:'Hvad påstår vidnet?',connie:'Hvem lytter ellers med?'};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let state='home', mode='alle', names=['','',''], rounds=1, custom=[], source='base', game=null, adult=false;
let audioOn=false, volume=68, motion=true, audio, timer, nt;
const runKey='gdv.game.v1', cardsKey='gdv.cards.v1';
const icon=k=>icons[k]?icons[k].replace(/ id="ikon-[^"]+"/g,'').replace(/<title>.*?<\/title>/,'').replace('<svg ','<svg aria-hidden="true" '):'';
const picture=(key,alt='',cls='')=>'<img alt="'+esc(alt)+'" class="'+cls+'" src="'+pics[key]+'">';
const face=h=>picture('portrait-'+h,'','face');
const btn=(a,t,cls='btn',sym='',extras='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" '+extras+'>'+t+icon(sym)+'</button>';
const sym=(a,i,t,attrs='')=>btn(a,'','sym',i,'aria-label="'+t+'" title="'+t+'" '+attrs);
const press=(a,name,on)=>btn(a,name,'choice','','aria-pressed="'+on+'"');
const id=x=>document.getElementById(x);
const tbtn=(a,t,i='')=>btn(a,t,'text',i);
const pickHost=()=>inGame()?game.card.host:state==='setup'&&mode!=='alle'?mode:'bjarne';
const inGame=()=>['pass','secret','guess','twist','points'].includes(state);
const fullOk=!!document.fullscreenEnabled;
function toast(message){note.textContent=message;clearTimeout(nt);nt=setTimeout(()=>note.textContent='',2600)}
const soundName={kort:'Nyt kort',valg:'Valg',laas:'Lås svar',bjarne:'Bjarne',finn:'Finn',connie:'Connie',afsloer:'Afsløring',point:'Point',vinder:'Sejr'};
function play(k){
 if(!audioOn||!sounds[k])return;
 audio?.pause();
 if(!volume)return;
 const clip=audio=new Audio(sounds[k]);
 clip.volume=volume/100;
 clip.play().catch(error=>{
  if(audio===clip&&audioOn&&error.name!=='AbortError')toast('Din browser kunne ikke afspille lyd.');
 });
}
function soundButton(){
 return sym('sound',audioOn?'lyd-til':'lyd-fra',audioOn?'Sluk lyden':'Slå lyd til','aria-pressed="'+audioOn+'"');
}
function settings(){
 modal('Indstillinger',
  '<div class="row between"><b>Spillyd</b>'+press('sound',audioOn?'Lyd til':'Lyd fra',audioOn)+'</div>'+
  '<label for="volume" class="row between">Lydstyrke <output id="volValue" for="volume">'+volume+' %</output></label>'+
  '<input id="volume" type="range" min="0" max="100" step="1" value="'+volume+'">'+
  '<div class="label">Prøv lydene</div><p id="volumeHint" class="tiny"'+(audioOn&&volume?' hidden':'')+'>'+(audioOn?'Skru op for at prøve lydene.':'Slå lyd til for at prøve lydene.')+'</p>'+
  '<div class="sound-grid">'+Object.keys(soundName).map(k=>btn('preview:'+k,esc(soundName[k]),'side slim','lyd-til',audioOn&&volume?'':'disabled')).join('')+'</div>'+
  '<div class="divider"></div>'+press('motion',motion?'Animationer til':'Animationer fra',motion)+
  '<p class="tiny">Hvis din enhed beder om mindre bevægelse, er animationerne altid slået fra.</p>'+
  (fullOk?btn('full',document.fullscreenElement?'Forlad fuldskærm':'Vis i fuldskærm','side','fuldskaerm'):'')+btn('close','Tilbage'));
}
pop.addEventListener('input',e=>{
 if(e.target.id!=='volume')return;
 volume=e.target.valueAsNumber;
 if(audio)audio.volume=volume/100;
 id('volValue').textContent=volume+' %';
 id('volumeHint').hidden=!!(audioOn&&volume);
 pop.querySelectorAll('[data-act^="preview:"]').forEach(b=>b.disabled=!audioOn||!volume);
 save();
});
function modal(title,html){
 const previous=pop.contains(document.activeElement)?document.activeElement?.dataset?.act:null,offset=pop.scrollTop;
 pop.innerHTML='<div class="column"><div class="row between"><h2 id="modalTitle">'+title+'</h2>'+sym('close','luk','Luk')+'</div>'+html+'</div>';
 pop.setAttribute('aria-labelledby','modalTitle');if(!pop.open)pop.showModal();
 const target=previous&&Array.from(pop.querySelectorAll('button:not(:disabled)')).find(el=>el.dataset.act===previous);
 pop.scrollTop=target?offset:0;
 (target||pop.querySelector('button'))?.focus({preventScroll:true});
}
function help(){modal('Sådan spiller I','<div class="label">3–8 spillere · 18+</div><p><strong>1. Send skærmen videre.</strong> Kun fortælleren må se missionen. Vælg to ting, og skjul svaret.</p><p><strong>2. Fortæl og gæt.</strong> Læs de tre muligheder op. Forklar begge ting uden at røbe svaret. Brug åbningsreplikken, eller find på noget bedre selv.</p><p><strong>3. Gør det værre.</strong> Værten kan give et benspænd. Skriv jeres egen detalje, eller træk en ekstra ting, der skal flettes ind i historien. Det rigtige svar ændrer sig ikke.</p><p><strong>4. Stem samtidig.</strong> Vis 1, 2 eller 3 fingre. Alle, der gætter rigtigt, får ét point. Fortælleren får ingen.</p><p>Alle er fortæller én gang pr. omgang. Flest point vinder. I må godt dele sejren.</p><p class="tiny">I kan altid springe et kort over. Ingen behøver at forklare hvorfor. Der er ingen drikkekrav.</p>'+btn('close','Forstået'))}
const menu=h=>'<nav>'+(state==='home'?'<div class="age"><strong>18+</strong><span>3–8 SPILLERE</span></div>':btn('home',picture('mark','Gør det værre!'),'mark'))+'<div class="spacer"></div><div class="row">'+(inGame()?sym('score','point','Se point'):'')+soundButton()+sym('settings','indstillinger','Indstillinger')+sym('help','hjaelp','Spilleregler')+(fullOk?sym('full','fuldskaerm','Skift fuldskærm'):'')+'</div></nav>';
const toolLinks={
 gallery:['05-Grafik/Rekvisitter.html','Bjarnes rekvisitkasse','kasse'],
 editor:['06-Kort/Kortvaerksted.html','Kortværksted','skriv'],
 print:['Start.html#materialer','Print og invitationer','print']
};
function link(key){
 if(GDVapi.isStandalone)return '';
 const [url,label,glyph]=toolLinks[key];
 return '<a class="tool-link" data-link="'+key+'" href="'+url+'">'+icon(glyph)+label+'</a>';
}
function installLink(){
 if(GDVapi.isStandalone || !/^https?:$/.test(globalThis.location?.protocol))return '';
 return '<a data-install class="tool-link" href="Installer.html">'+icon('hent')+'Installér spillet</a>';
}
function hero(){
 return '<section class="stage"><div class="hero"><span class="pill label">MED BJARNE BRANDVARM</span>'+picture('logo','Gør det værre!')+'<h2>Dårlige forklaringer.<br>Endnu dårligere selskab.</h2>'+btn('setup','Start et spil','btn','frem')+installLink()+'</div><div class="poster"><div class="star"></div>'+picture('bjarne','Bjarne Brandvarm trykker på kortbunken')+'</div></section><div class="hosts">'+hosts.map(h=>btn('about:'+h,face(h)+'<span><b>'+themes[h].host+'</b><small>'+modes[h]+'</small></span>','preview','frem','data-host="'+h+'"')).join('')+'</div>'+
  (GDVapi.isStandalone?'':'<div class="tools">'+link('gallery')+link('editor')+link('print')+'</div>');
}
function active(){
 const pool=[...(source==='alone'?[]:cards),...(adult?data.adult:[]),...(source==='base'?[]:custom)];
 return [...new Map(pool.map(c=>[c.id,c])).values()];
}
const poolForGame=()=>active().filter(c=>mode==='alle'||c.host===mode);
function packChoice(){
 return btn('adult','<span><strong>Under disken · 18+</strong><small>'+(adult?'Tilvalgt · ':'Tilvalg · ')+data.adult.length+' ekstra grove kort</small></span>','choice adult-pack',adult?'tjek':'plus','aria-pressed="'+adult+'"');
}
function setup(){
 const pool=poolForGame(),count=pool.length;
 return '<div class="row between"><h1>Saml holdet</h1>'+tbtn('home','Tilbage','tilbage')+'</div><div class="split setup"><section class="pad column"><div class="row between"><h2>Hvem er med?</h2><div class="label">'+names.length+' / 8</div></div><p class="tiny">Skriv navnene i den rækkefølge, I sidder. Tomme felter får et nummer.</p><div class="players">'+names.map((n,i)=>'<label class="player"><span>'+(i+1)+'</span><input autocomplete="off" maxlength="24" data-p="'+i+'" placeholder="Spiller '+(i+1)+'" aria-label="Spiller '+(i+1)+'" value="'+esc(n)+'"></label>').join('')+'</div><div class="row">'+btn('add','Tilføj','side slim','plus',names.length>=8?'disabled':'')+btn('remove','Fjern sidste','text','minus',names.length<=3?'disabled':'')+'</div><div class="divider"></div><fieldset><legend>Omgange</legend><div class="tabset">'+[1,2,3].map(n=>press('rounds:'+n,n+'',rounds===n)).join('')+'</div></fieldset><div class="tiny">'+(names.length*rounds)+' ture i alt. Alle fortæller '+(rounds===1?'én gang.':rounds+' gange.')+'</div></section><section class="pad column"><h2>Vælg værter</h2><div class="cards">'+['alle',...hosts].map(h=>press('mode:'+h,h==='alle'?'Alle tre':themes[h].host,mode===h)).join('')+'</div><div class="row">'+(mode==='alle'?hosts.map(face).join(''):face(mode))+'</div><p class="tiny">'+(mode==='alle'?(new Set(pool.map(c=>c.host)).size===3?'Bjarne åbner festen. Spil tre omgange, så alle møder hver vært.':'I spiller med de værter, som har kort i bunken.'):about[mode])+'</p><div class="divider"></div>'+packChoice()+'<div class="row between"><span class="label">'+count+' kort</span>'+tbtn('custom','Egne kort','kort')+'</div>'+(custom.length?'<p class="tiny">'+({base:'Grundpakken',alone:'Egne kort',both:'Egne kort og grundpakken'})[source]+(adult?' + Under disken':'')+'</p>':'')+(count<rounds*names.length?'<span class="tiny">'+(count?'Kort blandes igen, når bunken er tom.':'Ingen kort til den valgte vært. Skift vært eller kortpakke.')+'</span>':'')+btn('begin','Start spillet','btn','start',!count?'disabled':'')+'</section></div>';
}
function customDialog(msg=''){
 modal('Egne kort','<p>Hent en JSON-fil fra Kortværkstedet. Spillet gemmer en kopi i denne browser. Behold også din egen fil.</p>'+
  link('editor')+(custom.length?'<p class="tiny">En ny, gyldig fil erstatter de '+custom.length+' kort i den lokale kopi.</p>':'')+
  '<label>Vælg kortfil<input id="loadfile" type="file" accept=".json,application/json"></label><p role="status" id="customMessage">'+esc(msg)+'</p>'+
  (custom.length?'<b>'+custom.length+' egne kort indlæst</b><div class="column compact">'+
  [['base','Grundpakken'],['both','Kombinér pakkerne'],['alone','Egne kort uden grundpakken']].map(([k,t])=>press('source:'+k,t,source===k)).join('')+
  '</div><p class="tiny">Dine kort har forrang ved samme ID. Værter uden kort springes over. Under disken kan vælges særskilt.</p>'+
  tbtn('clear','Fjern egne kort','slet'):'')+btn('donecustom','Klar'));
}
pop.addEventListener('change',async e=>{
 const input=e.target;
 if(input.id!=='loadfile'||!input.files[0])return;
 const file=input.files[0],message=id('customMessage');
 message.textContent='Læser kortene …';
 message.dataset.error='false';
 input.disabled=true;
 try{
  if(file.size>GDVapi.maxBytes)throw Error('Kortfilen må højst fylde '+(GDVapi.maxBytes/1048576)+' MB.');
  const records=GDVapi.parse(await file.text());
  if(!pop.open||!input.isConnected)return;
  custom=records;
  source='both';
  const ok=saveCards();
  customDialog(ok?'Kortene er klar. Vælg jeres pakker.':'Kortene er klar, men denne browser kan ikke gemme dem. Behold kortfilen.');
  render();
 }catch(err){
  message.textContent=err instanceof SyntaxError?'Filen er ikke gyldig JSON.':err.message;
  message.dataset.error='true';
  input.value='';
  input.disabled=false;
 }
});

// Gem importen for sig. Et tryk på en rekvisit behøver kun skrive kort-ID’er.
// Kun den fane, der har læst den aktuelle udgave, må skrive videre på den.
let storedRun,storedCards,cardsPending=false,storageWarning=false;
function warnStorage(message){
 if(!storageWarning)toast(message);
 storageWarning=true;
}
function canWrite(){
 if(localStorage.getItem(runKey)===storedRun&&localStorage.getItem(cardsKey)===storedCards)return true;
 warnStorage('En anden fane har ændret spillet. Genindlæs for at hente den gemte udgave.');
 return false;
}
function saveCards(){
 cardsPending=true;
 try{
  if(!canWrite())return false;
  const next=custom.length?JSON.stringify(custom):null;
  if(next!==null)localStorage.setItem(cardsKey,next);
  else localStorage.removeItem(cardsKey);
  storedCards=next;
  cardsPending=false;
  return true;
 }catch{return false}
}
function save(){
 // En gammel kortfil kan bruge samme ID'er med andre svar og andet facit.
 if(cardsPending&&source!=='base'){
  warnStorage('Kortene er kun åbne her. Hold siden åben for at fortsætte spillet.');
  return;
 }
 const g=game;
 const run=g&&{
  turn:g.turn,points:g.points,card:g.card.id,
  stacks:Object.fromEntries(g.hosts.map(h=>[h,(g.stacks[h]||[]).map(c=>c.id)])),
  last:g.last,items:g.items,extra:g.extra,extraProp:g.extraProp,wins:[...g.wins],ends:g.ends
 };
 try{
  if(!canWrite())return;
  const next=JSON.stringify({
   state:state==='secret'?'pass':state,game:run,names,rounds,mode,audioOn,volume,motion,source,adult
  });
  localStorage.setItem(runKey,next);
  storedRun=next;
  storageWarning=false;
 }catch{
  warnStorage('Spillet kan ikke gemmes i denne browser. Hold siden åben.');
 }
}
function restore(){
 try{
  storedCards=localStorage.getItem(cardsKey);
  storedRun=localStorage.getItem(runKey);
 }catch{
  warnStorage('Spillet kan ikke gemmes i denne browser. Hold siden åben.');
  return;
 }
 try{
  if(storedCards)custom=GDVapi.parse(storedCards);
 }catch{toast('Den lokale kortfil kunne ikke læses. Du kan hente din fil igen under Egne kort.')}
 try{
  if(!storedRun)return;
  const s=JSON.parse(storedRun);
  if(!s||typeof s!=='object')throw Error();
  audioOn=s.audioOn===true;
  if(Number.isInteger(s.volume)&&s.volume>=0&&s.volume<=100)volume=s.volume;
  motion=s.motion!==false;
  if(!Array.isArray(s.names)||s.names.length<3||s.names.length>8||!s.names.every(n=>typeof n==='string'&&n.length<=24))throw Error();
  names=s.names;
  if([1,2,3].includes(s.rounds))rounds=s.rounds;
  if(hosts.includes(s.mode))mode=s.mode;
  adult=s.adult===true;
  if(['both','alone'].includes(s.source)&&custom.length)source=s.source;
  if(['home','setup'].includes(s.state)){state=s.state;return}
  if(!['pass','secret','guess','twist','points','result'].includes(s.state)||source!==s.source)throw Error();
  const g=freshGame(),r=s.game,done=s.state==='result';
  const within=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  const indices=(v,n)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(i=>within(i,n));
  if(!r||!(done?r.turn===g.total:within(r.turn,g.total)))throw Error();
  g.turn=r.turn;
  const current=done?g.turn-1:g.turn;
  g.pos=current%names.length;
  const byId=new Map(g.pool.map(c=>[c.id,c]));
  g.card=byId.get(r.card);
  if(!g.card||g.card.host!==hostFor(g,current))throw Error();
  for(const h of g.hosts){
   const ids=r.stacks[h];
   if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(i=>byId.get(i)?.host!==h))throw Error();
   g.stacks[h]=ids.map(i=>byId.get(i));
   if(r.last[h]!=null){
    if(byId.get(r.last[h])?.host!==h||ids.includes(r.last[h]))throw Error();
    g.last[h]=r.last[h];
   }
  }
  if(g.last[g.card.host]!==g.card.id||!Array.isArray(r.points)||r.points.length!==names.length||
   r.points.some(p=>!within(p,g.turn+1)))throw Error();
  if(!indices(r.items,6)||r.items.length>2||(!done&&!['pass','secret'].includes(s.state)&&r.items.length!==2))throw Error();
  if(!indices(r.wins,names.length)||r.wins.includes(g.pos)||(s.state!=='points'&&r.wins.length))throw Error();
  if(typeof r.extra!=='string'||r.extra.length>140||typeof r.extraProp!=='string')throw Error();
  if(r.extraProp&&(!lookup.has(keyProp(r.extraProp))||g.card.items.some(x=>keyProp(x)===keyProp(r.extraProp))))throw Error();
  if(r.ends!=null&&(!Number.isSafeInteger(r.ends)||r.ends<=0))throw Error();
  g.points=r.points;g.items=r.items;g.wins=new Set(r.wins);
  g.extra=r.extra;g.extraProp=r.extraProp;g.ends=r.ends;
  game=g;state=s.state==='secret'?'pass':s.state;
 }catch{
  game=null;state='home';
  toast('Kunne ikke fortsætte sidste spil. Kontrollér holdet og kortene, før I starter.');
 }
}

const shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
function freshGame(){
 const players=names.map((v,i)=>v.trim()||'Spiller '+(i+1)),pool=poolForGame();
 return {
  players,points:players.map(()=>0),turn:0,total:rounds*players.length,
  pool,stacks:{},last:{},hosts:hosts.filter(h=>pool.some(x=>x.host===h))
 };
}
function begin(){
 const next=freshGame();
 if(new Set(next.players.map(keyProp)).size!==next.players.length){
  toast('Giv hver spiller et forskelligt navn.');return;
 }
 if(!next.pool.length){toast('Vælg en vært med kort.');return}
 if(state==='result'&&game){
  // Omspil nulstiller point, men spiller resten af de blandede bunker færdig.
  next.stacks=game.stacks;
  next.last=game.last;
 }
 game=next;
 deal();
}
function hostFor(g,turn){
 // Drej én plads ekstra pr. omgang, når næste omgang ellers ville starte samme sted.
 const n=g.players.length,m=g.hosts.length;
 const shift=n%m===0?Math.floor(turn/n):0;
 return g.hosts[(turn+shift)%m];
}
function deal(){
 const g=game,h=hostFor(g,g.turn);
 g.pos=g.turn%g.players.length;
 if(!g.stacks[h]?.length){
  const pile=shuffle(g.pool.filter(c=>c.host===h));
  if(pile.length>1&&pile[pile.length-1].id===g.last[h])pile.reverse();
  g.stacks[h]=pile;
 }
 g.card=g.stacks[h].pop();g.last[h]=g.card.id;
 g.items=[];g.extraProp='';g.wins=new Set();g.extra='';g.seconds=null;g.ends=null;
 goto('pass','kort');
}
function advance(skip){
 const g=game;
 if(!inGame()||(!skip&&state!=='points'))return;
 if(!skip)for(const i of g.wins){
  if(i!==g.pos&&Number.isInteger(i)&&i>=0&&i<g.players.length)g.points[i]++;
 }
 g.wins.clear();
 g.turn++;
 if(g.turn>=g.total){
  g.ends=null;g.extraProp='';g.extra='';
  goto('result','vinder');
 }else deal();
}
function goto(s,snd){
 clearInterval(timer);
 if(pop.open)pop.close();
 pop.replaceChildren();
 state=s;
 if(snd)play(snd);
 render('enter');
 window.scrollTo(0,0);
}
function tick(){
 if(state!=='twist'||!game.ends||!id('clock'))return clearInterval(timer);
 const left=Math.max(0,Math.min(10000,game.ends-Date.now()));
 const seconds=Math.ceil(left/1000);
 id('clock-progress').value=left;
 const next=seconds?seconds+' sek.':'Tid!';
 if(id('clock').textContent!==next)id('clock').textContent=next;
 game.seconds=seconds;
 if(!seconds){
  clearInterval(timer);
  id('timerLabel').textContent='Start igen';
 }
}
function resumeClock(){
 clearInterval(timer);
 if(state!=='twist'||game.card.host!=='finn'||!game.ends)return;
 tick();
 if(game.seconds>0)timer=setInterval(tick,100);
}
function render(effect='',persist=true){
 let restore=app.contains(document.activeElement)?document.activeElement?.dataset?.act:null;
 let h=pickHost();
 document.body.dataset.host=h;
 document.body.dataset.stage=state;
 document.body.dataset.motion=motion?'on':'off';
 document.body.dataset.enter=effect==='enter'?'yes':'no';
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',themes[h].background);
 let bg=state==='home'?'bar':h==='bjarne'?'chili':h==='connie'?'disco':'guld';
 let opacity=state==='home'?'.35':h==='finn'?'.11':'.22';
 app.innerHTML='<div class="layer" style="background-image:url('+pics[bg]+');opacity:'+opacity+'"></div><div class="sky"></div><main>'+menu(h)+(state==='home'?hero():state==='setup'?setup():state==='result'?result():roundScreen())+'</main>';
 if(effect==='enter'){
  app.querySelector('.split,.stage')?.classList.add('deal');
  app.querySelector('.passpic,.carp,.reveal-art,.hostnote,.poster')?.classList.add('spotlight');
 }else if(effect==='extra')app.querySelector('.third')?.classList.add('spotlight');
 if(restore){const n=Array.from(app.querySelectorAll('button[data-act]')).find(el=>el.dataset.act===restore&&!el.disabled);
  if(n){
   n.focus({preventScroll:true});
   if(effect==='pick')n.classList.add('picked');
  }
 }
 if(effect==='enter'&&persist&&!pop.open){
  const first=app.querySelector('.split,.stage');
  if(first){first.tabIndex=-1;first.focus({preventScroll:true})}
 }
 resumeClock();
 if(persist)save();
}
function htag(h){return '<div class="kicker">'+face(h)+'<div><div class="label">'+modes[h]+'</div><b>'+themes[h].host+'</b></div></div>'}
function twistPanel(g,c,h){
 const witness=esc(g.players[(g.pos+1)%g.players.length]);
 const tag=h==='finn'?'Vidne · '+witness:h==='connie'?'På medhør':'Ekstra stærk';
 const time=h==='finn'?'<p class="tiny">Når vidnet har talt, har fortælleren ti sekunder til at få historien til at passe.</p>'+
  '<div class="countdown"><div class="readout"><span id="clock" role="timer">10 sek.</span>'+
  '<progress id="clock-progress" aria-label="Tid tilbage" value="10000" max="10000"></progress></div>'+
  btn('timer','<span id="timerLabel">'+(g.ends?'Start forfra':'Start 10 sek.')+'</span>','side slim','tid')+'</div>':'';
 return '<div class="column compact carp"><span class="label">'+tag+'</span><p class="punch">'+esc(c.twist)+'</p>'+time+
  (g.extraProp?'<div class="third" role="status">'+prop(g.extraProp)+'<span>Få også <b>'+esc(g.extraProp)+'</b> med i historien.</span></div>':'')+
  (g.extra?'<p><strong>Fra bordet</strong> · '+esc(g.extra)+'</p>':'')+'</div><div class="row">'+
  btn('adlib',g.extra?'Ret detaljen':'Tilføj jeres egen detalje','side slim','skriv')+
  btn('addProp',g.extraProp?'Træk en anden':'Træk en ekstra ting','side slim','terning')+
  (g.extraProp?tbtn('undoProp','Fjern den ekstra ting','luk'):'')+'</div>';
}
function winChoice(n,i){
 const on=game.wins.has(i),points=game.points[i]+Number(on);
 return btn('win:'+i,'<span>'+esc(n)+'<small>'+points+' point'+(on?' · +1':'')+'</small></span>',
  'choice win-choice'+(on?' chosen':''),on?'tjek':'plus','aria-pressed="'+on+'"');
}
function roundScreen(){
 let g=game,c=g.card,h=c.host,who=esc(g.players[g.pos]),ns=g.players.length,turn=g.turn+1,sc='';
 let prog='<div class="row between"><b class="topname">'+(state==='pass'?'Omgang '+(1+Math.floor(g.turn/ns))+' af '+rounds:who+' fortæller')+'</b><span class="label">Tur '+turn+' af '+g.total+'</span></div><div class="prog" style="margin-top:11px"><i style="width:'+(100*turn/g.total)+'%"></i></div>';
 if(state==='pass'){
  sc='<div class="split pass new">'+picture(h,themes[h].host,'passpic')+'<div class="column">'+htag(h)+'<div class="label">Giv skærmen til</div><h1>'+who+'</h1><p>Kun du må se næste skærm. Læs din mission, og vælg to ting til din forklaring.</p>'+btn('see','Se min mission','btn','vis')+'</div></div>'
 }else if(state==='secret'){
  sc='<div class="split"><div class="column"><div class="turn-host">'+htag(h)+btn('hide','<span>Skjul</span>','text','skjul','aria-label="Skjul missionen"')+'</div><span class="label">Din hemmelige mission</span><h2>'+esc(c.scene)+'</h2><p class="punch">'+esc(c.secret)+'</p><p>Brug begge ting i din historie, uden at røbe svaret.</p></div><div class="pad column pile"><div class="row between"><h2>Vælg to ting</h2><span class="label" aria-live="polite">'+g.items.length+' / 2</span></div><div class="cards">'+c.items.map((s,i)=>{let on=g.items.includes(i);return btn('item:'+i,prop(s)+'<span>'+esc(s)+'</span>','choice object'+(on?' chosen':''),on?'tjek':'plus','aria-pressed="'+on+'" '+(!on&&g.items.length===2?'disabled':''))}).join('')+'</div><small>Tryk på en valgt ting for at skifte den ud.</small>'+btn('lock','Skjul svaret og vis bordet','btn','laas',g.items.length!==2?'disabled':'')+'</div></div>'
 }else if(state==='guess'||state==='twist'){
  let twist=state==='twist';
  sc='<section class="split"><div class="column">'+htag(h)+'<h2>'+esc(c.scene)+'</h2><div class="chips">'+g.items.map(i=>'<b>'+prop(c.items[i])+'<span>'+esc(c.items[i])+'</span>'+'</b>').join('<span>+</span>')+'</div>'+
  (twist?twistPanel(g,c,h):'<p>Forklar begge ting, og hold facit hemmeligt.'+(h==='connie'?' Spil et opdigtet opkald. Stop efter første sætning.':'')+'</p><div class="label">Idé til første replik</div><blockquote class="punch">'+esc(c.opening)+'</blockquote>')+'</div><div class="column pad pile"><span class="label">Bordet gætter</span><h2>'+esc(c.question)+'</h2><div class="answers">'+c.answers.map((s,i)=>'<div class="answer"><span class="num">'+(i+1)+'</span><b>'+esc(s)+'</b></div>').join('')+'</div><p class="tiny">Alle undtagen fortælleren viser 1, 2 eller 3 fingre samtidig.</p><div class="row">'+(!twist?btn('worse',promptText[h],'btn red grow',h==='finn'?'jeton':h==='connie'?'telefon':'flamme'):'')+btn('reveal',twist?'Afslør svaret':'Vis facit',twist?'btn grow':'off','vis')+'</div></div></section>';
 }else{
  sc='<div class="split"><div class="column">'+picture(h,themes[h].host,'reveal-art')+'<span class="label solved">'+icon('tjek')+' Svar '+(c.correct+1)+' var rigtigt</span><h1 class="important">'+esc(c.answers[c.correct])+'</h1><blockquote class="punch">'+esc(c.punch)+'</blockquote></div><div class="column pad"><h2>Hvem gættede rigtigt?</h2><p class="tiny">Markér de rigtige gæt. Hver markering giver ét point. Her ser I stillingen, som den bliver, når I fortsætter.</p><span class="tiny">Fortæller · '+who+' · '+g.points[g.pos]+' point</span><div class="cards">'+g.players.map((n,i)=>i===g.pos?'':winChoice(n,i)).join('')+'</div>'+btn('next',(turn<g.total?'Næste tur':'Se resultatet')+' · '+g.wins.size+' point','btn','frem')+'</div></div>';
 }
 return prog+sc+'<div class="bottom"><span class="label">'+esc(c.id)+' &nbsp; / &nbsp; '+(custom.includes(c)?'Eget kort':data.adult.includes(c)?'Under disken · 18+':themes[h].package)+'</span>'+tbtn('skip','Spring over','spring-over')+'</div>';
}
function ranks(preview=false){
 const totals=game.points.map((p,i)=>p+Number(preview&&game.wins.has(i)));
 const top=Math.max(...totals);
 return '<div class="column compact">'+game.players.map((n,i)=>({n,p:totals[i]})).sort((a,b)=>b.p-a.p).map(r=>'<div class="scoreline'+(r.p===top?' lead':'')+'"><span>'+esc(r.n)+'</span><b>'+r.p+' point</b></div>').join('')+'</div>'
}
function result(){
 let max=Math.max(...game.points),w=game.players.filter((_,i)=>game.points[i]===max);
 return '<div class="split new"><div class="column">'+picture('bjarne','Bjarne Brandvarm','hostnote')+'<div class="label">'+(w.length>1?'Delt sejr':'Aftenens vinder')+'</div><h1>'+(max?w.map(esc).join(' &amp; '):'Alle står lige!')+'</h1><p>»Det her fortæller vi ikke til nogen. Medmindre de spørger.«</p></div><div class="pad column"><h2>Resultat</h2>'+ranks()+btn('again','Spil igen','btn','omspil')+tbtn('setup','Skift spillere eller værter','indstillinger')+'</div></div>'
}
app.addEventListener('input',e=>{if(e.target.dataset.p!==undefined){names[+e.target.dataset.p]=e.target.value;save()}});
function action(e){
 let el=e.target.closest('button[data-act]');if(!el||!el.isConnected||el.disabled)return;
 let [a,b]=el.dataset.act.split(':'),g=game,i=Number(b);
 // Et registreret dobbeltklik må aldrig smide resultatet væk, heller ikke på en travl enhed.
 if(state==='result'&&e.detail>1&&['setup','again','home'].includes(a))return;
 switch(a){
 case 'close':pop.close();break;
 case 'help':help();break;
 case 'full':
  if(fullOk)(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
   .catch(()=>toast('Fuldskærm er ikke tilgængelig.'));
  break;
 case 'settings':settings();break;
 case 'preview':play(b);break;
 case 'sound':{
  audioOn=!audioOn;
  if(audioOn)play('valg');else audio?.pause();
  const control=app.querySelector('[data-act="sound"]');
  control.outerHTML=soundButton();
  if(pop.open)settings();
  else app.querySelector('[data-act="sound"]').focus({preventScroll:true});
  save();break;
 }
 case 'motion':motion=!motion;document.body.dataset.motion=motion?'on':'off';settings();save();break;
 case 'home':if(inGame())modal('Slut spillet?','<p>Point og fremskridt går tabt.</p>'+btn('quit','Afslut spillet')+tbtn('close','Spil videre'));else{game=null;goto('home')} break;
 case 'quit':game=null;goto('home');break;
 case 'about':modal(themes[b].host,picture(b,themes[b].host)+'<b>'+modes[b]+'</b><p>'+about[b]+'</p>'+btn('solo:'+b,'Vælg denne vært')+tbtn('all','Spil med alle tre'));break;
 case 'solo':mode=b;goto('setup');break;
 case 'all':mode='alle';goto('setup');break;
 case 'setup':game=null;goto('setup','kort');break;
 case 'adult':adult=!adult;play('valg');render('pick');break;
 case 'mode':mode=b;play('valg');render();break;
 case 'add':if(names.length<8){names.push('');render();app.querySelectorAll('input')[names.length-1]?.focus()}break;
 case 'remove':if(names.length>3){names.pop();render();if(names.length===3)app.querySelector('[data-act=add]').focus()}break;
 case 'rounds':rounds=i;render();break;
 case 'custom':customDialog();break;
 case 'source':source=b;customDialog();render();break;
 case 'clear':
  modal('Fjern egne kort?','<p>Fjern den lokale kopi af '+custom.length+' kort fra spillet? Din JSON-fil påvirkes ikke.</p>'+
   btn('removeCards','Fjern kortene','btn','slet')+tbtn('custom','Fortryd','fortryd'));break;
 case 'removeCards':
  custom=[];source='base';
  customDialog(saveCards()?'Den lokale kopi er fjernet.':'Browseren kunne ikke fjerne den gemte kopi.');
  render();break;
 case 'donecustom':pop.close();app.querySelector('[data-act=custom]')?.focus();break;
 case 'begin':case 'again':begin();break;
 case 'see':if(state==='pass'&&!document.hidden)goto('secret','valg');break;
 case 'hide':hideMission();break;
 case 'item':if(state!=='secret'||!Number.isInteger(i)||i<0||i>5)return;
  if(g.items.includes(i))g.items=g.items.filter(x=>x!==i);else if(g.items.length<2)g.items.push(i);play('valg');render('pick');break;
 case 'lock':if(state==='secret'&&g.items.length===2)goto('guess','laas');break;
 case 'worse':if(state==='guess')goto('twist',g.card.host);break;
 case 'addProp':{
  const blocked=new Set([...g.card.items,g.extraProp].map(keyProp));
  const options=Object.keys(data.props).filter(p=>!blocked.has(keyProp(p)));
  g.extraProp=options[Math.floor(Math.random()*options.length)];play('kort');render('extra');break;
 }
 case 'undoProp':g.extraProp='';render();app.querySelector('[data-act=addProp]').focus({preventScroll:true});break;
 case 'adlib':modal('Gør det endnu værre','<p>'+ownPrompt[g.card.host]+' Skriv her, eller sig det højt.</p><input id="customLine" type="text" autocomplete="off" placeholder="Jeres detalje" maxlength="140" aria-label="Jeres detalje" value="'+esc(g.extra)+'">'+btn('saveExtra','Brug detaljen')+tbtn('clearExtra','Fjern detaljen'));id('customLine').focus();break;
 case 'clearExtra':case 'saveExtra':g.extra=a==='clearExtra'?'':id('customLine').value.trim();pop.close();render();break;
 case 'timer':
  if(state==='twist'&&g.card.host==='finn'){
   g.ends=Date.now()+10000;
   id('timerLabel').textContent='Start forfra';
   resumeClock();save();
  }
  break;
 case 'score':modal(state==='points'?'Med jeres markeringer':'Point indtil nu',ranks(state==='points')+btn('close','Tilbage til spillet'));break;
 case 'skip':modal('Spring over?','<p>Ingen får point. Turen går videre til næste spiller.</p>'+btn('passed','Spring over')+tbtn('close','Fortryd'));break;
 case 'reveal':if(state==='guess'||state==='twist'){g.ends=null;goto('points','afsloer')}break;
 case 'win':if(state==='points'&&i!==g.pos&&Number.isInteger(i)&&i>=0&&i<g.players.length){if(g.wins.has(i))g.wins.delete(i);else g.wins.add(i);play('point');render('pick')}break;
 case 'next':advance(false);break;
 case 'passed':if(pop.open)advance(true);break;
 }
}
// Et dobbelttryk kan lande på en ny knap samme sted efter et skærmskift.
// Touch kan rapportere begge tryk som det første. Tastaturklik har detail 0.
let screenTap=null;
function handleTap(e){
 const physical=e.detail>0;
 const time=e.timeStamp;
 if(physical&&screenTap&&screenTap.stage===state&&
    (e.detail>1||time-screenTap.time<(state==='result'?700:340))&&
    Math.hypot(e.clientX-screenTap.x,e.clientY-screenTap.y)<=18){
  e.preventDefault();
  return;
 }
 const previous=state,turn=game?.turn;
 screenTap=null;
 action(e);
 if(physical&&(state!==previous||game?.turn!==turn)){
  screenTap={stage:state,time,x:e.clientX,y:e.clientY};
 }
}
app.addEventListener('click',handleTap);pop.addEventListener('click',handleTap);
pop.addEventListener('close',()=>{if(!pop.open)pop.replaceChildren()});
pop.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing||e.target.id!=='customLine')return;
 // Dialogen giver fokus tilbage til knappen. Enter må ikke også åbne den igen.
 e.preventDefault();
 if(!e.repeat)pop.querySelector('[data-act=saveExtra]').click();
});
document.addEventListener('fullscreenchange',()=>{
 if(pop.open&&id('volume'))settings();
});
function hideMission(){if(state==='secret')goto('pass')}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hideMission();audio?.pause()}
 else resumeClock();
});
window.addEventListener('blur',hideMission);
window.addEventListener('pagehide',hideMission);
document.addEventListener('freeze',hideMission);
window.addEventListener('pageshow',resumeClock);
restore();
render('enter',false);
