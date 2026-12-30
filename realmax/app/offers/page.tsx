import Link from "next/link";
import { redirect } from "next/navigation";
import { db, me, type Row } from "@/lib/supabase";
import { review } from "@/lib/chat";
import { makeOffer, respond } from "@/lib/extra";
export default async function Offers({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const user = await me(); if (!user) redirect("/login");
  const { msg } = await searchParams;
  const rows = ((await (await db()).from("offers").select("*").order("id", { ascending: false })).data ?? []) as Row[];
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>Offers and counteroffers</h1>{!rows.length && <p>No offers yet.</p>}
    {rows.map((o) => <div className="card" key={o.id}><Link href={`/market/${o.listing_id}`}>Listing #{o.listing_id}</Link>: USD {o.price_usd} for quantity {o.quantity}<br />
      {o.author_id === user.id ? "Sent by you" : "Received"}, {o.status}, {new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Africa/Kampala" })}<br />{o.note}
      {o.status === "accepted" && o.buyer_id === user.id && <form action={review}><input type="hidden" name="offer" value={o.id} /><select name="rating">{[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select> <input name="body" maxLength={1000} placeholder="Review this supplier" /> <button>Publish review</button></form>}
      {o.status === "open" && o.author_id !== user.id && <><form action={respond}><input type="hidden" name="id" value={o.id} /><button name="accept" value="yes">Accept</button> <button name="accept" value="no">Reject</button></form>
        <form action={makeOffer}><input type="hidden" name="listing_id" value={o.listing_id} /><input type="hidden" name="buyer_id" value={o.buyer_id} />
          <input name="price" type="number" step="any" min="0.01" placeholder="Total USD" required /> <input name="qty" type="number" step="any" min="0.001" defaultValue={o.quantity} required /> <input name="note" placeholder="Note" /> <button>Counter</button></form></>}
    </div>)}</main>);
}
