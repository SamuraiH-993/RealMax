import Link from "next/link";
import { redirect } from "next/navigation";
import { db, me, type Row } from "@/lib/supabase";
import { markRead } from "@/lib/extra";
export default async function Notifications() {
  if (!(await me())) redirect("/login");
  const rows = ((await (await db()).from("notifications").select("*").order("id", { ascending: false }).limit(100)).data ?? []) as Row[];
  return (<main><h1>Notifications</h1><form action={markRead}><button>Mark all as read</button></form>
    {rows.map((n) => <p key={n.id}><Link href={n.link}>{n.read ? n.body : <b>{n.body}</b>}</Link></p>)}</main>);
}
