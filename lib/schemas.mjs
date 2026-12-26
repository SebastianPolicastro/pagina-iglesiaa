import { z } from "zod";
import { AREAS } from "./areas.mjs";

const areaIds = AREAS.map((area) => area.id);

export const emailSchema = z.string().trim().toLowerCase().max(254).email();
export const passwordSchema = z.string().min(12).refine((value) => new TextEncoder().encode(value).length <= 72);
export const titleSchema = z.string().trim().min(1).max(160);
export const areaSchema = z.string().refine((value) => areaIds.includes(value));
export const isGoogleFormsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      ((url.hostname === "forms.gle" && url.pathname.length > 1) ||
       (url.hostname === "docs.google.com" && url.pathname.startsWith("/forms/")));
  } catch { return false; }
};
export const formsUrlSchema = z.union([z.literal(""), z.string().max(2048).refine(isGoogleFormsUrl)]);
// Los campos vacíos se descartan. Un link repetido se guarda igual: si no, parecería que el examen no se agregó.
export const examsSchema = z.array(formsUrlSchema).max(5).transform((urls) => urls.filter(Boolean));
// Los formularios mandan los saltos de línea como dos caracteres: se unifican antes de contar.
const bodySchema = (min, max) => z.string().transform((value) => value.replace(/\r\n?/g, "\n").trim()).pipe(z.string().min(min).max(max));
export const eventDateSchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(`${value}:00-03:00`);
  return Number.isFinite(date.getTime()) && new Date(date.getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16) === value;
}).transform((value) => new Date(`${value}:00-03:00`));
export const announcementSchema = z.object({ title: titleSchema, body: bodySchema(1, 10000) });
export const eventSchema = z.object({
  title: titleSchema, body: bodySchema(0, 1000), start: eventDateSchema,
  end: z.union([z.literal("").transform(() => null), eventDateSchema]).default(""),
  place: z.string().trim().max(160).default(""),
}).refine(({ start, end }) => !end || end > start);
export const descriptionSchema = bodySchema(0, 1000);
export const pdfPathSchema = z.string().regex(/^pdfs\/[A-Za-z0-9_-]{1,120}\.pdf$/);
export const materialSchema = z.object({
  title: titleSchema,
  area: areaSchema,
  pathname: pdfPathSchema,
  exams: examsSchema,
  description: descriptionSchema,
});
export const materialEditSchema = z.object({ title: titleSchema, area: areaSchema, exams: examsSchema, description: descriptionSchema });
export const hasPdfSignature = (bytes) => new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-");
