import { hacerCopia } from "@/lib/copias";

// La copia de cada noche. La pide Vercel a la hora que dice "schedules" en vercel.json: desde afuera no se puede, porque ahí la función es privada.
export async function POST(request: Request) {
  if (request.headers.get("ce-type") !== "com.vercel.schedule.v1beta") return new Response(null, { status: 400 });
  await hacerCopia();
  return new Response(null, { status: 204 });
}
