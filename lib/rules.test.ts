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
import { DEFAULT_SETTINGS, withDefaults } from "./content.ts";
import { layoutSchedule, SCHEDULE_DAYS } from "./schedule.ts";
import { schemas, settingsSchema } from "./validators.ts";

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

test("schedule items never overlap and stay inside the window", () => {
  const now = at("2027-01-10T12:00");
  const item = (id: string, start: string, end?: string) => ({
    id,
    startAt: at(start),
    endAt: end ? at(end) : null,
  });
  const placed = layoutSchedule(
    [
      item("running", "2027-01-08T09:00", "2027-01-11T18:00"),
      item("late tonight", "2027-01-10T23:30"),
      item("last day", "2027-02-06T10:00"),
      item("too far", "2027-02-07T00:00"),
      item("long", "2027-01-30T10:00", "2027-03-01T10:00"),
    ],
    now,
    8,
  );
  assert.deepEqual(placed.map((p) => p.item.id).sort(), ["last day", "late tonight", "long", "running"]);
  for (const a of placed) {
    assert.ok(a.start >= 0 && a.end <= SCHEDULE_DAYS && a.start <= a.from && a.end > a.to, a.item.id);
    for (const b of placed)
      if (a !== b && a.lane === b.lane) assert.ok(a.end <= b.start || b.end <= a.start, `${a.item.id} ${b.item.id}`);
  }
});
