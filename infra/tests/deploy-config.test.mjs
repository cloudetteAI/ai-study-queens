import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function read(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function configReady(config) {
  const value = (key) => (config && typeof config[key] === "string" ? config[key].trim() : "");
  return Boolean(value("userPoolId") && value("clientId") && value("cognitoDomain") && value("apiUrl"));
}

describe("GitHub Pages preview config", () => {
  it("keeps committed config.json empty so Sign in stays Coming soon", () => {
    const config = JSON.parse(read("config.json"));
    assert.equal(config.userPoolId, "");
    assert.equal(config.clientId, "");
    assert.equal(config.cognitoDomain, "");
    assert.equal(config.apiUrl, "");
    assert.equal(config.redirectUri, "");
    assert.equal(configReady(config), false);
  });

  it("treats populated Cognito settings as ready for live sign-in", () => {
    assert.equal(configReady({
      userPoolId: "us-east-1_example",
      clientId: "client-example",
      cognitoDomain: "https://example.auth.us-east-1.amazoncognito.com",
      apiUrl: "https://example.execute-api.us-east-1.amazonaws.com"
    }), true);
  });
});

describe("production SAM template hardening", () => {
  const template = read("infra/template.yaml");

  it("requires Cognito auth on the weekly feed and omits Authorizer NONE", () => {
    assert.equal(template.includes("Authorizer: NONE"), false);
    assert.match(template, /Path: \/courses\/\{courseId\}\/weeks\/\{weekId\}/);
    assert.match(template, /DefaultAuthorizer: CognitoJwt/);
  });

  it("gates localhost behind EnableLocalDev defaulting to false", () => {
    assert.match(template, /EnableLocalDev:[\s\S]*Default: "false"/);
    assert.match(template, /LocalDevEnabled: !Equals \[!Ref EnableLocalDev, "true"\]/);
    assert.equal(/CallbackURLs:\n\s+- !Sub "https:\/\/\$\{SiteDomain\}\/"\n\s+- !Ref DevOrigin/.test(template), false);
  });

  it("adds a PreSignUp allowlist trigger, least-privilege DynamoDB actions, and API throttling", () => {
    assert.match(template, /Trigger: PreSignUp/);
    assert.match(template, /AllowedEmails:/);
    assert.match(template, /dynamodb:GetItem/);
    assert.match(template, /dynamodb:Query/);
    assert.equal(template.includes("DynamoDBCrudPolicy"), false);
    assert.match(template, /ThrottlingBurstLimit: 40/);
    assert.match(template, /ThrottlingRateLimit: 20/);
  });
});
