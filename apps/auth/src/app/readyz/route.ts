import { getAuth } from "../../server/authority";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getAuth().pool.query("SELECT 1");
    return Response.json({ status: "ready" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
