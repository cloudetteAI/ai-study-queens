import {
  emailAllowed,
  isAllowlistConfigured,
  mergeAllowlists,
  parseAllowlistDocument,
  parseList
} from "./lib/allowlist.mjs";

function deny(message) {
  const error = new Error(message);
  error.name = "NotAuthorizedException";
  throw error;
}

async function loadSsmAllowlist(parameterName) {
  if (!parameterName) return { emails: [], domains: [] };
  const { SSMClient, GetParameterCommand } = await import("@aws-sdk/client-ssm");
  const client = new SSMClient({});
  const result = await client.send(new GetParameterCommand({
    Name: parameterName,
    WithDecryption: true
  }));
  return parseAllowlistDocument(result.Parameter && result.Parameter.Value);
}

export function createPreSignUpHandler({
  allowedEmails = process.env.ALLOWED_EMAILS,
  allowedEmailDomains = process.env.ALLOWED_EMAIL_DOMAINS,
  ssmParameter = process.env.ALLOWLIST_SSM_PARAMETER,
  loadAllowlist = loadSsmAllowlist
} = {}) {
  return async function handler(event) {
    const trigger = event && event.triggerSource;
    const attributes = (event && event.request && event.request.userAttributes) || {};
    const email = attributes.email;

    if (trigger === "PreSignUp_AdminCreateUser") {
      event.response = event.response || {};
      event.response.autoConfirmUser = true;
      event.response.autoVerifyEmail = true;
      return event;
    }

    if (trigger !== "PreSignUp_ExternalProvider") {
      deny("This study group accepts federated Google or Apple sign-in only.");
    }

    let allowlist = mergeAllowlists(
      { emails: parseList(allowedEmails), domains: parseList(allowedEmailDomains).map((domain) => domain.replace(/^@/, "")) }
    );

    if (ssmParameter) {
      try {
        allowlist = mergeAllowlists(allowlist, await loadAllowlist(ssmParameter));
      } catch {
        deny("Study group membership could not be verified.");
      }
    }

    if (!isAllowlistConfigured(allowlist)) {
      deny("Study group membership is invite-only.");
    }
    if (!emailAllowed(email, allowlist)) {
      deny("This account is not on the study group membership list.");
    }

    event.response = event.response || {};
    event.response.autoConfirmUser = true;
    event.response.autoVerifyEmail = true;
    return event;
  };
}

export async function handler(event) {
  return createPreSignUpHandler()(event);
}
