# Deploy the Study Group Platform

Target: `https://study.tenacioushumans.com` in `us-east-1` on the Tenacious Humans AWS account.

## Prerequisites

- AWS CLI and AWS SAM CLI, authenticated to the Tenacious Humans account
- Route 53 hosted zone for `tenacioushumans.com`
- Google OAuth **Web** client
  - Authorized JavaScript origin: `https://study.tenacioushumans.com`
  - Authorized redirect URI: `https://<cognito-domain-prefix>.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`
  - Also add `http://localhost:8080` if you will test the hosted UI locally
- Optional Sign in with Apple
  - Services ID, Team ID, Key ID, and `.p8` private key
  - Return URL: the same Cognito `/oauth2/idpresponse` URL

Do **not** commit OAuth secrets, Apple keys, or a populated `infra/samconfig.toml`.

## Parameters

| Variable | Required | Purpose |
| --- | --- | --- |
| `HOSTED_ZONE_ID` | Yes | Route 53 hosted zone ID for `tenacioushumans.com` |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `ENABLE_APPLE` | No | `true` to add Sign in with Apple; default `false` |
| `APPLE_SERVICES_ID` | If Apple | Apple Services ID |
| `APPLE_TEAM_ID` | If Apple | Apple Team ID |
| `APPLE_KEY_ID` | If Apple | Apple key ID |
| `APPLE_PRIVATE_KEY` | If Apple | Contents of the Apple `.p8` key |
| `DEV_ORIGIN` | No | Extra CORS/callback origin, default `http://localhost:8080` |
| `COGNITO_DOMAIN_PREFIX` | No | Cognito hosted UI prefix, default `tenacious-study` |

Cognito is federated-only: Google now, Apple when `ENABLE_APPLE=true`. The app client uses authorization code + PKCE and does not enable username/password sign-in.

## Deploy

```bash
export AWS_REGION=us-east-1
export HOSTED_ZONE_ID=ZXXXXXXXXXXXXX
export GOOGLE_CLIENT_ID=...
export GOOGLE_CLIENT_SECRET=...
# optional:
# export ENABLE_APPLE=true
# export APPLE_SERVICES_ID=...
# export APPLE_TEAM_ID=...
# export APPLE_KEY_ID=...
# export APPLE_PRIVATE_KEY="$(cat AuthKey.p8)"

./scripts/deploy.sh
```

The script:

1. Builds and deploys `infra/template.yaml`
2. Writes runtime `config.json` from stack outputs
3. Publishes the static frontend to the private S3 bucket
4. Invalidates CloudFront

ACM DNS validation, the CloudFront alias, and Route 53 A/AAAA records for `study.tenacioushumans.com` are created by the stack.

## Local preview

Leave `config.json` values empty and serve the repo root:

```bash
python3 -m http.server 8080
```

The UI keeps Course 1 browsable. Sign in stays disabled with a Coming soon label until runtime `config.json` includes Cognito and API values. After those values are present, federated Google/Apple sign-in works automatically.

## Privacy

DynamoDB stores the Cognito `sub`, self-chosen nickname, study avatar, course progress, weekly check-ins, and comments. Email, legal name, phone, and other IdP profile fields are not written to application tables.
