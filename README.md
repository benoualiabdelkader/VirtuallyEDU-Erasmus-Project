# Baseera · بصيرة

Look twice before you share. Paste a post, and Baseera shows which words push you to feel, what in it can be checked, and what is missing. The decision stays yours.

**Try it:** https://benoualiabdelkader.github.io/VirtuallyEDU-Erasmus-Project/ (English and Arabic, nothing to install)

![The Baseera site with the app running in a phone frame](docs/site.png)

![A post with its pushing words marked, and the burgundy and green panels below it](docs/reading.png)

> Teaching minds to doubt, not machines to decide.

## What it does

| | |
|---|---|
| **Read a post** | Marks eight techniques, such as rush, fear and unnamed experts, in English, French and Arabic. Lists the claims you can check, with real searches on fact-checking sites. |
| **Pause** | Twenty seconds and three questions before you decide to share. |
| **Before a photo** | Shows the place, time and device hidden in a photo, covers faces or plates, and saves a clean copy. |
| **Practise** | Eight invented posts to train your eye. |
| **Your record** | What you read and what you decided, counted from your own use. |

AI is optional. With a free Groq key, or Gemini or OpenRouter, it explains the marked words, asks questions about your own post, and reads screenshots.

## One app, and a site around it

Baseera is a phone app. The same build is also its website: a phone opens the app, a computer opens a page that explains it and runs the real app inside a phone frame. `?app` and `?site` choose one directly.

**Android:** [download the APK](https://github.com/benoualiabdelkader/VirtuallyEDU-Erasmus-Project/releases/latest). It is a test build, so Android asks you to allow the install, and you remove the old copy before a new one.

## The design

The burgundy, the serif headings and the eye are those of the hackathon app. Burgundy marks what a post makes you feel, and the original green marks what can be checked. The eye follows the pointer on the site and your typing in the app. Icons are [Phosphor](https://phosphoricons.com). Photos are CC0 or public domain, listed in [`credits.txt`](public/img/credits.txt).

## Run it

```bash
npm install
npm run dev
npm test
npm run android    # then open android/ in Android Studio, or run gradlew assembleDebug
```

## Accounts and server

The server is Supabase: Postgres, sign-in, and one function for the AI. Without its settings the app still runs, on one device, with no account button.

The record (posts read, decisions, practice count) follows a person between devices. Each post is saved as one row, so two devices can change different things at once. When both change the same post, the last one wins. Offline changes wait on the device and leave when the connection is back.

```
supabase/migrations/           the tables, who may read them, and the functions the app calls
supabase/functions/baseera-ai/  keeps the AI key, counts calls for each person, chooses the model
supabase/deploy.mjs            puts all of it on a Supabase project; safe to run again
supabase/dev/server.mjs        the same server on your computer, with no Docker and no account
src/cloud/                     the only code that talks to the server
```

Tables live in their own schema, `baseera`. The browser cannot write to a table: it calls a function, and each function checks who is asking. `tests/server.test.ts` runs the real migrations on a real Postgres and tries to break these rules.

To connect it: copy `.env.example` to `.env.server`, fill in the project and an access token, and run `npm run deploy:server`. It writes `.env.production`, whose two values are public by design. Use a new Supabase project: the script stops if it finds tables it does not know.

To try it locally: `npm run server`, then put `VITE_SUPABASE_URL=http://127.0.0.1:54321` and `VITE_SUPABASE_KEY=local` in `.env.development.local`.

Limits: without an email service (`SMTP_*`), addresses are not confirmed and a forgotten password cannot be reset. *Delete my data* removes what this app holds; the sign-in itself (the email) stays until it is deleted in Supabase.

## How it is built

```
src/core/techniques.ts   the eight techniques and their patterns
src/core/read.ts         marks, claims, what is missing, and the check on the AI's answer
src/core/coach.ts        what the AI is asked
src/core/photo.ts        reads EXIF, draws a clean copy
src/ui/                  one file per screen of the app
src/site/                the website around the app
android/                 the Capacitor app
legacy/                  the hackathon version and its documents
```

- **It gives no verdict and no score.** A mark is a reason to look twice. A true story can shout, and a false one can be calm.
- **The AI cannot invent a quote.** Each marked phrase must be in the post word for word, or it is dropped. The same goes for claims.
- **Links are searches.** Baseera does not say what Reuters or Misbar found. It opens the search.

## Privacy

Photos stay on the device. Posts and answers stay there too, unless the person makes an account to keep their record; then the posts they read are saved to it, and only they can open them. Text leaves only if you ask for the AI reading, and goes to the provider you chose. A screenshot is sent only when you use *From a screenshot*.

## Limits

- The patterns miss irony, dialect and new phrasing. The AI reading catches more of these.
- It cannot open links. Paste the words of the post.
- It reads hidden data from JPEG photos. Other formats are still saved clean.

## Origin

Baseera began at the VirtuallyEDU digital hackathon of Erasmus+, by a team from five countries: Abdelkader (Algeria, engineering and lead), Azatuhi (Armenia), Fotini (Greece), Anastasia (Ukraine) and Milena (Georgia). The hackathon version showed sample numbers and simulated its privacy scan. Version 2 replaces both with real ones, and is in [`src/`](src). The first version is in [`legacy/`](legacy).
