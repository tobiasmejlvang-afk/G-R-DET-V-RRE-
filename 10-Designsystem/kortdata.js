/* Fælles format for spillets og værkstedets JSON. Ingen browserafhængigheder. */
(function (root) {
  'use strict';
  const maxBytes = 2 * 1024 * 1024;
  const maxCards = 300;
  const limits = Object.freeze({scene:60, secret:90, items:20, question:57, answers:36, opening:110, twist:143, punch:115});
  const hosts = new Set(['bjarne','finn','connie']);
  const labels = {scene:'Situation',secret:'Hemmelig mission',items:'Rekvisit',question:'Spørgsmål',
    answers:'Svar',opening:'Åbningsreplik',twist:'Benspænd',punch:'Slutreplik'};
  const key = text => text.trim().replace(/\s+/gu,' ').normalize('NFC').toLocaleLowerCase('da-DK');
  function validate(cards) {
    if (!Array.isArray(cards) || cards.length<1 || cards.length>maxCards)
      throw Error('Vælg en JSON-fil med mellem 1 og 300 kort.');
    const seen = new Set();
    return cards.map((x,index) => {
      const problem = reason => { throw Error('Kort '+(index+1)+' · '+reason); };
      if (!x || !hosts.has(x.host)) problem('Vælg Bjarne, Finn eller Connie som vært.');
      if (typeof x.id!=='string' || !/^[BFC]\d{2,3}$/.test(x.id) || !Number(x.id.slice(1)) ||
          !x.id.startsWith(x.host[0].toUpperCase()))
        problem('Brug værtens forbogstav og to eller tre cifre, fx B01.');
      if (seen.has(x.id)) problem('ID’et '+x.id+' er brugt flere gange.');
      seen.add(x.id);
      if (![0,1,2].includes(x.correct)) problem('Vælg ét af de tre svar som facit.');
      function string(value,k) {
        if (typeof value!=='string' || !value.trim() || value.length>limits[k] || /[\u0000-\u001f\u007f]/.test(value))
          problem(labels[k]+' skal være på 1–'+limits[k]+' tegn uden linjeskift.');
        return value.trim();
      }
      const result = {id:x.id, host:x.host, correct:x.correct};
      for (const k of Object.keys(limits)) {
        const length = k==='items'?6:k==='answers'?3:0;
        if (!length) result[k]=string(x[k],k);
        else {
          const message = k==='items'?'Skriv seks forskellige rekvisitter.':'Skriv tre forskellige svar.';
          if (!Array.isArray(x[k]) || x[k].length!==length) problem(message);
          const parts = Array.from(x[k],value=>string(value,k));
          if (new Set(parts.map(key)).size!==length) problem(message);
          result[k] = parts;
        }
      }
      return result;
    });
  }
  function parse(text) {
    if (new TextEncoder().encode(text).length>maxBytes) throw Error('Kortfilen må højst fylde 2 MB.');
    let data;
    try { data=JSON.parse(text.replace(/^\uFEFF/,'')); }
    catch { throw Error('Ugyldig JSON. Vælg en kortfil fra Kortværkstedet.'); }
    return validate(data);
  }
  function serialize(records) {
    const raw = JSON.stringify(validate(records),null,2);
    if (new TextEncoder().encode(raw).length>maxBytes) throw Error('Del kortene op i filer på højst 2 MB.');
    return raw;
  }
  root.GDV=Object.freeze({validate,parse,serialize,maxBytes,maxCards,limits,key,isStandalone:false});
})(globalThis);
