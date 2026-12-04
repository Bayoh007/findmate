# FindMate — Smart Home Object Tracker

An interactive Human–Computer Interaction (HCI) demonstration prototype. FindMate helps you locate everyday essentials — keys, wallet, phone, bag — through simulated Bluetooth proximity tracking, with an accessible, themeable interface and **DIVA**, a multilingual AI assistant.

> All tracking, distances, sounds and alerts are **simulated**. No real hardware, GPS or centimetre-accurate positioning is involved.

## Features

- **Landing experience** — animated hero with pointer parallax, a clickable tracker that pings, scroll reveals, count-up stats and tilting object tiles (all respect *Reduce Motion*).
- **Onboarding & accounts** — guided setup, guest mode or local account (salted password hash, avatar upload with crop/zoom editor). Account and Security are separate settings tabs: profile identity, details and summary on Account; password policy (8+ chars, upper, lower, number), session and protection overview on Security.
- **Dashboard** — stat cards, item grid with search + category filters, attention alerts, recent activity and a home-map preview.
- **Find an item** — live simulated proximity radar (Far Away → Getting Closer → Very Close → Found), signal meter, tracker ring, flash alert, voice guidance and captions.
- **Home map** — floor-plan view of every room with last-detected item dots; deep links from the finder (`#/map?focus=<item>`).
- **My Items** — register items with name, category, room, tracker **and a real photo** (stored locally, shown across the app).
- **Devices & history** — tracker battery/connection management and a searchable find history.
- **Themes** — light/dark/system plus six designer skins (Onyx & Gold, Sapphire Night, Forest Ember, Graphite, Bone, Daylight). Every skin is contrast-tested on its own ground; no custom accent override.
- **Accessibility** — screen-reader status region, spoken proximity, captions, high contrast, large text, reduce motion, Simple Mode.
- **DIVA AI assistant** (`#/diva`):
  - Modern streaming chat interface with action buttons that drive the app.
  - **Multilingual**: English, Krio (Sierra Leone), French, Spanish, Chinese, Portuguese, Arabic — auto-detected for text and voice.
  - **Voice messages** (MediaRecorder → Whisper transcription) and spoken replies with language-matched voices. Silent or too-short clips are caught on-device with a retry hint instead of being sent to Whisper.
  - **Web search** toggle for fresh, cited answers from the internet.
  - Works **offline** in local mode: app commands ("where are my keys", "battery check", "open the map") and FindMate knowledge.
- **Connection pill & guided tour** — a topbar pill probes the connection and flips to *Offline* (the app keeps working on-device); a spotlight guided tour walks every screen, with keyboard navigation (←/→/Esc) and a per-page step.
- **Feedback** — “Share feedback” (sidebar and Settings → Help) opens a 1–5 rating plus thoughts and suggestions. Responses are saved to a local outbox you can review, export as JSON or delete from Settings → Help → *Your feedback*. Nothing leaves the browser.

## Running locally

1. Install [XAMPP](https://www.apachefriends.org/) and place this folder in `htdocs/` (i.e. `xampp/htdocs/findmate`).
2. Start **Apache** (MySQL is not needed — everything is browser-local).
3. Open <http://localhost/findmate/>.

The front end is plain HTML/CSS/JS with no build step. The only server-side piece is the DIVA proxy (`api/diva.php`).

## Connecting DIVA to OpenAI (optional)

DIVA works out of the box in local mode. For full AI answers, web search and voice:

1. Copy `api/config.sample.php` to `api/config.php` (already created, gitignored).
2. Paste your OpenAI API key:
   ```php
   'openai_key' => 'sk-...',
   ```
3. Save. Reload the DIVA page — the badge flips to **Smart · online**.

The key **never leaves the server**: the browser talks only to `api/diva.php`, which forwards requests to OpenAI. `api/config.php` is gitignored — do not commit or share it. Rate limits (20 messages/min, 300/day per visitor) are enforced server-side.

## Privacy

- Items, devices, history, preferences, photos, avatars, DIVA chats and feedback responses live only in your browser's `localStorage`.
- With the AI connected, only your message and a compact summary of your item list are sent (via your local server) to OpenAI.
- **Settings → Account → Reset demo data** removes everything.

## Project structure

```
index.html            Landing page
app.html              App shell (sidebar, topbar, hash router)
assets/css/           styles.css (design system + landing), app.css (app views)
assets/js/            core.js (state, theme, sound, voice, helpers)
                      landing.js, app.js (router/chrome)
                      views-a.js (dashboard/items/find/onboarding)
                      views-b.js (devices/activity/settings/accessibility/auth)
                      views-c.js (home map)
                      diva.js (DIVA assistant)
api/diva.php          Server-side OpenAI proxy (chat SSE, web search, Whisper)
api/config.sample.php Configuration template (copy to config.php)
```

## Credits

Group project — BSEM 2102, Human–Computer Interaction (DTECH206), Limkokwing University. Built as an academic demonstration of accessible, honest proximity-tracking UX.