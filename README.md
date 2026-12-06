# Vimeo Public Videos — Stremio Addon

A personal Stremio addon for searching publicly viewable Vimeo videos and playing eligible videos through Vimeo-authorized MP4 or HLS URLs.

## Privacy and playback

- Only videos whose Vimeo API response explicitly says `privacy.view === "anybody"` are listed or streamed.
- Private, password-protected, unlisted, and otherwise restricted videos are excluded.
- Playback uses only MP4/HLS URLs returned by Vimeo's API for the configured access token.
- No Vimeo page scraping, access-control bypassing, reconstructed CDN URLs, or download-only links.
- Some public videos will have no API-authorized MP4/HLS URL. They remain discoverable but have no native Stremio stream.

Vimeo API access to video file links depends on account eligibility and token scopes. Playback links may expire, so the addon resolves them again when Stremio requests a stream.

## Access token

Create a Vimeo API app and generate a personal access token with these scopes:

- `public`
- `private`
- `video_files`

Vimeo requires the private scope alongside non-public API scopes. This addon nevertheless filters all content to public videos. Keep the token secret; never commit it to GitHub or put it in the addon URL.

## Run locally

Use Node.js 20 or newer, set `VIMEO_ACCESS_TOKEN`, then run:

```sh
npm install
npm start
```

The addon listens on `PORT` (7000 by default). Check `/manifest.json`.

## Deploy to Render

Create a new Web Service connected to this repository:

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Environment variable: `VIMEO_ACCESS_TOKEN` = your personal access token

After deployment, install this in Stremio:

```
https://YOUR-RENDER-SERVICE.onrender.com/manifest.json
```

## Catalogs

Popular on Vimeo, Animation, Documentaries, Short Films, Nature, Music Videos, Travel, Sports, and Search.

Respect Vimeo's API terms and each video's rights and playback restrictions.
