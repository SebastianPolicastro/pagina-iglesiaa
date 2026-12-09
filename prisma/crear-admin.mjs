// Uso: node --env-file=.env prisma/crear-admin.mjs email contraseña
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const [email, pass] = process.argv.slice(2);
if (!email || !pass || pass.length < 12) throw new Error("Email y contraseña de 12+ caracteres");
const db = new PrismaClient(), hash = await bcrypt.hash(pass, 12);
await db.admin.upsert({ where: { email: email.toLowerCase() }, update: { hash }, create: { email: email.toLowerCase(), hash } });
console.log("Listo"); await db.$disconnect();
