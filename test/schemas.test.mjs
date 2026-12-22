import test from "node:test";
import assert from "node:assert/strict";
import { AREAS } from "../lib/areas.mjs";
import {
  announcementSchema,
  areaSchema,
  descriptionSchema,
  emailSchema,
  eventDateSchema,
  eventSchema,
  examsSchema,
  formsUrlSchema,
  hasPdfSignature,
  isGoogleFormsUrl,
  materialSchema,
  passwordSchema,
} from "../lib/schemas.mjs";


test("normalizes and bounds administrator email", () => {
  assert.equal(emailSchema.parse("  ADMIN@EXAMPLE.COM "), "admin@example.com");
  assert.equal(emailSchema.safeParse("not-an-email").success, false);
  assert.equal(emailSchema.safeParse(`${"a".repeat(245)}@example.com`).success, false);
});

test("enforces bcrypt-compatible administrator passwords", () => {
  assert.equal(passwordSchema.safeParse("Correct-Horse-123").success, true);
  assert.equal(passwordSchema.safeParse("short").success, false);
  assert.equal(passwordSchema.safeParse("á".repeat(37)).success, false);
});

test("accepts only areas from the shared catalog", () => {
  for (const area of AREAS) assert.equal(areaSchema.safeParse(area.id).success, true);
  assert.equal(areaSchema.safeParse("ROOT").success, false);
});

test("validates announcements and bounds server text", () => {
  assert.equal(announcementSchema.safeParse({ title: " Aviso ", body: "Texto" }).success, true);
  assert.equal(announcementSchema.safeParse({ title: " ", body: "Texto" }).success, false);
  assert.equal(announcementSchema.safeParse({ title: "Aviso", body: "x".repeat(10001) }).success, false);
});

test("counts each line break once in long texts", () => {
  const texto = "a\r\n".repeat(4000) + "b";
  assert.equal(announcementSchema.parse({ title: "Aviso", body: texto }).body, "a\n".repeat(4000) + "b");
  assert.equal(announcementSchema.safeParse({ title: "Aviso", body: "\r\n " }).success, false);
});

test("rejects impossible event dates", () => {
  assert.equal(eventDateSchema.safeParse("2026-12-09T19:30").success, true);
  assert.equal(eventDateSchema.safeParse("2026-02-30T19:30").success, false);
  assert.equal(eventSchema.safeParse({ title: "Reunion", body: "", start: "2026-12-09T19:30" }).success, true);
});

test("accepts only HTTPS Google Forms URLs", () => {
  assert.equal(isGoogleFormsUrl("https://forms.gle/abc123"), true);
  assert.equal(isGoogleFormsUrl("https://docs.google.com/forms/d/e/abc/viewform"), true);
  assert.equal(isGoogleFormsUrl("https://forms.gle.evil.test/abc"), false);
  assert.equal(isGoogleFormsUrl("http://forms.gle/abc"), false);
  assert.equal(formsUrlSchema.safeParse("").success, true);
});

test("validates material paths and actual PDF signatures", () => {
  assert.equal(materialSchema.safeParse({ title: "Guide", area: "LIDERES", pathname: "pdfs/550e8400-e29b-41d4-a716-446655440000_123456.pdf", exams: [], description: "" }).success, true);
  assert.equal(materialSchema.safeParse({ title: "Guide", area: "ROOT", pathname: "pdfs/guide.pdf", exams: [], description: "" }).success, false);
  assert.equal(materialSchema.safeParse({ title: "Guide", area: "LIDERES", pathname: "pdfs/../secret", exams: [], description: "" }).success, false);
  assert.equal(hasPdfSignature(new TextEncoder().encode("%PDF-1.7\nrest")), true);
  assert.equal(hasPdfSignature(new TextEncoder().encode("not a PDF")), false);
});

test("keeps material descriptions optional and bounded", () => {
  assert.equal(descriptionSchema.parse("  Uno\r\nDos  "), "Uno\nDos");
  assert.equal(descriptionSchema.safeParse("").success, true);
  assert.equal(descriptionSchema.safeParse("a\r\n".repeat(500)).success, true);
  assert.equal(descriptionSchema.safeParse("x".repeat(1001)).success, false);
});

test("accepts several exams and drops only the empty links", () => {
  assert.deepEqual(examsSchema.parse(["https://forms.gle/uno", "", "https://forms.gle/dos", "https://forms.gle/uno"]), ["https://forms.gle/uno", "https://forms.gle/dos", "https://forms.gle/uno"]);
  assert.equal(examsSchema.safeParse(["https://forms.gle/uno", "https://example.com"]).success, false);
  assert.equal(examsSchema.safeParse(Array(6).fill("")).success, false);
});
