import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emailAllowed, parseAllowlistDocument } from "../src/lib/allowlist.mjs";
import { createPreSignUpHandler } from "../src/presignup.mjs";

function federatedEvent(email) {
  return {
    triggerSource: "PreSignUp_ExternalProvider",
    request: { userAttributes: { email } },
    response: {}
  };
}

describe("federated sign-up allowlist", () => {
  it("denies first federated sign-in when no allowlist is configured", async () => {
    const handler = createPreSignUpHandler({
      allowedEmails: "",
      allowedEmailDomains: "",
      ssmParameter: ""
    });
    await assert.rejects(
      () => handler(federatedEvent("member@example.com")),
      /invite-only/
    );
  });

  it("allows a listed email and auto-confirms the federated user", async () => {
    const handler = createPreSignUpHandler({
      allowedEmails: "Member@Example.com, other@example.com",
      allowedEmailDomains: "",
      ssmParameter: ""
    });
    const event = await handler(federatedEvent("member@example.com"));
    assert.equal(event.response.autoConfirmUser, true);
    assert.equal(event.response.autoVerifyEmail, true);
  });

  it("allows a listed domain and rejects everyone else", async () => {
    const handler = createPreSignUpHandler({
      allowedEmails: "",
      allowedEmailDomains: "study.example",
      ssmParameter: ""
    });
    const allowed = await handler(federatedEvent("alex@study.example"));
    assert.equal(allowed.response.autoConfirmUser, true);
    await assert.rejects(
      () => handler(federatedEvent("alex@gmail.com")),
      /membership list/
    );
  });

  it("merges an optional SSM allowlist and fails closed if SSM cannot be read", async () => {
    const handler = createPreSignUpHandler({
      allowedEmails: "",
      allowedEmailDomains: "",
      ssmParameter: "/study-group/allowlist",
      loadAllowlist: async () => parseAllowlistDocument({ emails: ["guest@example.com"] })
    });
    const allowed = await handler(federatedEvent("guest@example.com"));
    assert.equal(allowed.response.autoVerifyEmail, true);

    const failing = createPreSignUpHandler({
      allowedEmails: "member@example.com",
      allowedEmailDomains: "",
      ssmParameter: "/study-group/allowlist",
      loadAllowlist: async () => {
        throw new Error("ssm unavailable");
      }
    });
    await assert.rejects(
      () => failing(federatedEvent("member@example.com")),
      /could not be verified/
    );
  });

  it("rejects native username sign-up and allows admin-created users", async () => {
    const handler = createPreSignUpHandler({
      allowedEmails: "member@example.com",
      allowedEmailDomains: "",
      ssmParameter: ""
    });
    await assert.rejects(
      () => handler({
        triggerSource: "PreSignUp_SignUp",
        request: { userAttributes: { email: "member@example.com" } },
        response: {}
      }),
      /federated Google or Apple/
    );
    const admin = await handler({
      triggerSource: "PreSignUp_AdminCreateUser",
      request: { userAttributes: { email: "member@example.com" } },
      response: {}
    });
    assert.equal(admin.response.autoConfirmUser, true);
  });

  it("matches emails case-insensitively", () => {
    assert.equal(emailAllowed("Member@Example.COM", {
      emails: ["member@example.com"],
      domains: []
    }), true);
  });
});
