import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "../../../server/authority";
import { authOrigin } from "../../../server/config";
import { openSetupLink } from "../../../server/setup";
import { setupCookies } from "../../../server/setup-session";

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/setup", authOrigin));
  const link = request.nextUrl.searchParams.get("token");
  const session = link && (await openSetupLink(getAuth().pool, link));
  if (session)
    for (const cookie of setupCookies(session)) response.cookies.set(cookie);
  return response;
}
