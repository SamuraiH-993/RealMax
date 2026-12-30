import { notFound, redirect } from "next/navigation";
import { db, me, type Row } from "@/lib/supabase";
import { send } from "@/lib/chat";
export default async function Chat({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const user = await me(); if (!user) redirect("/login");
  const { id } = await params; const { msg } = await searchParams; const s = await db();
  const { data: e } = await s.from("enquiries").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  const rows = ((await s.from("messages").select("*").eq("enquiry_id", id).order("id")).data ?? []) as Row[];
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>Chat about listing #{e.listing_id}</h1><div className="chat"><p>{e.message}</p>
    {rows.map((m) => <p key={m.id} className={m.author_id === user.id ? "mine" : ""}>{m.body}</p>)}</div>
    <form className="search" action={send}><input type="hidden" name="id" value={e.id} /><input name="body" placeholder="Write a message" maxLength={2000} required /><button>Send</button></form>
    <p><a href={`/messages/${e.id}`}>Check for new messages</a></p></main>);
}
