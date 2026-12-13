import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { stagingAccessStatus } from "./lib/staging-access";
import { refreshSupabaseSession } from "./lib/supabase/proxy";

const handleInternationalization = createMiddleware(routing);

function skipLocaleAndSession(pathname: string) {
  return (
    /^\/(?:api|serwist|~offline|_next|_vercel)/.test(pathname) ||
    pathname.includes(".")
  );
}

export default async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const tier = process.env.APP_ENV;
  const status = stagingAccessStatus({
    tier,
    pathname,
    authorization: request.headers.get("authorization"),
    password: process.env.MITHAQ_STAGING_PASSWORD,
  });

  if (status !== 200) {
    return new NextResponse(
      status === 503 ? "Staging access unavailable" : "Authentication required",
      {
        status,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex, nofollow",
          ...(status === 401
            ? {
                "WWW-Authenticate":
                  'Basic realm="Mithaq staging", charset="UTF-8"',
              }
            : {}),
        },
      },
    );
  }

  let response: NextResponse;
  if (skipLocaleAndSession(pathname)) {
    response = NextResponse.next();
  } else {
    const authResponse = await refreshSupabaseSession(request);
    response = handleInternationalization(request);

    for (const cookie of authResponse.cookies.getAll()) {
      response.cookies.set(cookie);
    }

    for (const header of ["cache-control", "expires", "pragma"] as const) {
      const value = authResponse.headers.get(header);
      if (value) {
        response.headers.set(header, value);
      }
    }
  }

  if (tier === "staging") {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: "/:path*",
};
