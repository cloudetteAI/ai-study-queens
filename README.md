# AI Study Group

Mobile-first multi-course study group app. **Course 1** is Google Cloud Generative AI Leader, including the weekly Google Skills syllabus, exam domains, practice quiz, and flashcards.

Signed-out visitors land on a welcome page with Course 1, invite tools, and a Sign in control. When AWS runtime config is empty, Sign in stays greyed out with a Coming soon label. After Cognito is configured, federated Google sign-in (and optional Apple) turns on automatically. The brand header returns to that landing page at any time. Production membership is invite-only through a Cognito PreSignUp allowlist.

Course 1 highlights getting-started steps for Google Skills, the official certification page, a two-week group plan, the **Women & Wine** Zoom session at the end of Week 2 (`date`, `time`, `timezone`, `zoomUrl` in the course data), and a Start Here baseline pre-test. The public privacy page is [`privacy.html`](privacy.html).

## Local preview

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. With empty `config.json`, Course 1 stays fully browsable and Sign in shows Coming soon.

## Tests

```bash
npm test
```

## Deploy

See [DEPLOY.md](DEPLOY.md). Production host: `https://study.tenacioushumans.com` (`us-east-1`).
