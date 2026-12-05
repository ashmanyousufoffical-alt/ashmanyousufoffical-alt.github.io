# Muhammad Ashman Khan: Portfolio (redesign)

A static website (HTML, CSS, JavaScript) plus a small secure chat server.
Colours, fonts, content and projects come from your original site (black, warm off-white and red; light theme kept).

```
index.html            the page
css/styles.css        all styling
js/config.js          YOUR SETTINGS (chat server address, form key)
js/main.js            loader, theme, scroll effects, gallery, form
js/cursor.js          custom cursor        js/sound.js   UI sounds
js/command.js         Ctrl+K menu          js/chat.js    chatbot window
assets/               your photo, favicon, resume PDF
backend/chat-worker/  the secure chatbot server (holds the secret key)
fonts/  profile.jpg  robots.txt  sitemap.xml
```

## 1. Preview on your computer
Open a terminal in this folder and run `python3 -m http.server 8080`, then open http://localhost:8080.
(Opening index.html by double-click also works, but use the server to test the chatbot.)

## 2. Chatbot setup (real AI, key stays secret)
The website never contains the AI key. The key lives on a free Cloudflare Worker.

1. Get an API key from ONE provider:
   - Google Gemini (has a free tier): https://aistudio.google.com/apikey
   - Anthropic Claude: https://console.anthropic.com
   - Groq or any OpenAI-compatible service
2. Make a free account at https://dash.cloudflare.com, go to **Workers & Pages > Create > Worker**, name it `ashman-portfolio-chat`, click Deploy, then **Edit code**.
3. Delete the sample code, paste all of `backend/chat-worker/worker.js`, click **Deploy**.
4. In the Worker: **Settings > Variables and Secrets** add:
   - Secret `AI_API_KEY` = your key
   - Text `AI_PROVIDER` = `gemini`, `anthropic` or `openai`
   - Text `AI_MODEL` = a model name from your provider's docs (model names change, so copy a current one)
   - Text `ALLOWED_ORIGINS` = `https://ashmanyousufoffical-alt.github.io` (add your own domain later, comma separated)
   - Only for `openai`: Text `AI_BASE_URL` (Groq: `https://api.groq.com/openai/v1`)
5. Copy the Worker address (like `https://ashman-portfolio-chat.xxxx.workers.dev`). Open `js/config.js` and set
   `CHAT_API_URL: "https://ashman-portfolio-chat.xxxx.workers.dev/chat"`.
6. Upload the site again. Open the chat and say hello.

Command-line alternative: in `backend/chat-worker` run `npx wrangler deploy` then `npx wrangler secret put AI_API_KEY` (settings are in `wrangler.toml`).

Security built in: key only on the server, only your website addresses allowed, 20 messages per minute per visitor, message length limits, short answers. To change what the bot knows or how it talks, edit `SYSTEM_PROMPT` in `worker.js`. Until step 5 is done, the chat window tells visitors honestly that the AI is not switched on and points to email.

## 3. Contact form setup
1. Go to https://web3forms.com, enter `ashmanyousuf.offical@gmail.com`, and they email you an Access Key.
2. Put it in `js/config.js`: `WEB3FORMS_ACCESS_KEY: "your-key"`.
Messages (name, email, service, budget, description) then arrive in your inbox. This key is meant to be public. Until you add it, the form opens the visitor's email app with everything filled in.

## 4. Replace your profile photograph
- Hero photo: replace `assets/ashman-cutout.webp` with a new **transparent-background** portrait (WebP or PNG, about 760 x 1030, head near the top). If you use PNG, change the file name in `index.html` (two places: the `<link rel="preload">` and the `<img>` inside `.orbit-photo`).
- Free background removal: remove.bg or Canva "Background Remover". Compress at squoosh.app.
- Chat avatar and social preview image use `profile.jpg` (square photo, 800 x 800).

## 5. Edit content
- Projects: in `index.html` each project is one `<article class="pcard">`. Change text, links, tags. Filter names come from `data-cat`. Add `data-preview="true"` to allow the in-page live preview (only for sites that allow being shown in a frame; GitHub Pages sites do).
- Real screenshots: the project cards use the original CSS-drawn previews. To use screenshots, put images in `assets/` and replace the `<a class="thumb ...">` contents with `<img src="assets/name.webp" alt="..." loading="lazy">`.
- Stats: numbers are in `data-count` attributes (only true facts from your old site: 1.5 years, 3 projects, 7 services, 8 skill areas).
- Resume: `assets/Muhammad-Ashman-Khan-Resume.pdf` was built from the text on your site. Replace it with your own PDF using the same name.

## 6. Deploy
**GitHub Pages (your current host)**: copy everything in this folder (keep `.nojekyll`) into the repository `ashmanyousufoffical-alt.github.io`, commit, push. Wait 1 to 2 minutes. If you use a new domain, update the URLs in `index.html`, `robots.txt` and `sitemap.xml`, and add the domain to `ALLOWED_ORIGINS`.
**Netlify / Cloudflare Pages / Vercel**: drag the folder in; no build step needed.

## Keyboard and extras
Ctrl+K (Cmd+K on Mac) opens the command menu. Esc closes menus and the chat. Sound button in the navigation mutes effects. The service orbit pauses on hover and when off screen. Everything respects "reduce motion" settings.
