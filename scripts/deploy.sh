#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STACK_NAME="${STACK_NAME:-study-group-platform}"
REGION="${AWS_REGION:-us-east-1}"
SITE_DOMAIN="${SITE_DOMAIN:-study.tenacioushumans.com}"
ENABLE_LOCAL_DEV="${ENABLE_LOCAL_DEV:-false}"
DEV_ORIGIN="${DEV_ORIGIN:-http://localhost:8080}"
COGNITO_DOMAIN_PREFIX="${COGNITO_DOMAIN_PREFIX:-tenacious-study}"
ENABLE_APPLE="${ENABLE_APPLE:-false}"
ALLOWED_EMAILS="${ALLOWED_EMAILS:-}"
ALLOWED_EMAIL_DOMAINS="${ALLOWED_EMAIL_DOMAINS:-}"
ALLOWLIST_SSM_PARAMETER="${ALLOWLIST_SSM_PARAMETER:-}"

if [[ -z "${HOSTED_ZONE_ID:-}" || -z "${GOOGLE_CLIENT_ID:-}" || -z "${GOOGLE_CLIENT_SECRET:-}" ]]; then
  echo "Set HOSTED_ZONE_ID, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET before deploying." >&2
  exit 1
fi

if [[ -z "${ALLOWED_EMAILS}" && -z "${ALLOWED_EMAIL_DOMAINS}" && -z "${ALLOWLIST_SSM_PARAMETER}" ]]; then
  echo "Set ALLOWED_EMAILS, ALLOWED_EMAIL_DOMAINS, or ALLOWLIST_SSM_PARAMETER. Federated sign-up is denied by default." >&2
  exit 1
fi

PARAM_OVERRIDES=(
  "SiteDomain=${SITE_DOMAIN}"
  "HostedZoneId=${HOSTED_ZONE_ID}"
  "EnableLocalDev=${ENABLE_LOCAL_DEV}"
  "DevOrigin=${DEV_ORIGIN}"
  "CognitoDomainPrefix=${COGNITO_DOMAIN_PREFIX}"
  "GoogleClientId=${GOOGLE_CLIENT_ID}"
  "GoogleClientSecret=${GOOGLE_CLIENT_SECRET}"
  "EnableApple=${ENABLE_APPLE}"
  "AllowedEmails=\"${ALLOWED_EMAILS}\""
  "AllowedEmailDomains=\"${ALLOWED_EMAIL_DOMAINS}\""
  "AllowlistSsmParameter=${ALLOWLIST_SSM_PARAMETER}"
)

if [[ "${ENABLE_APPLE}" == "true" ]]; then
  PARAM_OVERRIDES+=(
    "AppleServicesId=${APPLE_SERVICES_ID}"
    "AppleTeamId=${APPLE_TEAM_ID}"
    "AppleKeyId=${APPLE_KEY_ID}"
    "ApplePrivateKey=${APPLE_PRIVATE_KEY}"
  )
fi

cd "${ROOT}/infra"
sam build
sam deploy \
  --stack-name "${STACK_NAME}" \
  --region "${REGION}" \
  --capabilities CAPABILITY_IAM \
  --resolve-s3 \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset \
  --parameter-overrides "${PARAM_OVERRIDES[@]}"

outputs() {
  aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" \
    --output text
}

API_URL="$(outputs ApiUrl)"
USER_POOL_ID="$(outputs UserPoolId)"
CLIENT_ID="$(outputs UserPoolClientId)"
COGNITO_DOMAIN="$(outputs CognitoDomain)"
BUCKET="$(outputs SiteBucketName)"
DISTRIBUTION_ID="$(outputs DistributionId)"
APPLE_ENABLED="$(outputs AppleEnabled)"

cat > "${ROOT}/config.json" <<EOF
{
  "region": "${REGION}",
  "userPoolId": "${USER_POOL_ID}",
  "clientId": "${CLIENT_ID}",
  "cognitoDomain": "${COGNITO_DOMAIN}",
  "apiUrl": "${API_URL}",
  "redirectUri": "https://${SITE_DOMAIN}/",
  "appleEnabled": ${APPLE_ENABLED},
  "siteUrl": "https://${SITE_DOMAIN}"
}
EOF

aws s3 sync "${ROOT}" "s3://${BUCKET}" \
  --region "${REGION}" \
  --delete \
  --exclude ".git/*" \
  --exclude "infra/*" \
  --exclude "scripts/*" \
  --exclude "node_modules/*" \
  --exclude "package.json" \
  --exclude "DEPLOY.md" \
  --exclude "README.md" \
  --exclude ".gitignore" \
  --exclude "data.js"

aws cloudfront create-invalidation \
  --distribution-id "${DISTRIBUTION_ID}" \
  --paths "/*" >/dev/null

# Keep the committed GitHub Pages config empty after publishing the live file to S3.
git -C "${ROOT}" checkout -- config.json >/dev/null 2>&1 || cat > "${ROOT}/config.json" <<'EOF'
{
  "region": "us-east-1",
  "userPoolId": "",
  "clientId": "",
  "cognitoDomain": "",
  "apiUrl": "",
  "redirectUri": "",
  "appleEnabled": false,
  "siteUrl": "https://study.tenacioushumans.com"
}
EOF

echo "Deployed https://${SITE_DOMAIN}"
