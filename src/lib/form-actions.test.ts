import { test } from "node:test";
import assert from "node:assert/strict";
import { formActionsState, formScopes, ruleSchema, submittedFormScope } from "./form-actions.ts";

const notice = {
  destination: "/thank-you",
  notify: true,
  recipients: ["team@example.org"],
  sender_name: "השביל הזה",
  subject: "פנייה חדשה",
  intro: "",
  reply_to: "",
  fields: ["name", "email", "phone", "note", "form_page"],
};

test("the CRM identifies the four notification settings and excludes manual entries", () => {
  assert.equal(submittedFormScope("contact", "/"), "home");
  assert.equal(submittedFormScope("contact", "/contact"), "contact");
  assert.equal(submittedFormScope("contact", "/treks/langtang-valley"), "page");
  assert.equal(submittedFormScope("quote", "/"), "quote");
  assert.equal(submittedFormScope("manual", "/contact"), "manual");
});

test("use the traveller for replies by default and reject invalid mail destinations", () => {
  assert.equal(ruleSchema.parse(notice).reply_to, "");
  for (const bad of [
    { recipients: [] },
    { recipients: ["invalid"] },
    { reply_to: "invalid" },
    { subject: "Message\r\nCc: unexpected@example.org" },
    { destination: "https://example.com/" },
  ]) {
    assert.equal(ruleSchema.safeParse({ ...notice, ...bad }).success, false);
  }
});

test("the admin status needs the sender and key flag, never the credential", () => {
  const state = formActionsState.parse({
    forms: Object.keys(formScopes).map((scope) => ({ ...notice, scope, version: 1 })),
    connection: {
      sender: "site@forms.example.org",
      hasKey: true,
      version: 1,
      key: "must-be-omitted",
    },
    delivery: { home: { accepted: 1, waiting: 0, failed: 0 } },
  });
  assert.equal(state.forms.filter((rule) => rule.notify).length, 4);
  assert.equal(state.connection.hasKey, true);
  assert.equal("key" in state.connection, false);
  assert.equal(state.delivery["home"]?.accepted, 1);
});
