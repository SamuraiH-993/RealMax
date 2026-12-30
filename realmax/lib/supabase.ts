import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function db() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try { list.forEach((c) => store.set(c.name, c.value, c.options)); } catch { /* read-only in pages; middleware refreshes */ }
      },
    },
  });
}

export async function me() {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return null;
  const { data } = await s.from("profiles").select("*").eq("id", user.id).single();
  return data as { id: string; role: string; company: string | null; verification: string } | null;
}
export const STAFF = ["admin", "compliance", "manager", "finance"];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
