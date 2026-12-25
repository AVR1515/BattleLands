/* Iconos de la interfaz en SVG (dibujados por código). Evita los emojis de iOS/Android, que cambian de aspecto según el sistema. */
const IC = {
  pause: '<rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/>',
  play: '<path d="M8 4.8v14.4a1 1 0 0 0 1.5.9l11-7.2a1 1 0 0 0 0-1.7l-11-7.2A1 1 0 0 0 8 4.8z"/>',
  sound: '<path d="M3 9.5v5h3.6l4.9 4V5.5l-4.9 4z"/><path d="M14.5 8.6a4.6 4.6 0 0 1 0 6.8M17.2 6a8.4 8.4 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  mute: '<path d="M3 9.5v5h3.6l4.9 4V5.5l-4.9 4z"/><path d="M15 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  full: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  exitfull: '<path d="M9 4v4a1 1 0 0 1-1 1H4M20 9h-4a1 1 0 0 1-1-1V4M15 20v-4a1 1 0 0 1 1-1h4M4 15h4a1 1 0 0 1 1 1v4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M12 3.5l8 9h-5v8h-6v-8H4z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  minus: '<path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  home: '<path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.5h4.5V14h3v5.5H18V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  eye: '<path d="M1.8 12S6 5.2 12 5.2 22.2 12 22.2 12 18 18.8 12 18.8 1.8 12 1.8 12z" fill="#f4eaff" stroke="#2a1348" stroke-width="1.4"/><circle cx="12" cy="12" r="4.4" fill="#9b4dff" stroke="#2a1348" stroke-width="1.2"/><circle cx="12" cy="12" r="2" fill="#1a0a30"/><circle cx="10.6" cy="10.6" r="1" fill="#fff"/>',
  meteor: '<path d="M21 3c-5 1-9 3-12 6l-2.5 2.5 6 6L15 15c3-3 5-7 6-12z" fill="#ff8a2a" stroke="#4a1a05" stroke-width="1.3" stroke-linejoin="round"/><path d="M17.5 6.5c-3 .6-5.6 2-7.8 4.2" fill="none" stroke="#ffe08a" stroke-width="1.6" stroke-linecap="round"/><path d="M3 21l5-5M3 15l3.5-3.5M9 21l3.5-3.5" stroke="#ffd24a" stroke-width="2" stroke-linecap="round"/>',
  bolt: '<path d="M13.5 2L5 13.5h5.5L9 22l9.5-12H13z" fill="#ffd93a" stroke="#6a3d00" stroke-width="1.4" stroke-linejoin="round"/><path d="M12.6 5.5L8.5 11.5h3" fill="none" stroke="#fff6c0" stroke-width="1.2" stroke-linecap="round"/>',
  reload: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 4v4.5H15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  restart: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 4v4.5H15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  gear: '<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.4 2.8h3.2l.5 2.4 1.7.7 2-1.4 2.3 2.3-1.4 2 .7 1.7 2.4.5v3.2l-2.4.5-.7 1.7 1.4 2-2.3 2.3-2-1.4-1.7.7-.5 2.4h-3.2l-.5-2.4-1.7-.7-2 1.4-2.3-2.3 1.4-2-.7-1.7-2.4-.5v-3.2l2.4-.5.7-1.7-1.4-2 2.3-2.3 2 1.4 1.7-.7z"/>',
  help: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4.2 2.4c-.9.6-1.5 1.1-1.5 2.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.4"/>',
  door: '<path d="M5 3.5h9a1 1 0 0 1 1 1V8M15 16v3.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 12h11m-3.5-3.5L21 12l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.7 6.8-.8z" stroke-linejoin="round"/>',
  sword: '<path d="M20.5 3.5l-1 5.5-9 9-3.5-3.5 9-9z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M6.5 14.5l-3 3 1.5 1.5 3-3M4 20l-1 1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  skull: '<path d="M12 2.8c-4.6 0-8 3-8 7.2 0 2.6 1.3 4.4 3 5.5V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.5c1.7-1.100 3-2.900 3-5.500 0-4.200-3.400-7.200-8-7.200z"/><circle cx="8.8" cy="11" r="2.1" fill="#1a0e04"/><circle cx="15.2" cy="11" r="2.1" fill="#1a0e04"/><path d="M10.5 16v3M13.500 16v3" stroke="#1a0e04" stroke-width="1.4"/>',
  castle: '<path d="M3 21V8h3V5h2v3h2V5h2v3h2V5h2v3h3v13h-6v-5a3 3 0 0 0-6 0v5z" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/>',
  rubble: '<path d="M3 21l3-8 3 3 3-7 3 5 3-3 3 10z" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>',
  trophy: '<path d="M7 3.5h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H3.500v1.500A3.500 3.500 0 0 0 7 10M17 5h3.500v1.500A3.500 3.500 0 0 1 17 10" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.500 13.500h3V17h2.500v3.500H8V17h2.500z"/>',
  next: '<path d="M5 4.800v14.400a1 1 0 0 0 1.500.9l9-7.200a1 1 0 0 0 0-1.700l-9-7.200A1 1 0 0 0 5 4.800z"/><rect x="17" y="4.500" width="3" height="15" rx="1.200"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" stroke-width="2.200"/>',
  clock: '<circle cx="12" cy="12" r="9.500" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M12 6.500V12l3.500 2.200" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  speed: '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
  shop: '<path d="M6 8h12l1.200 12.500H4.800z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M9 10V6.500a3 3 0 0 1 6 0V10" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  back: '<path d="M20 12H5m6-6.500L4.500 12 11 18.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="12" cy="15.500" r="1.600" fill="#1a0e04"/>',
  music: '<path d="M9 18V5.500l11-2.500V15.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"/><circle cx="6.500" cy="18" r="3"/><circle cx="17.500" cy="15.500" r="3"/>',
  dice: '<rect x="3.500" y="3.500" width="17" height="17" rx="3.500"/><g fill="#1a0e04"><circle cx="8.500" cy="8.500" r="1.600"/><circle cx="15.500" cy="8.500" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="8.500" cy="15.500" r="1.600"/><circle cx="15.500" cy="15.500" r="1.600"/></g>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
};
const ico = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[n] || ''}</svg>`;
const setIco = (el, n, label) => { if (el) el.innerHTML = ico(n) + (label ? `<span class="lb">${label}</span>` : ''); };
(() => {
  const S = (id, n, label) => setIco(document.getElementById(id), n, label);
  S('btnPause', 'pause'); S('btnMute', 'sound'); S('btnFull', 'full');
  S('btnAll', 'check', 'Todos'); S('btnUp', 'up', 'Mejorar'); S('btnCancel', 'close');
  S('zIn', 'plus'); S('zOut', 'minus'); S('zFit', 'home');
})();
