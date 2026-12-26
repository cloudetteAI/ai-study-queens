# Deploy the AI Study Group

Target: Firebase Hosting for project `ai-study-group-hub-17fe5` at `https://ai-study-group-hub-17fe5.web.app`.

This site uses Firebase Hosting, Firebase Authentication (Google Sign-In), and Cloud Firestore on the Spark free tier. Visits to the old GitHub Pages URLs (`https://cloudetteai.github.io/ai-study-queens/` and `/privacy.html`) redirect to Firebase Hosting.

## Prerequisites

- Firebase CLI, authenticated to the project that owns `ai-study-group-hub-17fe5`
- Google Sign-In enabled in Firebase Authentication
- Authorized domains including:
  - `localhost`
  - `127.0.0.1` if you preview with that host
  - `ai-study-group-hub-17fe5.web.app`
  - `ai-study-group-hub-17fe5.firebaseapp.com`
  - the GitHub Pages hostname if that preview is still used

Do **not** commit service-account keys or other private credentials. The Firebase Web SDK config in `config.json` is the public client config.

## Deploy

```bash
npx -y firebase-tools@latest deploy --only hosting,firestore --project ai-study-group-hub-17fe5
```

`firebase.json` serves the repository root, ignores `infra/`, `scripts/`, docs, and Firebase/git config files, and publishes `firestore.rules` plus `firestore.indexes.json`.

## Local preview

```bash
python3 -m http.server 8080
```

The UI keeps Course 1 browsable without an account. Sign in with Google uses the Firebase Web SDK (`signInWithPopup`, with `signInWithRedirect` if the popup is blocked).

## Privacy

Cloud Firestore stores the Firebase `uid`, a 1–7 character display name, study avatar, accent color, selected pace, course progress, weekly check-ins, comments with optional course tags, comment likes and replies, help-board posts, and a group progress summary. Legal name, phone, and Google profile photos are not written to the study database. If someone commits for study-plan emails and weekly reminders, their email and pace are stored privately in `commitments` and are readable only by the moderator. Members may upload a photo that is transformed in the browser into a compact Cyborg Avatar; only that compact image is stored.
