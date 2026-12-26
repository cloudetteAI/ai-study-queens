# AI Study Group

Mobile-first multi-course study group app. **Course 1** is Google Cloud Generative AI Leader, including the weekly Google Skills syllabus, exam domains, practice quiz, and flashcards.

Signed-out visitors land on a welcome page with Course 1, invite tools, pace plans, and a live **Sign in with Google** control. Course pages, the 2-week and 4-week pace selector, the optional “Do you want to commit?” study-plan emails, Women & Wine Zoom schedule, and the Study Group Practice Pre-Test stay open without an account. Progress saved while signed out stays in `localStorage` and merges into Cloud Firestore after Google Sign-In.

After sign-in, members pick a 1–7 character display name and a study avatar. They can keep a preset icon or upload a photo and turn it into a Cyborg Avatar in the browser. Weekly check-ins, course-tagged comments with likes and replies, the **Chat Room**, and the **Group Progress Board** are available only while signed in. The hub also shows a Courses list, a personal progress sidebar, and the honey cyborg intro video. The public privacy page is [`privacy.html`](privacy.html).

## Local preview

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. Firebase config lives in [`config.json`](config.json) for project `ai-study-group-hub-17fe5`.

## Tests

```bash
npm test
```

## Deploy

See [DEPLOY.md](DEPLOY.md). Firebase Hosting target: `https://ai-study-group-hub-17fe5.web.app`. The old GitHub Pages URL redirects there automatically.
