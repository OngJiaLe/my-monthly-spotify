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
    })),
  };
}

// Each design returns the receipt's inner HTML; the footer is added by show().
const DESIGNS = {
  classic: d => `
    <h1>MY MONTHLY SPOTIFY</h1>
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
      <div class="row" style="align-items:baseline"><h1 class="hand">My Monthly Spotify</h1><span class="k">C-${d.mins}</span></div>
      <p class="k">TOP ${d.count} · LAST 4 WEEKS · ${today({ dateStyle: 'short' })}</p>
      <div class="sides">${side('A', d.tracks.slice(0, half))}${side('B', d.tracks.slice(half))}</div>
      <div class="row tot"><span>TOTAL RUNTIME</span><span>${d.total}</span></div>
    </div>`;
  },

  minimal: d => `
    <div><p class="k">MY MONTHLY SPOTIFY</p><h1>Top ${d.count}</h1><p class="sub">Last 4 weeks · ${today({ dateStyle: 'medium' })}</p></div>
    <div class="list">${d.tracks.map(t => `<div><div class="row"><span class="n">${t.n}</span><div class="grow"><div class="t">${t.title}</div><div class="a">${t.artist}</div></div><span class="tm">${t.time}</span></div><div class="track"><i style="width:${t.pct}%"></i></div></div>`).join('')}</div>
    <div class="row tot"><span>${d.count} tracks · total</span><b>${d.total}</b></div>`,
};
