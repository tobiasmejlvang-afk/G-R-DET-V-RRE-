'use strict';
(() => {
  const page = document.querySelector('#install-page');
  const get = id => document.getElementById(id);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const android = /Android/i.test(navigator.userAgent);
  const inApp = /; wv\)|FBAN|FBAV|Instagram|ChatGPT/i.test(navigator.userAgent);
  const samsung = /SamsungBrowser/i.test(navigator.userAgent);
  const local = location.protocol === 'file:';
  let promptEvent = null;
  let installed = standalone;
  function showInstall() {
    document.documentElement.classList.toggle('gdv-installed', installed);
    if (!page) return;
    get('native').hidden = !promptEvent || installed;
    get('instructions').hidden = installed;
    get('installed').hidden = !installed;
    if (installed) get('play').classList.add('primary');
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    showInstall();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    showInstall();
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-install]');
    if (!button || !promptEvent || installed) return;
    event.preventDefault();
    const current = promptEvent;
    promptEvent = null;
    try {
      await current.prompt();
      await current.userChoice;
    } catch {
      if (!page) location.assign(button.href);
    } finally { showInstall(); }
  });
  showInstall();
  if (page) {
    const link = local ? 'https://tobiasmejlvang-afk.github.io/G-R-DET-V-RRE-/Installer.html' : new URL('Installer.html',location.href).href;
    get('address').value = link;
    get('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        get('copy').textContent = 'Link kopieret';
      } catch {
        get('address').hidden = false;
        get('address').select();
        get('copy').textContent = 'Markér og kopiér linket';
      }
    };
    if (android && link.startsWith('https://')) {
      const open = get('chrome');
      open.href = 'intent://' + link.slice(8) + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(link) + ';end';
      open.hidden = false;
    }
    get('embedded').open = inApp || local;
    if (samsung) get('samsung').open = true;
  }
  if (local) {
    document.documentElement.classList.add('gdv-file');
    if (page) get('ready').textContent = 'Åbn linket i Chrome for at installere spillet.';
    return;
  }
  const status = (message, state) => {
    if (!page) return;
    get('ready').textContent = message;
    get('ready').dataset.state = state;
    get('retry').hidden = state !== 'error';
  };
  if (!('serviceWorker' in navigator) || !isSecureContext) {
    status('Åbn siden i en almindelig Chrome-fane for at gemme spillet offline.', 'unsupported');
    return;
  }
  if (page) get('retry').onclick = () => location.reload();
  const failure = () => status('Spillet blev ikke gemt offline. Tjek forbindelsen og ledig plads.', 'error');
  const timeout = page ? setTimeout(failure, 90000) : 0;
  navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'}).then(async registration => {
    if (!page) return;
    const pending = registration.installing;
    if (pending) pending.addEventListener('statechange', () => {
      if (pending.state === 'redundant' && !registration.active) failure();
    });
    const ready = await navigator.serviceWorker.ready;
    if (ready.scope !== new URL('./', location.href).href) throw new Error('Forkert spilmappe');
    const game = await caches.match(new URL('Spil.html', location.href).href);
    if (!game?.ok) throw new Error('Spil mangler');
    clearTimeout(timeout);
    status('Klar til at spille offline', 'ready');
  }).catch(() => { clearTimeout(timeout); failure(); });
})();
