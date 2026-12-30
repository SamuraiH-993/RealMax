import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (code) await (await db()).auth.exchangeCodeForSession(code);
  redirect("/reset");
}
