import { redirect } from "next/navigation";
import { db, me, type Row } from "@/lib/supabase";
import { addPhoto } from "@/lib/photo";
import { addListing, addRfq, reply, withdraw } from "@/lib/actions";
const F = ({ n, p }: { n: string; p: string }) => <input name={n} placeholder={p} required />;
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const user = await me(); if (!user) redirect("/login");
  const { msg } = await searchParams; const s = await db();
  const [L, E, R] = await Promise.all([
    s.from("listings").select("*").eq("seller_id", user.id),
    s.from("enquiries").select("*").order("id", { ascending: false }),
    s.from("rfqs").select("*").eq("buyer_id", user.id),
  ]);
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>{user.company}</h1><p>Role: {user.role}. Verification: {user.verification}</p>
    {user.role === "seller" && <><h2>New listing</h2><form className="stack" action={addListing}>
      <select name="commodity">{["Gold","Copper","Cobalt","Tantalum","Other"].map((c) => <option key={c}>{c}</option>)}</select>
      <F n="origin" p="Country of origin" /><input name="quantity" type="number" step="any" min="0.001" placeholder="Quantity" required /><F n="unit" p="Unit (kg, tonnes)" />
      <F n="grade" p="Purity/grade and method, or Pending" /><select name="assay_status"><option>Available</option><option>Pending</option><option>Not provided</option></select>
      <F n="price_note" p="Price, currency and basis" /><F n="delivery" p="Delivery location and terms" /><button>Submit for review</button></form>
      <h2>My listings</h2>{(L.data ?? []).map((l: Row) => <div className="card" key={l.id}>{l.ref}: {l.status} {l.reason}
        <form action={addPhoto}><input type="hidden" name="id" value={l.id} /><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /> <button>Add photo (max 3 MB)</button></form>
        {l.status !== "withdrawn" && <form action={withdraw}><input type="hidden" name="id" value={l.id} /><button>Withdraw</button></form>}</div>)}</>}
    <h2>Enquiries</h2>{(E.data ?? []).map((e: Row) => <div className="card" key={e.id}>Listing #{e.listing_id}: {e.message}<br /><b>{e.reply}</b> <a href={`/messages/${e.id}`}>Open chat</a>
      {(L.data ?? []).some((l: Row) => l.id === e.listing_id) && <form action={reply}><input type="hidden" name="id" value={e.id} /><input name="reply" placeholder="Reply or quotation" required /> <button>Send</button></form>}</div>)}
    <h2>Confidential sourcing request</h2><form className="stack" action={addRfq}><F n="commodity" p="Commodity" /><F n="quantity" p="Quantity" /><input name="origin_pref" placeholder="Origin preference" /><F n="destination" p="Destination" /><textarea name="requirements" placeholder="Assay, terms, timing" /><button>Send request</button></form>
    {(R.data ?? []).map((r: Row) => <div className="card" key={r.id}>{r.commodity}, {r.quantity} to {r.destination}: {r.status}</div>)}
  </main>);
}
