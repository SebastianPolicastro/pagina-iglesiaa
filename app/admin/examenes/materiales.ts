import { nombreArea } from "@/lib/areas";
import { db } from "@/lib/db";

// Los materiales para elegir de cuál es el examen
export const materialesParaElegir = async () => (await db.material.findMany({ orderBy: [{ area: "asc" }, { date: "asc" }], select: { id: true, title: true, area: true } })).map(m => ({ id: m.id, nombre: `${nombreArea(m.area)}: ${m.title}` }));
