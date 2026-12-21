// Candidate designs shown on preview.html. Same contract as DESIGNS in designs.js:
// prep() data in, receipt HTML out. Strings in d are already HTML-escaped, so style
// case with CSS text-transform, never .toUpperCase() (it would break &amp; etc).
const topArtist = d => {
  const seen = {};
  let best = '';
  for (const t of d.tracks) {
    const a = t.artist.split(', ')[0];
    seen[a] = (seen[a] || 0) + 1;
    if (!best || seen[a] > seen[best]) best = a;
  }
  return best;
};
const daysFromNow = n => new Date(Date.now() + n * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const ordinal = n => n + ({ 1: 'ST', 2: 'ND', 3: 'RD' }[n] || 'TH');
const flightNo = () => { const t = new Date(); return 'LR-' + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0'); };
const PHOTO_COLORS = ['#C2410C', '#1D4ED8', '#15803D']; // stand-ins for album covers

const NEW_DESIGNS = {
  ticket: ({ tracks: [top, ...rest], ...d }) => `
    <div class="tk">
      <p class="tk-k">ADMIT ONE · LISTENING RECEIPT</p>
      <p class="tk-k2">HEADLINER</p>
      <h1 class="tk-head">${top.title}</h1>
      <p class="tk-sub">${top.artist}</p>
      <div class="tk-perf"></div>
      <p class="tk-k2">WITH SPECIAL GUESTS</p>
      <div class="tk-list">${rest.map(t => `<div class="row"><span class="grow"><b>${t.title}</b> · ${t.artist}</span><span>${t.time}</span></div>`).join('')}</div>
      <div class="tk-meta"><div><span>DATE</span><b>${today({ day: 'numeric', month: 'short' })}</b></div><div><span>DOORS</span><b>${d.total}</b></div><div><span>ACTS</span><b>${d.count}</b></div></div>
    </div>`,

  vinyl: d => {
    const half = Math.ceil(d.count / 2);
    const side = (name, ts) => `<div><p class="vn-side">SIDE ${name}</p>${ts.map(t => `<div class="vn-t"><b>${t.n}. ${t.title}</b><small>${t.artist}</small></div>`).join('')}</div>`;
    return `
    <div class="vn-rec"><div class="vn-g"><div class="vn-g vn-g2"><div class="vn-label"><span>${d.tracks[0].title}</span><small>${today({ month: 'short', year: 'numeric' })}</small></div></div></div></div>
    <h1 class="vn-h">Listening Receipt</h1>
    <p class="vn-k">TOP ${d.count} · LAST 4 WEEKS · ${d.total}</p>
    <div class="vn-sides">${side('A', d.tracks.slice(0, half))}${side('B', d.tracks.slice(half))}</div>`;
  },

  boarding: ({ tracks: [top, ...rest], ...d }) => `
    <div class="bp">
      <div class="bp-head"><b>BOARDING PASS</b><span>LISTENING AIR</span></div>
      <div class="bp-in">
        <div class="bp-route"><div><b>LST</b><span>Your library</span></div><div class="bp-line"></div><div><b>EAR</b><span>Your ears</span></div></div>
        <div class="bp-grid">
          <div><span>PASSENGER</span><b>YOU</b></div><div><span>FLIGHT</span><b>${flightNo()}</b></div><div><span>SEAT</span><b>1A</b></div>
          <div><span>GATE</span><b>${topArtist({ tracks: [top, ...rest] })}</b></div><div><span>DURATION</span><b>${d.total}</b></div><div><span>CLASS</span><b>TOP ${d.count}</b></div>
        </div>
        <div class="bp-feat"><span>NOW BOARDING</span><b>${top.title}</b><small>${top.artist}</small></div>
        <p class="bp-k">PASSENGER MANIFEST</p>
        ${rest.map(t => `<div class="row bp-row"><span class="grow">${t.nn} ${t.title}</span><span>${t.time}</span></div>`).join('')}
        <div class="barcode">${BARS}</div>
      </div>
    </div>`,

  newspaper: ({ tracks: [top, ...rest], ...d }) => `
    <p class="np-top row"><span>VOL. ${new Date().getFullYear()}</span><span>LATE EDITION</span><span>PRICE ${d.total}</span></p>
    <h1 class="np-mast">The Listening Times</h1>
    <p class="np-date">${today({ dateStyle: 'full' })}</p>
    <h2 class="np-head">“${top.title}” tops the charts</h2>
    <p class="np-deck">${top.artist} takes the No. 1 spot this month, with ${d.count - 1} more hits close behind.</p>
    <div class="np-cols">${rest.map(t => `<div><b>${t.n}. ${t.title}</b><i>${t.artist} · ${t.time}</i></div>`).join('')}</div>`,

  terminal: d => `
    <p>$ listening-receipt --top ${d.count} --range 4w</p>
    <p class="tm-dim">fetching top tracks... ok</p>
    <div class="tm-list">${d.tracks.map(t => `<div class="row"><span>${t.nn}</span><span class="grow">${t.title} <span class="tm-dim">${t.artist}</span></span><span>${t.time}</span></div>`).join('')}</div>
    <p>total ${d.total} · artists ${d.artists}</p>
    <p>$ <span class="tm-cur"></span></p>`,

  polaroid: ({ tracks, ...d }) => `
    <h1 class="pl-h">Listening Receipt</h1>
    <p class="pl-k">top ${d.count} · last 4 weeks</p>
    <div class="pl-row">${tracks.slice(0, 3).map((t, i) => `<div class="pl-photo pl-${i}"><div class="pl-img" style="background:${PHOTO_COLORS[i]}">${t.n}</div><div class="pl-cap">${t.title}</div></div>`).join('')}</div>
    <div class="pl-note">${tracks.slice(3).map(t => `<div class="row"><span class="grow">${t.n}. ${t.title} <small>${t.artist}</small></span><span>${t.time}</span></div>`).join('')}
      <div class="row pl-tot"><span>total</span><span>${d.total}</span></div></div>`,

  library: ({ tracks, ...d }) => `
    <div class="lb">
      <div class="lb-head"><b>LISTENING LIBRARY</b><span>DATE DUE CARD</span></div>
      <div class="lb-row lb-th"><span>NO.</span><span class="grow">TITLE · ARTIST</span><span>TIME</span></div>
      ${tracks.map(t => `<div class="lb-row"><span>${t.nn}</span><span class="grow">${t.title} <small>· ${t.artist}</small></span><span>${t.time}</span></div>`).join('')}
      <div class="lb-row lb-th"><span></span><span class="grow">BORROWER: YOU</span><span>${d.total}</span></div>
      <div class="lb-stamp">DUE BACK<br>${daysFromNow(28)}</div>
    </div>`,

  pixel: ({ tracks, ...d }) => `
    <div class="px-screen">
      <p class="px-h">HIGH SCORES</p>
      ${tracks.map(t => `<div class="row"><span class="px-r">${ordinal(t.n)}</span><span class="grow">${t.title}</span><span>${t.time}</span></div>`).join('')}
      <div class="row px-tot"><span>SCORE</span><span>${d.total}</span></div>
    </div>
    <p class="px-brand">LISTENING RECEIPT</p>
    <div class="px-ctl"><div class="px-dpad"></div><div class="px-btns"><span>B</span><span>A</span></div></div>`,
};
