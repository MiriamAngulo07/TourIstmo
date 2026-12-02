import { currentViewer } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const viewer = await currentViewer();
  return Response.json(
    { authenticated: Boolean(viewer) },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
