#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STACK_NAME="${STACK_NAME:-study-group-platform}"
REGION="${AWS_REGION:-us-east-1}"
SITE_DOMAIN="${SITE_DOMAIN:-study.tenacioushumans.com}"
DEV_ORIGIN="${DEV_ORIGIN:-http://localhost:8080}"
COGNITO_DOMAIN_PREFIX="${COGNITO_DOMAIN_PREFIX:-tenacious-study}"
ENABLE_APPLE="${ENABLE_APPLE:-false}"

if [[ -z "${HOSTED_ZONE_ID:-}" || -z "${GOOGLE_CLIENT_ID:-}" || -z "${GOOGLE_CLIENT_SECRET:-}" ]]; then
  echo "Set HOSTED_ZONE_ID, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET before deploying." >&2
  exit 1
fi

PARAM_OVERRIDES=(
  "SiteDomain=${SITE_DOMAIN}"
  "HostedZoneId=${HOSTED_ZONE_ID}"
  "DevOrigin=${DEV_ORIGIN}"
  "CognitoDomainPrefix=${COGNITO_DOMAIN_PREFIX}"
  "GoogleClientId=${GOOGLE_CLIENT_ID}"
  "GoogleClientSecret=${GOOGLE_CLIENT_SECRET}"
  "EnableApple=${ENABLE_APPLE}"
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

echo "Deployed https://${SITE_DOMAIN}"
