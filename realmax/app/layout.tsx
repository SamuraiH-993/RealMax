import "./globals.css";
import Shell from "@/components/Shell";
import { db, me } from "@/lib/supabase";
export const dynamic = "force-dynamic";
export const metadata = { title: "RealMax Mineral Exchange" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await me();
  const unread = user ? (await (await db()).from("notifications").select("id", { count: "exact", head: true }).eq("read", false)).count ?? 0 : 0;
  return <html lang="en"><body><Shell role={user?.role ?? null} name={user?.company || "Account"} unread={unread}>{children}</Shell></body></html>;
}
