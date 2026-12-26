// Crea la cuenta o le cambia la contraseña. También apaga la verificación en dos pasos, por si se perdió el teléfono.
// Uso: node --env-file=.env prisma/crear-admin.mjs email contraseña
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { emailSchema, passwordSchema } from "../lib/schemas.mjs";
const [email, pass] = process.argv.slice(2);
const parsedEmail = emailSchema.safeParse(email ?? "");
const parsedPassword = passwordSchema.safeParse(pass ?? "");
if (!parsedEmail.success || !parsedPassword.success) throw new Error("Email valido y contrasena de 12 a 72 bytes");
const db = new PrismaClient(), hash = await bcrypt.hash(parsedPassword.data, 12), normalizedEmail = parsedEmail.data;
const admin = await db.admin.upsert({ where: { email: normalizedEmail }, update: { hash, totp: null, totpPendiente: null, totpPaso: null }, create: { email: normalizedEmail, hash } });
await db.authSession.updateMany({ where: { subject: admin.id, role: "admin", revokedAt: null }, data: { revokedAt: new Date() } });
console.log("Listo"); await db.$disconnect();
