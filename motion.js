/* Study Studio · vector artwork and interaction feedback, with no network dependencies. */
const StudioMotion = (() => {
  'use strict';
  const system = window.matchMedia('(prefers-reduced-motion: reduce)');
  const preference = 'gpat_studio_motion';
  let paused = false;
  try { paused = localStorage.getItem(preference) === 'paused'; } catch {}
  const still = () => paused || system.matches;
  const root = document.documentElement;
  const scrollMode = () => still() ? 'instant' : 'smooth';

  // All symbols share the same 24-unit grid.
  const paths = {
    syllabus:'M4 4h6l2 2 2-2h6a1 1 0 0 1 1 1v14h-6l-3 2-3-2H3V5a1 1 0 0 1 1-1ZM12 6v15M6.5 9H9m-2.5 4H9m6-4h2.5M15 13h2.5',
    u1:'M4.3 19.7a5.4 5.4 0 0 1 0-7.6l7.8-7.8a5.37 5.37 0 0 1 7.6 7.6l-7.8 7.8a5.4 5.4 0 0 1-7.6 0ZM8.2 8.2l7.6 7.6M14 6.5c1.1-1.1 2.5-1.1 3.5-.2',
    u2:'M2 12h5l2-4 3 8 2-4h8M4 9C3 3 9 2 12 6c3-4 9-3 8 3M5 15l7 6 7-6',
    u3:'M8 3h8m-6 0v6l-6.6 9.5A1.6 1.6 0 0 0 4.7 21h14.6a1.6 1.6 0 0 0 1.3-2.5L14 9V3M7 14h10m-6 3h.1m3 1h.1',
    u4:'M4 17C1 8 9 5 21 3c-.6 12-5 19-14 16M3 21 16 8m-7 7h6',
    u5:'M2 8l10-5 10 5-10 5L2 8Zm4 3v6q6 5 12 0v-6m3-2v7',
    strategy:'M20.5 10A9 9 0 1 1 14 3.2M17 12a5 5 0 1 1-5-5m0 5 6-6m0 0V3l3-1-1 4Z',
    informatics:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4m-5 0h10M6 11h2l2-3 3 5 2-3h3',
    biotech:'M6 2c0 9 12 11 12 20M18 2C18 11 6 13 6 22M7 5h10M7 19h10M9.5 8.5h5m-5 7h5',
    biostats:'M3 3v18h18M7 17v-4m5 4V9m5 8v-6M6 9l5-5 5 3 5-5',
    research:'M8 5H5v16h14V5h-3M8 3h8v4H8ZM8 13l2.5 2.5L16 10m-8 8h8',
    awareness:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
    timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM9 2h6m-3 0v4m6 2 2-2m-8 8 3-4',
    pause:'M8.5 6v12m7-12v12', play:'M7 4l12 8-12 8Z'
  };
  function symbol(id) {
    if (!paths[id]) return '';
    return `<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path pathLength="100" d="${paths[id]}"/></svg>`;
  }

  function stars() {
    return [[73,67,0.82],[379,241,.74],[424,122,.52],[290,272,.42],[187,27,.58],[63,214,.46]].map(([x,y,s],i)=>
      `<g transform="translate(${x} ${y}) scale(${s})"><path class="sky-glint" style="animation-delay:-${i*.83}s" fill="#ffdf9a" d="M0-11Q1-1 10 0 1 1 0 11-1 1-10 0-1-1 0-11Z"/></g>`).join('');
  }
  function network(x,y,s) {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity=".66">
      <path d="M-42 12 -17-2 .5 8V29L-17 39-35 29V8M1 8 18-2V-23L38-34M1 29l19 11" stroke="#88d8cf" opacity=".7" stroke-width="1.5" fill="none"/>
      <g fill="#92ddd5"><circle cx="-42" cy="12" r="3"/><circle cx="-17" cy="-2" r="4"/><circle cx="1" cy="8" r="3"/><circle cx="18" cy="-2" r="4"/><circle cx="18" cy="-23" r="3"/><circle cx="1" cy="29" r="3"/><circle cx="-17" cy="39" r="3"/><circle cx="-35" cy="29" r="3"/><circle cx="20" cy="40" r="3"/></g>
      <circle cx="38" cy="-34" r="5" fill="#ffdda0"/>
    </g>`;
  }
  function sky() {
    return `<defs>
      <radialGradient id="ss-sky"><stop stop-color="#329a9a" stop-opacity=".36"/><stop offset="1" stop-color="#3c909c" stop-opacity="0"/></radialGradient>
      <pattern id="ss-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#8fc8cf" opacity=".19"/></pattern>
      <radialGradient id="ss-light" cx=".33" cy=".21" r=".83"><stop stop-color="#fffdeb"/><stop offset=".42" stop-color="#ffe1a3"/><stop offset="1" stop-color="#b97f30"/></radialGradient>
    </defs>
    <ellipse cx="240" cy="155" rx="237" ry="173" fill="url(#ss-sky)"/>
    <rect x="26" width="443" height="310" fill="url(#ss-dots)"/>
    <g fill="none" stroke="#a7dfdc" stroke-width=".85">
      <circle cx="240" cy="155" r="135" opacity=".25"/>
      <circle cx="240" cy="155" r="144" stroke-dasharray="1 7" opacity=".48"/>
      <circle cx="240" cy="155" r="120" opacity=".15"/>
      <ellipse cx="240" cy="155" rx="212" ry="82" transform="rotate(-16 240 155)" opacity=".35"/>
    </g>
    ${stars()}${network(105,103,1)}${network(389,176,.91)}
    <g transform="translate(240 155) rotate(-16) scale(1 .387)">
      <g class="ss-orbit"><g transform="translate(212 0)"><g class="ss-reverse"><g transform="scale(1 2.584)"><circle r="12" fill="#ffca72" opacity=".16"/><circle r="5" fill="url(#ss-light)"/></g></g></g></g>
    </g>`;
  }
  function capsule() {
    // The pellets are placed once, so the sealed half stays stable as the capsule moves.
    const beads=[
      [12,-28,7],[31,-26,6],[52,-29,7],[72,-24,9],[89,-26,6],[103,-15,8],
      [19,-12,9],[39,-10,9],[59,-9,10],[79,-6,8],[96,1,8],[114,1,7],
      [9,4,8],[29,5,9],[47,8,8],[66,8,8],[82,13,10],[102,17,9],
      [17,21,9],[36,23,8],[55,26,10],[70,33,6],[91,31,7],[26,35,5]
    ].map(([x,y,r],i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ss-${i%3===0?'pearl':'light'})"/>`).join('');
    return `<defs>
      <linearGradient id="ss-shell" x2="0%" y2="100%">
        <stop stop-color="#a4f1df"/><stop offset=".07" stop-color="#49c5bd"/><stop offset=".2" stop-color="#79e4d6"/><stop offset=".45" stop-color="#20b4ad"/><stop offset=".76" stop-color="#087876"/><stop offset=".93" stop-color="#064e59"/><stop offset="1" stop-color="#3ca9a2"/>
      </linearGradient>
      <linearGradient id="ss-glass" x2="0%" y2="100%">
        <stop stop-color="#fffce9"/><stop offset=".16" stop-color="#fbe5b6" stop-opacity=".84"/><stop offset=".33" stop-color="#d1a46a" stop-opacity=".46"/><stop offset=".77" stop-color="#d29b58" stop-opacity=".57"/><stop offset="1" stop-color="#ffe0a3"/>
      </linearGradient>
      <linearGradient id="ss-shine" x2="0%" y2="100%">
        <stop stop-color="white" stop-opacity=".66"/><stop offset=".39" stop-color="#fff6da" stop-opacity=".06"/><stop offset=".73" stop-color="#f8b05f" stop-opacity=".26"/><stop offset=".93" stop-color="#713f20" stop-opacity=".47"/><stop offset="1" stop-color="#fee8bf" stop-opacity=".65"/>
      </linearGradient>
      <radialGradient id="ss-pearl" cx=".32" cy=".21" r=".83"><stop stop-color="white"/><stop offset=".5" stop-color="#fcf6de"/><stop offset="1" stop-color="#b89f7d"/></radialGradient>
      <linearGradient id="ss-rim" x2="100%" y2="0%"><stop stop-color="#123e4b" stop-opacity=".66"/><stop offset="1" stop-color="#123e4b" stop-opacity="0"/></linearGradient>
      <radialGradient id="ss-shadow"><stop stop-color="#031928" stop-opacity=".58"/><stop offset="1" stop-color="#031928" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="ss-capsule">
    <g transform="translate(240 155) rotate(-35)">
      <ellipse cx="-3" cy="30" rx="159" ry="65" fill="url(#ss-shadow)"/>
      <path d="M-6-45H84a45 45 0 0 1 0 90H-6Z" fill="#976a30"/>
      <path d="M-6-45H84a45 45 0 0 1 0 90H-6Z" fill="url(#ss-glass)" stroke="#ffe3a6" stroke-width="1.7"/>
      ${beads}
      <path d="M-6-45H84a45 45 0 0 1 0 90H-6Z" fill="url(#ss-shine)"/>
      <path d="M-1-45H30Q14-16 30 45H-1Z" fill="url(#ss-rim)"/>
      <path d="M13-35H86Q103-34 113-21Q99-27 85-27H13Z" fill="white" opacity=".53"/>
      <path d="M20-41H80Q100-41 111-29M40 41H80Q105 41 117 23" stroke="#fff4ca" stroke-width="1.6" fill="none" opacity=".79"/>
      <path d="M6-47H-81a47 47 0 0 0 0 94H6C-6 31-6-31 6-47Z" fill="url(#ss-shell)" stroke="#8bdfd2" stroke-width="1.3"/>
      <path d="M6-47C-6-31-6 31 6 47" fill="none" stroke="#053f4a" stroke-width="4"/>
      <path d="M5-47C-7-31-7 31 5 47" fill="none" stroke="#b6f0d9" stroke-width="1.4"/>
      <path d="M-5-46C-17-31-17 31-5 46" fill="none" stroke="#086869" opacity=".6" stroke-width="2"/>
      <path d="M-113-20Q-102-39-75-39H-15L-18-28H-78Q-98-28-113-20Z" fill="#d0fff5" opacity=".48"/>
      <path d="M-91-40Q-84-42-73-42H-28" fill="none" stroke="#defffa" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
      <path d="M-119 10Q-109 40-78 41H-20" fill="none" stroke="#a1efdf" stroke-width="1.3" stroke-linecap="round" opacity=".34"/>
    </g></g>
    <g transform="translate(240 155) rotate(-16)">
      <path d="M-212 0A212 82 0 0 0 212 0" fill="none" stroke="#9bdfdb" stroke-width="1.2" opacity=".55"/>
      <circle cx="-163" cy="52" r="6.5" fill="url(#ss-light)"/>
    </g>`;
  }
  function dial(value,label) {
    const watch = value === null;
    const ticks = Array.from({length:60},(_,i) =>
      `<path transform="rotate(${i*6})" stroke="${i%5===0?'#ffdc9c':'#96c8c9'}" stroke-width="${i%5===0?2.8:1}" d="M0-82v${i%5===0?10:4}"/>`).join('');
    const stem=`<path d="M-8-102v-15H8v15" fill="#eac277"/>
      <rect x="-19" y="-125" width="38" height="12" rx="5" fill="url(#ss-light)"/>
      <path d="M-75-65l-12-12m174 0L75-65" stroke="#edc780" stroke-width="12"/>
      <path d="M-96-70l17-17m158 0 17 17" stroke="#f8d591" stroke-linecap="round" stroke-width="8"/>`;
    const hands=`<path d="M0 0l-38-24" stroke="#d7eeea" stroke-linecap="round" stroke-width="7"/>
      <g class="ss-hand"><path d="M0 13V-62" stroke="#f7cc7a" stroke-width="4.5" stroke-linecap="round"/></g>
      <circle r="9" fill="url(#ss-light)"/><circle r="3" fill="#172d45"/>`;
    const meter=`<circle r="90" fill="none" stroke="#5e7987" opacity=".29" stroke-width="9"/>
      <circle class="ss-meter" r="90" fill="none" stroke="#82e1d5" stroke-width="9" stroke-linecap="round"
       transform="rotate(-90)" stroke-dasharray="565.487" stroke-dashoffset="${(100-value)*5.65487}" opacity="${value?1:0}"/>
      <text x="0" y="6" text-anchor="middle" fill="#fff4dc" font-family="Georgia,serif" font-size="45">${value}%</text>
      <text x="0" y="33" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" letter-spacing="2" font-size="11" fill="#a6dfd8">${label}</text>`;
    return `<g transform="translate(240 160)"><circle r="109" cy="9" fill="#102739" opacity=".4"/>
      ${watch?stem:''}<circle r="102" fill="#17354a" stroke="url(#ss-light)" stroke-width="6"/>
      <circle r="96" fill="#122b40" stroke="#326073" stroke-width="2"/>
      <circle r="69" fill="url(#ss-sky)"/>${ticks}${watch?hands:meter}</g>`;
  }
  function graphic(type,value) {
    const body=type==='library'?capsule():type==='tests'?dial(null):dial(value,type==='score'?'ACCURACY':'COMPLETE');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 310" role="presentation" aria-hidden="true" focusable="false">${sky()}${body}</svg>`;
  }

  let observer, control;
  function refresh() {
    root.classList.toggle('ss-still',still());document.dispatchEvent(new Event('studio-motion'));
    if (!control) return;
    control.hidden=system.matches;
    const title=paused?'Play animations':'Pause animations';
    control.setAttribute('aria-label',title);
    control.title=title;
    control.innerHTML=symbol(paused?'play':'pause');
  }
  system.addEventListener?.('change',refresh);
  refresh();

  function paint(app) {
    observer?.disconnect();
    control=null;
    const hero=app.querySelector('.hero-library,.hero-tests,.hero-unit,.hero-score,.hero-saved');
    if(hero) {
      const type = (hero.classList.contains('hero-library')||hero.classList.contains('hero-saved'))?'library':hero.classList.contains('hero-tests')?'tests':hero.classList.contains('hero-score')?'score':'unit';
      hero.classList.add('ss-hero');
      const art=document.createElement('div');
      art.className='ss-art';
      art.setAttribute('aria-hidden','true');
      art.innerHTML=graphic(type, Math.min(100, Math.max(0, Number(hero.dataset.score||hero.dataset.progress)||0)));
      control=document.createElement('button');
      control.className='ss-toggle';
      control.type='button';
      control.addEventListener('click',()=>{
        paused=!paused;
        try { localStorage.setItem(preference,paused?'paused':'on'); } catch {}
        refresh();
      });
      if(hero.classList.contains('hero-library'))hero.append(control);else hero.append(art,control);
      refresh();
      if (art.isConnected && 'IntersectionObserver' in window) {
        observer=new IntersectionObserver(entries=>{
          for (const entry of entries) entry.target.classList.toggle('ss-away',!entry.isIntersecting);
        });
        observer.observe(art);
      }
    }
    if(still()) return;
    // Keep the timed question panel stable. Only animate new tiles at navigation time.
    const tiles=app.querySelectorAll('.grid > .tile,.mini-grid > .tile');
    for (let i=0;i<Math.min(tiles.length,9);i++) {
      tiles[i].style.setProperty('--ss-index',i%3);
      tiles[i].classList.add('ss-entry');
    }
  }
  function feedback(card) {
    if(still()||!card) return;
    card.querySelector('.quiz-feedback')?.classList.add('ss-feedback');
    card.querySelector('.qbadge')?.classList.add('ss-pop');
  }
  function confirm(button) {
    if(still()||!button?.animate) return;
    button.animate([{transform:'scale(1)'},{transform:'scale(.95)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});
  }
  function pick(app) {
    if(!still()) app.querySelector('.exam-selected > span')?.classList.add('ss-pop');
  }
  return {symbol,paint,scrollMode,feedback,confirm,pick,still};
})();
