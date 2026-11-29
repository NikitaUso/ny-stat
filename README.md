# vue-project

This template should help get you started developing with Vue 3 in Vite.

## Tentagenerator lokalt

Kopiera `.env.example` till `.env` och lägg din Google AI Studio-nyckel i `GEMINI_API_KEY`. Nyckeln används bara av Node-backenden och ska aldrig byta namn till `VITE_GEMINI_API_KEY`.

```sh
cp .env.example .env
```

Starta backend och frontend i två terminaler från projektroten:

```sh
npm run backend
```

```sh
npm run dev
```

Backendens tentor och försök sparas lokalt i `backend/data/exams.json`, som ignoreras av Git. För en separat driftsättning behöver `VITE_EXAM_API_BASE_URL` peka på backendens publika HTTPS-adress och `FRONTEND_ORIGIN` ange GitHub Pages-origin. JSON-filen är avsedd för lokal körning; en distribuerad backend med flera instanser behöver en gemensam beständig databas.

## Driftsättning: Render och GitHub Pages

Render-tjänsten körs från projektroten:

- Root Directory: lämna tomt
- Build Command: `npm ci --omit=dev`
- Start Command: `npm run backend`

Lägg till följande miljövariabler i Render. Render sätter själv `PORT`; backend lyssnar på den porten och binder till `0.0.0.0`.

- `GEMINI_API_KEY`: din privata Gemini-nyckel
- `GEMINI_MODEL`: `gemini-3.6-flash`
- `FRONTEND_ORIGIN`: `https://nikitauso.github.io`

GitHub Pages byggs och publiceras av `.github/workflows/deploy.yml` när en ändring pushas till `main`. Lägg till repository variable `VITE_EXAM_API_BASE_URL` under Settings → Secrets and variables → Actions → Variables, med Render-tjänstens basadress, till exempel `https://<render-service>.onrender.com` (utan `/api`). Workflowen stoppar bygget om variabeln saknas eller inte använder HTTPS. API-adressen byggs in i frontend; Gemini-nyckeln ska endast finnas i Render.

Package-skriptet `npm run deploy` använder också `gh-pages`, men det är inte publiceringsflödet som workflowen använder.

Försöksdata sparas i `backend/data/exams.json`. Render-filsystemet är inte beständigt mellan alla omstarter och driftsättningar; konfigurera beständig lagring för den katalogen eller byt till en databas innan du förlitar dig på sparade försök i produktion.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
