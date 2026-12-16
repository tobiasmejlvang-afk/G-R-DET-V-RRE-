'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
// Valgfri lokal browserprøve. Kræver Playwright med Chromium eller en installeret Edge.
const {chromium} = require('playwright');
const openBrowser=()=>chromium.launch(process.env.GDV_BROWSER ? {channel:process.env.GDV_BROWSER} : {});
const folder = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gdv-qa-'));
console.log('Rapporter og billeder i',folder);
const base = path.resolve(__dirname,'..');
const remote = process.env.GDV_URL;
const url = remote ? new URL(remote).href : pathToFileURL(path.resolve(base, process.env.GDV_FILE || 'Spil.html')).href;
const offline = !remote;
const ref = JSON.parse(fs.readFileSync(path.join(base, '06-Kort/kort.json'), 'utf8'));
const players = ['Anne-Sofie', 'Åge', 'Øyvind', 'Frank', 'Inger Marie', 'Kaj', 'Celina', 'Helene'];
const props = JSON.parse(fs.readFileSync(path.join(base, '05-Grafik/rekvisitter.json'), 'utf8'));
const sizes = [[360,800], [390,844], [412,915], [768,1024], [1280,800], [1366,768], [1480,924], [1920,1080]];
const parse = str => str.trim().normalize('NFC').toLocaleLowerCase('da-DK');
const reports = {};
const save = (key, data) => fs.writeFileSync(path.join(folder, key + '.json'), JSON.stringify(data, null, 2));
const images = path.join(folder, 'screens');
fs.mkdirSync(images, { recursive: true });

async function session(browser, test, mobile = true) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: mobile, hasTouch: mobile, locale: 'da-DK',
    deviceScaleFactor: 1, reducedMotion: 'reduce', offline
  });
  const p = await context.newPage();
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on('pageerror', e => { errors.push(e.message); console.error('PAGE', e); });
  p.on('requestfailed', r => errors.push('Failed request ' + r.url().slice(0, 100)));
  p.on('request', r => { if (/^https?:/i.test(r.url()) && (offline || new URL(r.url()).origin!==new URL(url).origin)) errors.push('Unexpected remote URL ' + r.url()); });
  const stage = async name => {
    await p.locator('body[data-stage="' + name + '"]').waitFor({ state: 'attached' });
  };
  const a = (act, scope = '#app') => p.locator(scope + ' [data-act="' + act + '"]');
  let allowed = 0;
  const click = async (act, scope = '#app', touch = mobile) => {
    const wait = allowed - Date.now();
    if (wait > 0) await p.waitForTimeout(wait);
    await a(act, scope)[touch ? 'tap' : 'click']();
    if (/^(begin|again|see|lock|worse|reveal|next|passed|quit)$/.test(act)) allowed = Date.now() + 435;
  };
  const snap = async () => p.evaluate(() => ({
    state, owned: game?.items, host: game?.card.host, points: game?.points, pos: game?.pos, id: game?.card.id,
    turn: game?.turn, more: game?.extraProp, custom: game?.extra, correct: game?.card.correct,
    players: game?.players, total: game?.total, left: game?.seconds
  }));
  const setup = async (n = 3, laps = 1, host = 'alle') => {
    const count = () => p.locator('input[data-p]').count();
    for (let i = await count(); i < n; i++) await click('add');
    for (let i = await count(); i > n; i--) await click('remove');
    assert.equal(await count(), n);
    for (let i = 0; i < n; i++) await p.locator('[data-p="' + i + '"]').fill(players[i]);
    await click('mode:' + host);
    await click('rounds:' + laps);
    assert.equal(await a('mode:' + host).getAttribute('aria-pressed'), 'true');
    assert.equal(await a('rounds:' + laps).getAttribute('aria-pressed'), 'true');
  };
  const print = async name => {
    await p.screenshot({path: path.join(images, name + '.png'), fullPage:true, animations: 'disabled', timeout: 30000});
  };
  try {
    const start = Date.now();
    const response=await p.goto(url, { timeout: 90000 });
    if (!offline) assert.equal(response.status(),200);
    assert.equal(await p.locator('meta[name=application-version]').getAttribute('content'),'1.1.1');
    await stage('home');
    const stats = reports[test.name] = {browser: browser.version(), offline, loadMs: Date.now() - start};
    await test({p, a, snap, stage, setup, click, print, stats});
    assert.deepEqual(errors, []);
    console.log('PASS', test.name, JSON.stringify(stats).slice(0, 950));
    save(test.name, stats);
  } catch (e) {
    const report = {error:e.stack.slice(0,1000),state:await snap().catch(()=>null),audio:await p.evaluate(()=>globalThis.measuredAudio?.map(({el,playing,error})=>({playing,error,paused:el.paused,state:el.readyState}))).catch(()=>null)};
    console.error('FAIL', test.name,report);
    save(test.name+'-error',report);
    await print(test.name + '-problem').catch(() => {});
    process.exitCode = 1;
  } finally { await context.close(); }
}

async function gameFlow({p, a, snap, stage, setup, click, print, stats}) {
  const cdp=await p.context().newCDPSession(p);
  const hide = async c => {
    const body = await p.locator('#app').textContent();
    assert.ok(!body.includes(c.secret) && !body.includes(c.punch), 'Mission or punch leaked ' + c.id);
    assert.equal(await p.locator('.solved, .important').count(), 0);
  };
  const detail = 'Åses <b>blåbær</b> & en “sprød” måne!';
  await click('help');
  await p.locator('#pop[open]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('#pop[open]').waitFor({state:'detached'});
  await click('setup');
  await setup();
  await click('begin');
  const points = [0,0,0];
  const hosts = new Set();
  stats.played = [];
  for (let turn = 0; turn < 3; turn++) {
    await stage('pass');
    const start = await snap(), c = ref.find(c => c.id === start.id);
    assert.ok(c);
    assert.equal(start.pos, turn);
    assert.deepEqual(start.players, players.slice(0, 3));
    assert.deepEqual(start.owned, []);
    assert.ok(!start.more && !start.custom);
    hosts.add(c.host);
    await hide(c);
    await click('see');
    await stage('secret');
    const text = await p.locator('#app').textContent();
    for (const word of [c.scene, c.secret, players[turn]]) assert.ok(text.includes(word), word);
    assert.ok(await a('lock').isDisabled());
    await click('item:0');
    assert.ok(await a('lock').isDisabled());
    assert.equal(await a('item:0').getAttribute('aria-pressed'), 'true');
    if (!turn) {
      await p.reload();
      await stage('pass');
      await hide(c);
      assert.deepEqual((await snap()).owned, [0]);
      await click('see');
      await stage('secret');
      assert.equal(await a('item:0').getAttribute('aria-pressed'), 'true');
      await p.evaluate(() => {
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden; delete document.visibilityState;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await stage('pass');
      await hide(c);
      await click('see');
      await click('item:3');
      await click('item:3');
      assert.ok(await a('lock').isDisabled());
      stats.privateResume = true;
    }
    await click('item:2');
    assert.ok(await a('item:4').isDisabled());
    assert.ok(await a('lock').isEnabled());
    await click('lock');
    await stage('guess');
    await hide(c);
    assert.deepEqual(await p.locator('.answer b').allTextContents(), c.answers);
    assert.deepEqual(await p.locator('.chips b span').allTextContents(), [c.items[0], c.items[2]]);
    for (const word of [c.question, c.opening, c.scene]) assert.ok((await p.locator('#app').textContent()).includes(word), word);
    // Generate the markup twice, changing only the answer index in a temporary
    // in-memory card. Never write the substituted answer or render it on screen.
    const invariant = async () => assert.ok(await p.evaluate(() => {
      const current = game.card, html = roundScreen();
      try {
        game.card = {...current, correct:(current.correct + 1) % 3};
        return html === roundScreen();
      } finally { game.card = current; }
    }), 'Public HTML depends on answer ID');
    await invariant();
    await click('worse');
    await stage('twist');
    assert.ok((await p.locator('#app').textContent()).includes(c.twist));
    await click('adlib');
    await p.locator('#customLine').fill(detail);
    await click('saveExtra','#pop');
    assert.ok((await p.locator('#app').textContent()).includes(detail));
    await click('adlib');
    await click('clearExtra', '#pop');
    assert.ok(!(await p.locator('#app').textContent()).includes(detail));
    await click('adlib');
    await p.locator('#customLine').fill(detail);
    await p.keyboard.press('Enter');
    assert.equal((await snap()).custom, detail);
    if(await p.locator('#pop[open]').count()) {
      stats.enterReopened = (stats.enterReopened||0)+1;
      await p.keyboard.press('Escape');
    }
    await click('addProp');
    const first = (await snap()).more;
    await click('addProp');
    const second = (await snap()).more;
    assert.notEqual(parse(first),parse(second));
    for (const name of [first,second]) {
      assert.ok(props.some(p => parse(name)===parse(p.name)));
      assert.ok(!c.items.map(parse).includes(parse(name)));
    }
    await click('undoProp');
    assert.ok(!(await snap()).more);
    await click('addProp');
    const extra = (await snap()).more;
    await invariant();
    if (c.host === 'finn') {
      const notice = await p.locator('.carp').textContent();
      assert.ok(players.slice(0,3).some((name, i) => i !== turn && notice.includes(name)), 'Missing witness');
      await click('timer');
      const until = await p.evaluate(() => game.ends);
      // Simulate a throttled main thread to distinguish wall time from tick counting.
      await p.evaluate(() => {const t = performance.now() + 2250; while (performance.now() < t) {}});
      await p.waitForTimeout(300);
      assert.ok((await snap()).left <= 8);
      await p.reload();
      await stage('twist');
      const resumed = await snap();
      assert.equal(resumed.more, extra);
      assert.equal(resumed.custom, detail);
      assert.equal(resumed.id, c.id);
      assert.ok(resumed.left <= 8);
      await p.waitForFunction(() => game.seconds === 0, undefined, {timeout: 12500});
      const late = await p.evaluate(end => Date.now() - end, until);
      assert.ok(late >= 0 && late < 4000, 'Timer drift in ms: ' + late);
      stats.timerAfterReloadMs = late;
    }
    await hide(c);
    await click('reveal');
    await stage('points');
    const revealed = await p.locator('#app').textContent();
    assert.ok(revealed.includes(c.answers[c.correct]) && revealed.includes(c.punch));
    assert.equal(await a('win:' + turn).count(),0);
    const player = [1, 0, 0][turn];
    if (turn < 2) {
      await click('win:' + player);
      assert.equal(await a('win:' + player).getAttribute('aria-pressed'), 'true');
      points[player]++;
    } else await p.waitForTimeout(450);
    await p.evaluate(()=>{
      if (!window.qaClicks) {
        window.qaClicks=[];
        document.addEventListener('click',e=>window.qaClicks.push([e.target.closest('[data-act]')?.dataset.act,e.detail,e.clientX,e.clientY,state,e.timeStamp]),true);
      }
      window.qaClicks.length=0;
    });
    await p.waitForTimeout(500);
    // Flere sekventielle Playwright-kald kan ligge mange sekunder fra hinanden
    // på en langsom maskine. Send fire touch-hændelser samlet med 130 ms
    // mellem trykkene. Chromium afgør selv, hvad der rammes på anden skærm.
    await a('next').scrollIntoViewIfNeeded();
    const box=await a('next').boundingBox();
    const x=Math.floor(box.x+box.width/2),y=Math.floor(box.y+box.height/2);
    const t=Date.now()/1000;
    await Promise.all(['touchStart','touchEnd','touchStart','touchEnd'].map((type,i)=>cdp.send('Input.dispatchTouchEvent',{
      type, touchPoints:type==='touchStart'?[{x,y}]:[], timestamp:t+i*.065
    })));
    await p.waitForTimeout(600);
    const hits=await p.evaluate(()=>window.qaClicks);
    console.log('Turn',turn,JSON.stringify(hits));
    assert.equal(hits[0]?.[0],'next');
    assert.equal(hits.length,2);
    assert.ok(Math.abs(hits[1][5]-hits[0][5]-130)<5);
    const nextState = await snap();
    assert.equal(nextState.state, turn===2 ? 'result':'pass');
    assert.deepEqual((await snap()).points, points);
    stats.played.push({id:c.id, host:c.host, correct:c.correct+1, points:points.slice()});
    await p.waitForTimeout(450);
  }
  assert.equal(hosts.size,3);
  assert.match(await p.locator('#app').textContent(), /delt sejr/i);
  assert.deepEqual(points,[1,1,0]);
  assert.equal(await p.locator('.scoreline').count(),3);
  assert.equal(await p.locator('body').getAttribute('data-host'),'bjarne');
  await print('shared-win');
  await p.reload();
  await stage('result');
  assert.deepEqual((await snap()).points,[1,1,0]);
  await p.waitForTimeout(600);
  await click('again');
  await stage('pass');
  assert.deepEqual((await snap()).points,[0,0,0]);
  assert.deepEqual((await snap()).players,players.slice(0,3));
  await click('skip');
  await click('passed','#pop');
  assert.equal((await snap()).pos,1);
  assert.deepEqual((await snap()).points,[0,0,0]);
  await click('home');
  await click('quit','#pop');
  await stage('home');
  assert.ok(!stats.enterReopened, 'Entered detail re-opened modal on ' + stats.enterReopened + ' turn(s)');
}

async function deckFlow({p, stage, stats}) {
  const expected = Object.fromEntries(ref.map(c=>[c.id,c]));
  const seen = new Set();
  stats.placements = 0;
  for (const host of ['bjarne','finn','connie']) {
    // Click through each complete host deck in the browser document. Deliberate
    // keyboard-style activations (detail 0) do not simulate real touch here.
    const report = await p.evaluate(async ({host, expected}) => {
      const ensure = (ok, msg) => {if (!ok) throw Error(host + ' / ' + state + ' / ' + msg);};
      const button = k => document.querySelector('#app [data-act="' + k + '"]');
      const act = k => {
        const b = button(k);
        ensure(b && !b.disabled,'no enabled ' + k);
        b.click();
      };
      const cards = [];
      act('setup');
      act('mode:' + host);
      while (document.querySelectorAll('input[data-p]').length < 6) act('add');
      act('rounds:2');
      act('begin');
      const norm = s=>s.trim().normalize('NFC').toLocaleLowerCase('da-DK');
      const byName = new Map(Object.entries(data.props).map(([name,uri])=>[norm(name),uri]));
      for (let i=0; i<12; i++) {
        ensure(state==='pass' && game.card.host===host && game.pos===i%6, 'host/seat');
        const card = expected[game.card.id];
        ensure(card && !cards.includes(card.id), 'duplicate card ' + game.card.id);
        cards.push(card.id);
        act('see');
        ensure(state==='secret' && document.querySelector('#app').textContent.includes(card.secret), 'no secret');
        const pics = [];
        for(let j=0; j<6; j++) {
          const item = button('item:'+j), img=item.querySelector('img');
          const s = card.items[j];
          ensure(item.textContent.includes(s), card.id+' wrong label '+s);
          ensure(img && img.src===byName.get(norm(s)), card.id+' wrong image '+s);
          pics.push(img);
        }
        await Promise.all(pics.map(img=>img.decode()));
        ensure(pics.every(img=>img.naturalWidth && img.naturalHeight), 'image decode');
        act('item:0'); act('item:5'); act('lock');
        ensure(state==='guess' && !document.querySelector('#app').textContent.includes(card.secret), 'secret visible');
        const list = [...document.querySelectorAll('.answer b')].map(e=>e.textContent);
        ensure(JSON.stringify(list)===JSON.stringify(card.answers), 'wrong answers on ' + card.id);
        if (i%2) act('worse');
        act('reveal');
        ensure(state==='points' && document.querySelector('#app').textContent.includes(card.punch), 'punch missing');
        ensure(document.querySelector('.important').textContent===card.answers[card.correct], 'reveal mismatch '+card.id);
        ensure(!button('win:' + game.pos), 'self scoring');
        act('win:'+((game.pos+1)%6)); act('next');
      }
      ensure(state==='result' && game.points.every(n=>n===2), 'result');
      return cards;
    }, {host, expected});
    for (const id of report) seen.add(id);
    stats[host] = report;
    stats.placements += report.length * 6;
    await stage('result');
    assert.equal(await p.locator('body').getAttribute('data-host'), 'bjarne');
  }
  assert.equal(seen.size,36);
  assert.equal(stats.placements,216);
}

async function measure() {
  await document.fonts.ready;
  await Promise.all([...document.images].filter(el=>el.offsetWidth).map(p=>p.decode()));
  window.scrollTo(0,0);
  const rect = el=>el.getBoundingClientRect();
  const visible = el=>el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility!=='hidden';
  const describe = el=>el.dataset.act || (el.tagName+'.'+el.className+' '+el.innerText?.trim().slice(0,30));
  const nodes = [...document.querySelectorAll('main, main *, dialog[open] *')].filter(el=>el instanceof HTMLElement&&visible(el));
  const interactive = nodes.filter(el=>el.matches('button,a,input:not([type="hidden"]),select'));
  const small = interactive.filter(el=>rect(el).width < 47.95 || rect(el).height < 47.95)
    .map(el=>[describe(el),Math.round(rect(el).width),Math.round(rect(el).height)]);
  const offscreen = nodes.filter(el=>el.matches('button,a,input,h1,h2,.answer,.punch,p,.scoreline,img') &&
    (rect(el).left < -1 || rect(el).right > innerWidth+1)).map(describe);
  const clipped = nodes.filter(el=>el.innerText && !el.matches('input,textarea') &&
    ((el.scrollWidth>el.clientWidth+2 && /clip|hidden/.test(getComputedStyle(el).overflowX)) ||
     (el.scrollHeight>el.clientHeight+2 && /clip|hidden/.test(getComputedStyle(el).overflowY)))).map(describe);
  const overlaps = [];
  for (let i=0; i<interactive.length; i++) {
    const a=rect(interactive[i]);
    for(let j=0;j<i;j++){
      const b=rect(interactive[j]);
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)
        overlaps.push(describe(interactive[i])+' / '+describe(interactive[j]));
    }
  }
  return { w:innerWidth, h:innerHeight, pageH:document.documentElement.scrollHeight,
    overflow:document.documentElement.scrollWidth-innerWidth,
    small,offscreen,clipped,overlaps, images:[...document.images].filter(visible).length };
}

async function layout({p, click, print, setup, stats, snap}) {
  const rows = [];
  const data = async (label, focus) => {
    for(const [width,height] of sizes) {
      await p.setViewportSize({width,height});
      const row = {label, ...await p.evaluate(measure)};
      rows.push(row);
      assert.equal(row.w, width);
      if (width===390 || width===1480 || focus.includes(width)) await print(width + '-' + label);
    }
    console.log('Measured',label,'at',sizes.length,'sizes');
    save('metrics',rows);
  };
  await data('home',[360,768,1920]);
  await click('setup');
  await setup(8,1);
  await p.locator('input[data-p="0"]').fill('Mellemnavn Østergaard Å');
  await data('setup',[360,412,1366]);
  await click('begin');
  await data('pass',[360]);
  for (let t=0;t<3;t++) {
    const h=(await snap()).host;
    await click('see');
    await click('item:0');
    await click('item:5');
    await data(h+'-secret',t===0?[360,1280]:[]);
    await click('lock');
    await data(h+'-guess',t===1?[412,768]:[]);
    await click('worse');
    await click('addProp');
    await click('adlib');
    await p.locator('#customLine').fill('Vi er to på en cykel med firkantede hjul, og togføreren vil have billet for alle fire hjørner. Husk at vise dit rejsekort!');
    await click('saveExtra','#pop');
    await data(h+'-twist',t===2?[360,1366]:[]);
    await click('reveal');
    await click('win:7');
    if(!t) await data('points',[768,1920]);
    await click('next');
  }
  for(let n=3;n<8;n++){
    await click('skip');
    await click('passed','#pop');
  }
  await data('result',[360,1280]);
  stats.measurements = rows.length;
  const defects = rows.filter(r=>r.overflow>1 || r.offscreen.length || r.clipped.length || r.overlaps.length);
  stats.small = [...new Set(rows.flatMap(r=>r.small.map(x=>x[0])))];
  if(defects.length) console.log('Measured issues',JSON.stringify(defects.slice(0,3)));
  assert.equal(defects.length,0);
}

async function optional({p,stage,stats,print}) {
  const result = await p.evaluate(() => {
    const ensure = (ok,msg) => {if(!ok)throw Error(msg)};
    const get = k=>document.querySelector('#app [data-act="'+k+'"]');
    const act = k=>{const el=get(k);ensure(el&&!el.disabled,'missing '+k+' / '+state);el.click()};
    const name = (n,v)=>{
      const el=document.querySelector('[data-p="'+n+'"]');
      el.value=v;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    };
    const extra = new Set(data.adult.map(c=>c.id));
    const base = new Set(data.cards.map(c=>c.id));
    ensure(extra.size && extra.size===data.adult.length&&!data.cards.some(c=>extra.has(c.id)),'IDs');
    act('setup');
    ensure(!adult&&get('adult').getAttribute('aria-pressed')==='false','optional not default');
    ensure(poolForGame().length===base.size&&poolForGame().every(c=>base.has(c.id)),'restricted pool');
    act('adult');
    ensure(adult&&get('adult').getAttribute('aria-pressed')==='true','option state');
    ensure(poolForGame().length===base.size+extra.size,'extra count');
    for (const host of ['finn','connie','bjarne']) {
      act('mode:'+host);
      ensure(poolForGame().every(c=>c.host===host),'filter '+host);
      for (const c of data.adult.filter(c=>c.host===host))ensure(poolForGame().some(x=>x.id===c.id),'missing '+c.id);
    }
    act('mode:alle');
    name(0,'Gorm');name(1,'  GORM ');act('begin');
    ensure(state==='setup','duplicate name accepted');
    name(1,'Else');
    act('rounds:3');
    for (let i=3;i<8;i++)act('add');
    ensure(get('add').disabled,'too many allowed');
    act('begin');
    ensure(game.players.at(-1)==='Spiller 8','blank names');
    const seen=new Set(), extras=new Set();
    for(let i=0;i<24;i++){
      const c=game.card;
      ensure(!seen.has(c.id),'duplicate '+c.id);
      seen.add(c.id);
      if(extra.has(c.id))extras.add(c.id);
      act('see');act('item:0');act('item:4');act('lock');act('worse');act('addProp');
      ensure([...document.querySelectorAll('.answer b')].map(e=>e.textContent).join('|')===c.answers.join('|'),'answers');
      act('reveal');
      ensure(document.querySelector('.important').textContent===c.answers[c.correct],'correct');
      act('win:'+((game.pos+1)%8));act('next');
    }
    ensure(state==='result'&&game.points.every(n=>n===3),'result');
    act('setup');
    if(adult)act('adult');
    ensure(!adult&&poolForGame().every(c=>!extra.has(c.id)),'optional off');
    return {extraTotal:extra.size,extraDrawn:extras.size,turns:seen.size};
  });
  Object.assign(stats,result);
  await stage('setup');
  await p.reload();
  await stage('setup');
  assert.equal(await p.evaluate(()=>adult),false);
  await p.evaluate(()=>localStorage.setItem('gdv.game.v1','{invalid'));
  await p.reload();
  await stage('home');
  assert.equal(await p.evaluate(()=>game),null);
  stats.badSaveRecovery=true;
}

async function devices({p,a,click,stage,setup,stats}) {
  const full = a('full');
  if(await p.evaluate(()=>document.fullscreenEnabled)) {
    await full.click();
    await p.waitForFunction(()=>!!document.fullscreenElement);
    await full.click();
    await p.waitForFunction(()=>!document.fullscreenElement);
    stats.fullscreen = true;
  } else stats.fullscreen = 'unavailable';
  await p.evaluate(()=>{
    globalThis.measuredAudio = [];
    const start = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(...args) {
      const record = {el:this,playing:false,error:null};
      globalThis.measuredAudio.push(record);
      return start.apply(this,args).then(()=>record.playing=true).catch(e=>{record.error=e.message;throw e;});
    };
  });
  await click('settings');
  const previews = p.locator('#pop [data-act^="preview:"]');
  if (!await p.evaluate(()=>audioOn)) await click('sound','#pop');
  const volume = p.locator('#volume');
  await volume.focus();
  await p.keyboard.press('Home');
  await p.keyboard.press('PageUp');
  const saved = Number(await volume.inputValue());
  assert.ok(saved>0 && saved<100);
  assert.equal(await previews.count(),9);
  const initial = await p.evaluate(()=>measuredAudio.length);
  for (const id of await previews.evaluateAll(els=>els.map(e=>e.dataset.act))) {
    await click(id, '#pop');
    await p.waitForFunction(count=>measuredAudio.length>count && (measuredAudio.at(-1).playing||measuredAudio.at(-1).error),initial);
  }
  const audio = await p.evaluate(start=>measuredAudio.slice(start).map(({el,playing,error})=>({
    playing,error,paused:el.paused,vol:el.volume,duration:el.duration
  })),initial);
  assert.equal(audio.length,9);
  assert.ok(audio.every(r=>r.playing&&!r.error&&Math.abs(r.vol*100-saved)<0.05));
  assert.ok(audio.slice(0,-1).every(r=>r.paused));
  stats.sounds=audio.length;
  stats.volume=saved;
  await click('sound','#pop');
  assert.ok(await p.evaluate(()=>!audioOn&&measuredAudio.every(r=>r.el.paused)));
  await click('motion','#pop');
  await p.keyboard.press('Escape');
  await p.reload();
  await stage('home');
  await click('settings');
  assert.equal(Number(await volume.inputValue()),saved);
  await p.keyboard.press('Escape');
  await a('setup').focus();
  await p.keyboard.press('Enter');
  await setup(3,1,'finn');
  await click('begin');
  await a('see').focus();
  await p.keyboard.press('Enter');
  await stage('secret');
  for (const id of ['item:1','item:3']) {
    await a(id).focus();
    await p.keyboard.press('Space');
    assert.equal(await a(id).getAttribute('aria-pressed'),'true');
    assert.equal(await p.evaluate(()=>document.activeElement?.dataset.act),id);
  }
  stats.keyboard=true;
}

(async()=>{
  const browser=await openBrowser();
  try {
    const list=process.argv.slice(2);
    for (const fn of [gameFlow, devices, deckFlow, optional, layout]) {
      if(!list.length||list.includes(fn.name)) await session(browser,fn,![devices,deckFlow].includes(fn));
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
