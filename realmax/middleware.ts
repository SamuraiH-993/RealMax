import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const hits = new Map<string, { n: number; until: number }>();
function limited(req: NextRequest) {
  if (req.method !== "POST") return false;
  const ip = req.headers.get("true-client-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const auth = ["/login", "/reset", "/mfa"].includes(req.nextUrl.pathname);
  const key = `${ip}:${auth}`; const now = Date.now();
  if (hits.size > 5000) hits.clear();
  let h = hits.get(key);
  if (!h || h.until < now) hits.set(key, (h = { n: 0, until: now + 60_000 }));
  return ++h.n > (auth ? 10 : 60);
}

export async function middleware(req: NextRequest) {
  if (limited(req)) return new NextResponse("Too many requests. Wait a minute.", { status: 429 });
  let res = NextResponse.next({ request: req });
  const s = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach((c) => req.cookies.set(c.name, c.value));
        res = NextResponse.next({ request: req });
        list.forEach((c) => res.cookies.set(c.name, c.value, c.options));
      },
    },
  });
  await s.auth.getUser();
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
