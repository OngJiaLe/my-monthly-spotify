// Pure rendering: Spotify track items in, receipt HTML out. No DOM or network here.
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const today = o => new Date().toLocaleDateString(undefined, o);
const BARS = Array.from({ length: 44 }, (_, i) => `<span style="width:${1 + i * 7 % 3}px;margin-right:${1 + i * 5 % 3}px"></span>`).join('');

function prep(items) {
  const total = items.reduce((sum, t) => sum + t.duration_ms, 0);
  const longest = Math.max(...items.map(t => t.duration_ms));
  return {
    count: items.length, total: fmt(total), mins: Math.ceil(total / 60000),
    artists: new Set(items.flatMap(t => t.artists.map(a => a.name))).size,
    tracks: items.map((t, i) => ({
      n: i + 1, nn: String(i + 1).padStart(2, '0'), time: fmt(t.duration_ms),
      title: esc(t.name), artist: esc(t.artists.map(a => a.name).join(', ')),
      pct: Math.round(t.duration_ms / longest * 100),
      // Album art, ~300px (Spotify lists 640, 300, 64). Empty for local files without art.
      cover: esc(t.album?.images?.find(img => img.width <= 300)?.url ?? t.album?.images?.[0]?.url ?? ''),
    })),
  };
}

// Strings in prep() data are already HTML-escaped: change case with CSS text-transform,
// never .toUpperCase() (it would turn &amp; into &AMP;).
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
const PHOTO_COLORS = ['#C2410C', '#1D4ED8', '#15803D']; // shown when a track has no album art

// Each design returns the receipt's inner HTML; the footer is added by show().
const DESIGNS = {
  classic: d => `
    <h1>LISTENING RECEIPT</h1>
    <p class="c">TOP ${d.count} · LAST 4 WEEKS<br>${today({ dateStyle: 'full' }).toUpperCase()}</p>
    <hr>
    ${d.tracks.map(t => `<div class="row"><div class="grow">${t.nn}. ${t.title}<small>${t.artist}</small></div><div>${t.time}</div></div>`).join('')}
    <hr>
    <div class="row"><span>ITEM COUNT</span><span>${d.count}</span></div>
    <div class="row big"><b>TOTAL</b><b>${d.total}</b></div>
    <hr>
    <p class="c">THANK YOU FOR LISTENING!</p>
    <div class="barcode">${BARS}</div>`,

  bold: ({ tracks: [top, ...rest], ...d }) => `
    <p class="k">${today({ month: 'long', year: 'numeric' }).toUpperCase()} · LAST 4 WEEKS</p>
    <h1>Your <span>top ${d.count}</span></h1>
    <div class="hero"><b class="num">01</b><div><div class="t">${top.title}</div><div class="a">${top.artist} · ${top.time}</div></div></div>
    <div class="list">${rest.map(t => `<div class="row"><span class="n">${t.nn}</span><span class="grow"><b>${t.title}</b> <span class="dim">${t.artist}</span></span><span class="dim">${t.time}</span></div>`).join('')}</div>
    <div class="stats"><div><b>${d.total}</b>total play time</div><div><b>${d.artists}</b>different artists</div></div>`,

  cassette: d => {
    const half = Math.ceil(d.count / 2);
    const side = (name, ts) => `<div><div class="side">SIDE ${name}</div>${ts.map(t => `<div><div class="hand">${t.n}. ${t.title}</div><small>${t.artist}</small></div>`).join('')}</div>`;
    return `
    <div class="tape"><div class="label"><div class="hand">My Monthly Mix · ${today({ month: 'short', year: '2-digit' })}</div>
      <div class="window"><div class="reel"></div><div class="slot"></div><div class="reel"></div></div></div><div class="base"></div></div>
    <div class="jcard">
      <div class="row" style="align-items:baseline"><h1 class="hand">Listening Receipt</h1><span class="k">C-${d.mins}</span></div>
      <p class="k">TOP ${d.count} · LAST 4 WEEKS · ${today({ dateStyle: 'short' })}</p>
      <div class="sides">${side('A', d.tracks.slice(0, half))}${side('B', d.tracks.slice(half))}</div>
      <div class="row tot"><span>TOTAL RUNTIME</span><span>${d.total}</span></div>
    </div>`;
  },

  minimal: d => `
    <div><p class="k">LISTENING RECEIPT</p><h1>Top ${d.count}</h1><p class="sub">Last 4 weeks · ${today({ dateStyle: 'medium' })}</p></div>
    <div class="list">${d.tracks.map(t => `<div><div class="row"><span class="n">${t.n}</span><div class="grow"><div class="t">${t.title}</div><div class="a">${t.artist}</div></div><span class="tm">${t.time}</span></div><div class="track"><i style="width:${t.pct}%"></i></div></div>`).join('')}</div>
    <div class="row tot"><span>${d.count} tracks · total</span><b>${d.total}</b></div>`,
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
    <div class="pl-row">${tracks.slice(0, 3).map((t, i) => `<div class="pl-photo pl-${i}">${t.cover
      ? `<img class="pl-img" src="${t.cover}" crossorigin="anonymous" alt="">`
      : `<div class="pl-img" style="background:${PHOTO_COLORS[i]}">${t.n}</div>`}<div class="pl-cap">${t.n}. ${t.title}</div></div>`).join('')}</div>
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
