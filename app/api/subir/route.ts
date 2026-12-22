import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/auth";
import { pdfPathSchema } from "@/lib/schemas.mjs";
export async function POST(request: Request) {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response("Almacenamiento no disponible", { status: 503 });
  let body: HandleUploadBody;
  try { body = await request.json() as HandleUploadBody; } catch { return new Response("Solicitud no válida", { status: 400 }); }
  try {
    return Response.json(await handleUpload({ body, request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pdfPathSchema.safeParse(pathname).success) throw new Error("Nombre de archivo no válido.");
        return { allowedContentTypes: ["application/pdf"], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true };
      },
    }));
  } catch (error) { console.error("No se pudo autorizar la subida", error); return new Response("Solicitud no válida", { status: 400 }); }
}
