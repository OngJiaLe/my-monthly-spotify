# Listening Receipt

Your top 10 Spotify tracks from the last 4 weeks, printed as a receipt.

**Live:** https://ongjiale.github.io/my-monthly-spotify/

## Features

- Log in with Spotify and see your top 10 tracks, total play time and artist count.
- 12 designs: Classic receipt (default), Bold, Cassette, Minimal, Ticket, Vinyl, Boarding pass, Newspaper, Terminal, Polaroid, Library card and Pixel. Your pick is saved in your browser, so it stays on that device.
- Save as image: downloads the receipt as a PNG in the design you picked.

## How it works

It's a static page with no backend:

- Login uses Spotify's [Authorization Code with PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow) flow, so no client secret is needed. The Client ID in `app.js` is public by design.
- Top tracks come from `GET /v1/me/top/tracks?time_range=short_term&limit=10`. `short_term` is Spotify's roughly 4-week window.
- The PNG is rendered in the browser with [html2canvas](https://html2canvas.hertzen.com/).

| File | What it holds |
| --- | --- |
| `index.html` | Page markup |
| `style.css` | Styles for the page and all 12 designs |
| `designs.js` | Track data prep and the 12 design templates (no network or page state) |
| `app.js` | Spotify login, design picker, Save as image |

## Run your own copy

1. Create an app at https://developer.spotify.com/dashboard and tick **Web API**.
2. Add your page's URL as a Redirect URI. It must match exactly, including the trailing slash: for example `https://<you>.github.io/my-monthly-spotify/`, or `http://127.0.0.1:8888/` for local testing.
3. Put your Client ID in `CLIENT_ID` at the top of `app.js`.
4. Serve the folder. For local testing: `python3 -m http.server 8888 --bind 127.0.0.1`, then open http://127.0.0.1:8888/.

Apps in Spotify's development mode only work for the app owner and up to 25 users added under **User Management** in the dashboard.

## Notes

- After changing `style.css` or a `.js` file, bump the `?v=` number on its link in `index.html`. GitHub Pages lets browsers cache files for 10 minutes, so without the bump phones can keep the old version.
- Play counts aren't shown: Spotify's Web API doesn't provide them.
- html2canvas loads from jsDelivr with an `integrity` hash, so the browser refuses it if the CDN copy is ever altered. Changing its version means updating the hash: `curl -sL <url> | openssl dgst -sha384 -binary | openssl base64 -A`.

---

Created by [@OngJiaLe](https://github.com/OngJiaLe). Not affiliated with Spotify.
