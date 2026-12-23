# Aerameli Study Group Platform

**Aerameli** — *to make honey from air*. Mobile-first multi-course study group app. **Course 1** is Google Cloud Generative AI Leader, including the weekly Google Skills Boost syllabus, exam domains, practice quiz, and flashcards.

Signed-out visitors land on a welcome page with federated Google sign-in, an optional Apple button when configured, Course 1 preview, and invite tools. The brand header returns to that landing page at any time.

## Local preview

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. With empty `config.json`, the site runs in preview mode.

## Tests

```bash
npm test
```

## Deploy

See [DEPLOY.md](DEPLOY.md). Production host: `https://study.tenacioushumans.com` (`us-east-1`).
