import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/auth";
export async function POST(request: Request) {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response("Almacenamiento no disponible", { status: 503 });
  let body: HandleUploadBody;
  try { body = await request.json() as HandleUploadBody; } catch { return new Response("Solicitud no válida", { status: 400 }); }
  return Response.json(await handleUpload({ body, request,
    onBeforeGenerateToken: async () => ({ allowedContentTypes: ["application/pdf"], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true }),
  }));
}
