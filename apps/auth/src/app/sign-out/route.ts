import { NextResponse } from "next/server";
import { getAuth } from "../../server/authority";
import { authOrigin } from "../../server/config";

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/sign-in", authOrigin));
  const signedOut = await getAuth().authority.api.signOut({
    headers: request.headers,
    asResponse: true,
  });
  for (const cookie of signedOut.headers.getSetCookie())
    response.headers.append("set-cookie", cookie);
  return response;
}
