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

`VITE_AI_GATEWAY`, set at build time, points to an AI gateway of your own, so that visitors need no key.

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

Posts, answers and photos stay on the device. Text leaves only if you ask for the AI reading, and goes to the provider you chose. A screenshot is sent only when you use *From a screenshot*. There are no accounts.

## Limits

- The patterns miss irony, dialect and new phrasing. The AI reading catches more of these.
- It cannot open links. Paste the words of the post.
- It reads hidden data from JPEG photos. Other formats are still saved clean.

## Origin

Baseera began at the VirtuallyEDU digital hackathon of Erasmus+, by a team from five countries: Abdelkader (Algeria, engineering and lead), Azatuhi (Armenia), Fotini (Greece), Anastasia (Ukraine) and Milena (Georgia). The hackathon version showed sample numbers and simulated its privacy scan. Version 2 replaces both with real ones, and is in [`src/`](src). The first version is in [`legacy/`](legacy).
