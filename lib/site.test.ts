import assert from "node:assert/strict";
import test from "node:test";
import { calendarFile, googleCalendarUrl } from "./calendar.ts";
import { toCsv } from "./csv.ts";
import { halftone, halftonePaths, hash } from "./halftone.ts";
import { outline } from "./markdown.ts";
import { messageSchema, passwordSchema, registrationSchema } from "./validators.ts";

test("CSV cells are quoted and can't run as formulas", () => {
  const csv = toCsv([
    ["Name", "Answer"],
    ['Asha "Ace", K', "=1+1"],
    [null, " @SUM(A1)"],
    ["Multi\nline", "-5"],
  ]);
  assert.equal(csv, '\uFEFFName,Answer\r\n"Asha ""Ace"", K",\'=1+1\r\n,\' @SUM(A1)\r\n"Multi\nline",\'-5\r\n');
});

const event = {
  id: "e1",
  title: "Build, ship; repeat",
  description: `Line one\nLine two ${"é".repeat(60)}`,
  venue: "Lab 3",
  startAt: new Date("2027-03-10T12:30:00Z"),
  endAt: null,
  updatedAt: new Date("2027-01-01T00:00:00Z"),
};

test("calendar files escape text and fold long lines", () => {
  const file = calendarFile(event, "https://club.example/events/build");
  assert.match(file, /SUMMARY:Build\\, ship\\; repeat\r\n/);
  assert.match(file, /DTSTART:20270310T123000Z\r\n/);
  assert.doesNotMatch(file, /DTEND/);
  for (const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.match(file.replaceAll("\r\n ", ""), new RegExp(`DESCRIPTION:Line one\\\\nLine two é{60}\r\n`));
  assert.match(googleCalendarUrl(event, "https://club.example"), /dates=20270310T123000Z%2F20270310T123000Z/);
});

test("the outline skips code and keeps link text", () => {
  const body = "# Start\ntext\n```\n## not a heading\n```\n## Use [the docs](https://x.example) **now**\n### deeper\n";
  assert.deepEqual(outline(body), [
    { id: "start", text: "Start" },
    { id: "use-the-docs-now", text: "Use the docs now" },
  ]);
});

test("a cover is the same every time and never blank", () => {
  for (const seed of ["a", "lecture-notes", "workshop", "नमस्ते", ""]) {
    const cells = halftone(hash(seed), 48, 32);
    assert.deepEqual(cells, halftone(hash(seed), 48, 32));
    assert.ok(cells.filter(Boolean).length > 150, seed);
    assert.ok(halftonePaths(cells, 48, false).length > 1, seed);
  }
});

test("registration details", () => {
  const details = { name: " Asha ", email: " Asha@Example.com ", phone: "", course: "" };
  assert.deepEqual(registrationSchema(null).parse(details), {
    name: "Asha",
    email: "asha@example.com",
    phone: null,
    course: null,
    answer: null,
  });
  assert.equal(registrationSchema("Why?").safeParse(details).success, false);
  assert.equal(registrationSchema(null).safeParse({ ...details, phone: "call me" }).success, false);
  assert.equal(registrationSchema(null).safeParse({ ...details, email: "asha" }).success, false);
});

test("messages and passwords", () => {
  assert.equal(messageSchema.safeParse({ name: "A", email: "a@b.example", body: "  " }).success, false);
  assert.equal(passwordSchema.safeParse("short").success, false);
  assert.equal(passwordSchema.safeParse("é".repeat(40)).success, false);
  assert.equal(passwordSchema.safeParse("long enough password").success, true);
});
