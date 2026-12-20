import assert from "node:assert/strict";
import test from "node:test";
import {
  deadlineState,
  fromInputValue,
  imageType,
  isPastEvent,
  registrationState,
  slugify,
  toInputValue,
} from "./rules.ts";
import { schemas } from "./validators.ts";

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
  category: "HACKATHON",
  source: "Devfolio",
  externalUrl: "https://example.com",
  deadline: "",
  isFeatured: false,
};

const event = {
  title: "Hack night",
  description: "Build",
  type: "HACKATHON",
  startAt: "2027-01-10T09:00",
  endAt: "",
  venue: "Lab",
  eligibility: "",
  requirements: "",
  regStatus: "OPEN",
  registrationUrl: "https://example.com",
  posterUrl: "",
  slug: "",
};

test("links must be http or https", () => {
  assert.equal(schemas.updates.safeParse(update).success, true);
  for (const externalUrl of ["javascript:alert(1)", "data:text/html,x", "example.com", ""])
    assert.equal(schemas.updates.safeParse({ ...update, externalUrl }).success, false, externalUrl);
});

test("event rules", () => {
  assert.equal(schemas.events.safeParse(event).success, true);
  const bad = [
    { endAt: "2027-01-09T09:00" },
    { registrationUrl: "" },
    { startAt: "2027-13-40T09:00" },
    { title: "   " },
    { posterUrl: "https://evil.example/x.png" },
  ];
  for (const change of bad)
    assert.equal(schemas.events.safeParse({ ...event, ...change }).success, false, JSON.stringify(change));
  assert.equal(
    schemas.events.safeParse({ ...event, regStatus: "CLOSED", registrationUrl: "" }).success,
    true,
  );
});
