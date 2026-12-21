# Listening Receipt

Your top 10 Spotify tracks from the last 4 weeks, printed as a receipt.

**Live:** https://ongjiale.github.io/my-monthly-spotify/

## Features

- Log in with Spotify and see your top 10 tracks, total play time and artist count.
- 12 designs: Classic receipt (default), Bold, Cassette, Minimal, Ticket, Vinyl, Boarding pass, Newspaper, Terminal, Polaroid, Library card and Pixel. Your pick is saved in your browser, so it stays on that device.
- Polaroid shows the album covers of your top 3 tracks.
- Save as image: downloads the receipt as a PNG in the design you picked.

## Privacy

- **Read-only, top tracks only.** The app asks Spotify for one permission, `user-top-read`. It can't see your email, playlists or messages, and it can't change anything or play music.
- **Nothing leaves your browser.** There's no server. Your tracks are fetched and drawn on your device and are never sent to the app's author or anyone else.
- **Nothing is kept.** The Spotify access token lives only while the page is open and expires after an hour. The only thing saved is which design you picked (in `localStorage`).
- **You log in on Spotify's own page.** The app never sees your password.
- **Remove access any time** at [spotify.com/account/apps](https://www.spotify.com/account/apps/).
- Fonts load from Google Fonts and album covers from Spotify's image servers, so those services see your IP address, as with most websites.

## Using it with friends

The app is in Spotify's development mode, so only people added to it can log in; anyone else gets an error (`403`) after logging in. To add a friend, open the app in the [Spotify dashboard](https://developer.spotify.com/dashboard), go to **User Management**, and enter their name and the email of their Spotify account. Up to 25 people can be added.

## How it works

It's a static page with no backend:

- Login uses Spotify's [Authorization Code with PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow) flow, so no client secret is needed. The Client ID in `app.js` is public by design.
- Top tracks come from `GET /v1/me/top/tracks?time_range=short_term&limit=10`. `short_term` is Spotify's roughly 4-week window.
- The PNG is rendered in the browser with [html2canvas](https://html2canvas.hertzen.com/). It runs with `useCORS`, so album covers (served with `Access-Control-Allow-Origin: *`) are drawn into the image.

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
5. Add anyone else who will use it under **User Management** (see [Using it with friends](#using-it-with-friends)).

## Notes

- After changing `style.css` or a `.js` file, bump the `?v=` number on its link in `index.html`. GitHub Pages lets browsers cache files for 10 minutes, so without the bump phones can keep the old version.
- Play counts aren't shown: Spotify's Web API doesn't provide them.
- html2canvas loads from jsDelivr with an `integrity` hash, so the browser refuses it if the CDN copy is ever altered. Changing its version means updating the hash: `curl -sL <url> | openssl dgst -sha384 -binary | openssl base64 -A`.

---

Created by [@OngJiaLe](https://github.com/OngJiaLe). Not affiliated with Spotify.
