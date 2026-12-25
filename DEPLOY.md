# Deploy the Study Group Platform

Target: `https://study.tenacioushumans.com` in `us-east-1` on the Tenacious Humans AWS account.

## Prerequisites

- AWS CLI and AWS SAM CLI, authenticated to the Tenacious Humans account
- Route 53 hosted zone for `tenacioushumans.com`
- Google OAuth **Web** client
  - Authorized JavaScript origin: `https://study.tenacioushumans.com`
  - Authorized redirect URI: `https://<cognito-domain-prefix>.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`
- Optional Sign in with Apple
  - Services ID, Team ID, Key ID, and `.p8` private key
  - Return URL: the same Cognito `/oauth2/idpresponse` URL
- A membership allowlist for first federated sign-in. Cognito `AllowAdminCreateUserOnly` does not block Google or Apple from creating a user on first sign-in, so the PreSignUp trigger denies anyone who is not listed.

Do **not** commit OAuth secrets, Apple keys, allowlist emails, or a populated `infra/samconfig.toml`. Keep the committed `config.json` empty so GitHub Pages stays in Coming soon mode.

## Parameters

| Variable | Required | Purpose |
| --- | --- | --- |
| `HOSTED_ZONE_ID` | Yes | Route 53 hosted zone ID for `tenacioushumans.com` |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `ALLOWED_EMAILS` | One of the allowlist inputs | Comma-separated member emails allowed to complete first federated sign-in |
| `ALLOWED_EMAIL_DOMAINS` | One of the allowlist inputs | Comma-separated email domains allowed to complete first federated sign-in |
| `ALLOWLIST_SSM_PARAMETER` | One of the allowlist inputs | Optional SSM parameter name, starting with `/`, whose value is extra allowlist emails/domains as a comma-separated list or `{"emails":[],"domains":[]}` |
| `ENABLE_APPLE` | No | `true` to add Sign in with Apple; default `false` |
| `APPLE_SERVICES_ID` | If Apple | Apple Services ID |
| `APPLE_TEAM_ID` | If Apple | Apple Team ID |
| `APPLE_KEY_ID` | If Apple | Apple key ID |
| `APPLE_PRIVATE_KEY` | If Apple | Contents of the Apple `.p8` key |
| `ENABLE_LOCAL_DEV` | No | `true` to add localhost CORS and Cognito callback URLs; default `false` |
| `DEV_ORIGIN` | If local dev | Extra origin used only when `ENABLE_LOCAL_DEV=true`, default `http://localhost:8080` |
| `COGNITO_DOMAIN_PREFIX` | No | Cognito hosted UI prefix, default `tenacious-study` |

Default production behavior:

- Federated sign-up is denied unless the Google/Apple email matches `ALLOWED_EMAILS`, `ALLOWED_EMAIL_DOMAINS`, or the optional SSM allowlist.
- Cognito callback/logout URLs and API CORS allow only `https://study.tenacioushumans.com`.
- `GET /courses/{courseId}/weeks/{weekId}` requires a Cognito JWT. Public API responses do not include raw Cognito `sub` values.
- API Gateway throttles at 20 requests/second with a burst of 40.

Cognito is federated-only: Google now, Apple when `ENABLE_APPLE=true`. The app client uses authorization code + PKCE and does not enable username/password sign-in. Google and Apple are asked for `openid email` so Cognito can store the email used for the membership check.

## Deploy

```bash
export AWS_REGION=us-east-1
export HOSTED_ZONE_ID=ZXXXXXXXXXXXXX
export GOOGLE_CLIENT_ID=...
export GOOGLE_CLIENT_SECRET=...
export ALLOWED_EMAILS="member1@example.com,member2@example.com"
# and/or:
# export ALLOWED_EMAIL_DOMAINS="example.com"
# export ALLOWLIST_SSM_PARAMETER="/study-group/allowlist"
# optional:
# export ENABLE_APPLE=true
# export APPLE_SERVICES_ID=...
# export APPLE_TEAM_ID=...
# export APPLE_KEY_ID=...
# export APPLE_PRIVATE_KEY="$(cat AuthKey.p8)"
# local hosted-UI testing only:
# export ENABLE_LOCAL_DEV=true

./scripts/deploy.sh
```

The script:

1. Builds and deploys `infra/template.yaml`
2. Writes runtime `config.json` from stack outputs
3. Publishes the static frontend to the private S3 bucket
4. Invalidates CloudFront
5. Restores the committed empty `config.json` so a later GitHub Pages publish cannot leak live Cognito IDs

ACM DNS validation, the CloudFront alias, and Route 53 A/AAAA records for `study.tenacioushumans.com` are created by the stack.

After deploy, `https://study.tenacioushumans.com` receives a populated `config.json`, so Sign in with Google turns on automatically. The GitHub Pages site keeps the empty committed `config.json` and continues to show Coming soon.

## Local preview

Leave `config.json` values empty and serve the repo root:

```bash
python3 -m http.server 8080
```

The UI keeps Course 1 browsable. Sign in stays disabled with a Coming soon label until runtime `config.json` includes Cognito and API values. After those values are present, federated Google/Apple sign-in works automatically.

To exercise Cognito from localhost, deploy with `ENABLE_LOCAL_DEV=true` and add `http://localhost:8080` to the Google OAuth client. Leave that flag off for the production stack.

## Privacy

Cognito stores the email returned by Google or Apple so membership can be checked. DynamoDB stores an internal account key, self-chosen nickname, study avatar, course progress, weekly check-ins, and comments. Study progress and check-ins do not store personal emails in DynamoDB. Legal name, phone, and other IdP profile fields are not written to application tables.
