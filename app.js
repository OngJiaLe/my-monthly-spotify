// Create an app at https://developer.spotify.com/dashboard and paste its Client ID here.
// Add https://ongjiale.github.io/my-monthly-spotify/ as a Redirect URI in the app settings.
const CLIENT_ID = '76e6cda4548a4ccd8d881c37c406f191';
const REDIRECT = location.origin + location.pathname;
const r = document.getElementById('r');
const msg = document.getElementById('msg');
const picker = document.getElementById('picker');
const save = document.getElementById('save');

const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// PKCE login: no client secret, no backend.
async function login() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(64)));
  sessionStorage.verifier = verifier;
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  location = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
    client_id: CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT,
    scope: 'user-top-read', code_challenge_method: 'S256', code_challenge: challenge,
  });
}

async function getToken(code) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID, grant_type: 'authorization_code', code,
      redirect_uri: REDIRECT, code_verifier: sessionStorage.verifier,
    }),
  });
  if (!res.ok) throw new Error('token request failed: ' + res.status);
  return (await res.json()).access_token;
}

const FONTS = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Caveat:wght@700&family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=Press+Start+2P&family=Space+Grotesk:wght@500;700&family=Space+Mono:wght@400;700&family=Special+Elite&family=VT323&display=swap';
let fontsLoaded; // classic needs no web fonts, so only fetch them on first switch away from it
const loadFonts = () => fontsLoaded ??= new Promise(ok => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONTS, onload: ok, onerror: ok })));

let data, image; // image: PNG of the current design, ready before the tap
async function show(name) {
  if (!DESIGNS[name]) name = 'classic'; // first visit (nothing saved) or unknown value: classic receipt
  localStorage.design = name;
  for (const b of picker.children) b.setAttribute('aria-pressed', b.dataset.d === name);
  if (name !== 'classic') await loadFonts();
  r.className = 't-' + name;
  r.innerHTML = DESIGNS[name](data) + '<p class="foot">Created by <a href="https://github.com/OngJiaLe">@OngJiaLe</a></p>';
  image = null;
  r.offsetHeight; // force layout so the new fonts start loading before we wait on them
  await document.fonts.ready;
  // Render the PNG up front so the tap downloads instantly.
  const canvas = await html2canvas(r, { scale: 2, useCORS: true }) // useCORS: draw Spotify album art into the PNG;
  canvas.toBlob(b => {
    if (r.className === 't-' + name) image = new File([b], `listening-receipt-${name}.png`, { type: 'image/png' });
  });
}

function render(items) {
  data = prep(items);
  picker.style.display = 'grid';
  save.style.display = 'block';
  picker.onclick = e => e.target.dataset.d && show(e.target.dataset.d);
  show(localStorage.design);
}

function saveImage() {
  if (!image) return; // still rendering
  const a = document.createElement('a');
  a.href = URL.createObjectURL(image);
  a.download = image.name;
  a.click();
}

(async () => {
  const code = new URLSearchParams(location.search).get('code');
  if (!code) {
    msg.innerHTML = '<button onclick="login()">Log in with Spotify</button>';
    return;
  }
  history.replaceState(null, '', REDIRECT); // drop ?code= so refresh doesn't reuse it
  try {
    const token = await getToken(code);
    // short_term = Spotify's ~4-week window; the closest the API offers to "last 30 days".
    const res = await fetch('https://api.spotify.com/v1/me/top/tracks?time_range=short_term&limit=10', {
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) throw new Error('top tracks request failed: ' + res.status);
    const items = (await res.json()).items;
    if (!items.length) throw new Error('no top tracks yet, listen to some music and check back');
    render(items);
  } catch (e) {
    msg.textContent = 'Error: ' + e.message;
  }
})();
