import assert from "node:assert/strict";
import test from "node:test";
import {
  ago,
  deadlineState,
  fromInputValue,
  greeting,
  imageType,
  isPastEvent,
  registrationState,
  slugify,
  toInputValue,
} from "./rules.ts";
import { DEFAULT_SETTINGS, withDefaults } from "./content.ts";
import { inviteSchema, profileSchema, schemas, settingsSchema, signUpSchema, submissionSchemas } from "./validators.ts";
import { localPath } from "./form.ts";

const at = (value: string) => fromInputValue(value);

test("form times are read and written as India time", () => {
  assert.equal(at("2027-01-10T09:30").toISOString(), "2027-01-10T04:00:00.000Z");
  assert.equal(toInputValue(at("2027-01-10T00:15")), "2027-01-10T00:15");
});

test("a multi-day event stays upcoming until it ends", () => {
  const event = { startAt: at("2027-01-10T09:00"), endAt: at("2027-01-11T18:00") };
  assert.equal(isPastEvent(event, at("2027-01-11T17:59")), false);
  assert.equal(isPastEvent(event, at("2027-01-11T18:01")), true);
});

test("an event without an end stays upcoming through its day", () => {
  const event = { startAt: at("2027-01-10T09:00"), endAt: null };
  assert.equal(isPastEvent(event, at("2027-01-10T23:59")), false);
  assert.equal(isPastEvent(event, at("2027-01-11T00:00")), true);
});

test("a finished event never shows open registration", () => {
  const event = { startAt: at("2027-01-10T09:00"), endAt: null, regStatus: "OPEN" as const };
  assert.equal(registrationState(event, at("2027-01-10T10:00")), "OPEN");
  assert.equal(registrationState(event, at("2027-01-12T10:00")), "COMPLETED");
});

test("closing soon covers exactly the next seven days", () => {
  const now = at("2027-01-10T12:00");
  assert.equal(deadlineState(null, now), null);
  assert.equal(deadlineState(at("2027-01-10T11:59"), now), "passed");
  assert.equal(deadlineState(at("2027-01-17T12:00"), now), "soon");
  assert.equal(deadlineState(at("2027-01-17T12:01"), now), "later");
});

test("slugs", () => {
  assert.equal(slugify("  Fine-tuning Llamas: a café guide! "), "fine-tuning-llamas-a-cafe-guide");
  assert.equal(slugify("नमस्ते"), "");
});

test("image type comes from the bytes", () => {
  assert.equal(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(imageType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
});

const update = {
  title: "Hack",
  description: "A hackathon",
  categoryId: "update-hackathon",
  source: "Devfolio",
  externalUrl: "https://example.com",
  deadline: "",
  isFeatured: false,
};

const event = {
  title: "Hack night",
  description: "Build",
  categoryId: "event-hackathon",
  startAt: "2027-01-10T09:00",
  endAt: "",
  venue: "Lab",
  eligibility: "",
  requirements: "",
  regMode: "LINK",
  regStatus: "OPEN",
  registrationUrl: "https://example.com",
  capacity: "",
  waitlist: true,
  regQuestion: "",
  posterUrl: "",
  slug: "",
};

test("links must be http or https", () => {
  assert.equal(schemas.updates.safeParse(update).success, true);
  for (const externalUrl of ["javascript:alert(1)", "data:text/html,x", "example.com"])
    assert.equal(schemas.updates.safeParse({ ...update, externalUrl }).success, false, externalUrl);
  assert.equal(schemas.updates.parse({ ...update, externalUrl: "", source: "" }).externalUrl, null);
  assert.equal(submissionSchemas.opportunity.safeParse(update).success, true);
  assert.equal(submissionSchemas.opportunity.safeParse({ ...update, externalUrl: "" }).success, false);
  const article = { title: "T", description: "D", body: "B", categoryId: "c" };
  assert.equal(submissionSchemas.article.parse(article).coverUrl, null);
  const project = { title: "Bot", description: "D", builders: "Asha", body: "", coverUrl: "", demoUrl: "", repoUrl: "" };
  assert.equal(submissionSchemas.project.safeParse(project).success, true);
  assert.equal(submissionSchemas.project.safeParse({ ...project, coverUrl: "https://example.com/a.png" }).success, false);
});

test("event rules", () => {
  assert.equal(schemas.events.safeParse(event).success, true);
  const bad = [
    { endAt: "2027-01-09T09:00" },
    { registrationUrl: "" },
    { startAt: "2027-13-40T09:00" },
    { title: "   " },
    { posterUrl: "https://evil.example/x.png" },
    { capacity: "0" },
    { capacity: "2.5" },
  ];
  for (const change of bad)
    assert.equal(schemas.events.safeParse({ ...event, ...change }).success, false, JSON.stringify(change));
  assert.equal(
    schemas.events.safeParse({ ...event, regStatus: "CLOSED", registrationUrl: "" }).success,
    true,
  );
});

test("events without registration need no link", () => {
  assert.equal(schemas.events.safeParse({ ...event, regMode: "NONE", registrationUrl: "" }).success, true);
});

test("settings accept the defaults and reject unsafe links", () => {
  assert.equal(settingsSchema.safeParse(DEFAULT_SETTINGS).success, true);
  for (const href of ["javascript:alert(1)", "//evil.example", "/\\evil.example", "events", "https://"])
    assert.equal(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, primaryHref: href }).success, false, href);
  assert.equal(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, announcementOn: true }).success, false);
  const twice = [DEFAULT_SETTINGS.home[0], DEFAULT_SETTINGS.home[0]];
  assert.equal(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, home: twice }).success, false);
});

test("saved settings keep their order and gain new home sections", () => {
  const home = [{ ...DEFAULT_SETTINGS.home[2], visible: false }, DEFAULT_SETTINGS.home[0]];
  const merged = withDefaults({ name: "Club", home });
  assert.equal(merged.name, "Club");
  assert.deepEqual(merged.home.slice(0, 2), home);
  assert.equal(merged.home.length, DEFAULT_SETTINGS.home.length);
});

test("sign-up needs a branch, and presidents need one too", () => {
  const student = { name: "Asha", email: "Asha@Example.com", password: "long enough password", again: "long enough password", branchId: "cse" };
  assert.equal(signUpSchema.parse(student).email, "asha@example.com");
  assert.equal(signUpSchema.safeParse({ ...student, branchId: "" }).success, false);
  assert.equal(signUpSchema.safeParse({ ...student, password: "sixsix", again: "sixsix" }).success, true);
  const wrong = (changes: object) => signUpSchema.safeParse({ ...student, ...changes }).error?.issues.map(({ path }) => path[0]);
  assert.deepEqual(wrong({ again: "something else" }), ["again"]);
  assert.deepEqual(wrong({ password: "five5", again: "" }), ["password"]);
  const invite = { name: "Ravi", email: "ravi@example.com", role: "BRANCH_PRESIDENT", branchId: "" };
  assert.equal(inviteSchema.safeParse(invite).success, false);
  assert.equal(inviteSchema.safeParse({ ...invite, branchId: "cse" }).success, true);
  assert.equal(inviteSchema.parse({ ...invite, role: "CONTENT_MANAGER" }).branchId, null);
  assert.equal(inviteSchema.safeParse({ ...invite, role: "STUDENT", branchId: "cse" }).success, false);
});

test("profiles keep skills unique and links on the right site", () => {
  const profile = { handle: "", headline: "", bio: "", skills: "Python, python , PyTorch,,", githubUrl: "", linkedinUrl: "", websiteUrl: "", entries: [] };
  assert.deepEqual(profileSchema.parse(profile).skills, ["python", "PyTorch"]);
  const github = (githubUrl: string) => profileSchema.safeParse({ ...profile, githubUrl }).success;
  assert.equal(github("https://github.com/asha"), true);
  for (const url of ["https://github.com.evil.example/asha", "https://evilgithub.com/asha", "javascript:alert(1)", "github.com/asha"])
    assert.equal(github(url), false, url);
  const entry = { kind: "PROJECT", title: "Bot", detail: "", url: "", when: "" };
  assert.equal(profileSchema.safeParse({ ...profile, entries: [entry] }).success, true);
  assert.equal(profileSchema.safeParse({ ...profile, entries: [{ ...entry, url: "javascript:alert(1)" }] }).success, false);
});

test("sign-in only returns people to pages on this site", () => {
  assert.equal(localPath("/events/build-night?tab=1#register"), "/events/build-night?tab=1#register");
  for (const next of ["//evil.example", "/\\evil.example", "https://evil.example", "events", "", undefined, ["/a"]])
    assert.equal(localPath(next), null, String(next));
});

test("times read as people say them, in India time", () => {
  const now = at("2027-01-10T12:00");
  const cases = [
    ["2027-01-10T12:00", "just now"],
    ["2027-01-10T11:45", "15 minutes ago"],
    ["2027-01-10T09:00", "3 hours ago"],
    ["2027-01-09T09:00", "yesterday"],
    ["2027-01-07T23:00", "3 days ago"],
    ["2026-12-20T09:00", "20 Dec 2026"],
  ];
  for (const [when, text] of cases) assert.equal(ago(at(when), now), text);
  assert.deepEqual(
    ["04:30", "05:00", "12:00", "17:00"].map((time) => greeting(at(`2027-01-10T${time}`))),
    ["Good evening", "Good morning", "Good afternoon", "Good evening"],
  );
});
