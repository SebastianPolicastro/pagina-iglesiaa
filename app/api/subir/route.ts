import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/auth";
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  return Response.json(await handleUpload({ body, request,
    onBeforeGenerateToken: async () => ({ allowedContentTypes: ["application/pdf"], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true }),
  }));
}
