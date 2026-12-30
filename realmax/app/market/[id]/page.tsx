import { notFound } from "next/navigation";
import Link from "next/link";
import { Photo } from "@/components/ListingCard";
import { db, me } from "@/lib/supabase";
import { makeOffer } from "@/lib/extra";
import { enquire } from "@/lib/actions";
import { report, save } from "@/lib/more";
export default async function Listing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params; const { msg } = await searchParams;
  const { data: l } = await (await db()).from("public_listings").select("*").eq("id", id).maybeSingle();
  if (!l) notFound();
  const user = await me();
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>{l.commodity} ({l.ref})</h1><div style={{ maxWidth: 420 }}><Photo l={l} /></div><p><Link href={`/supplier/${l.seller_id}`}>Visit supplier storefront</Link></p><div className="card">
    <p>Origin: {l.origin}<br />Quantity: {l.quantity} {l.unit}<br />Grade: {l.grade}<br />Assay: {l.assay_status}<br />Price: {l.price_note}<br />Delivery: {l.delivery}<br />Supplier: {l.company} ({l.verification})</p></div>
    {user ? <form className="stack" action={enquire}><input type="hidden" name="listing_id" value={l.id} /><textarea name="message" minLength={5} maxLength={2000} placeholder="Your enquiry or offer" required /><button>Send enquiry</button></form> : <p>Log in to enquire.</p>}
    {user && <><h2>Make an offer</h2><form className="stack" action={makeOffer}><input type="hidden" name="listing_id" value={l.id} /><input name="price" type="number" step="any" min="0.01" placeholder="Total price in USD" required /><input name="qty" type="number" step="any" min="0.001" placeholder={`Quantity (${l.unit})`} required /><input name="note" maxLength={1000} placeholder="Terms or note" /><button>Send offer</button></form>
      <form action={save}><input type="hidden" name="id" value={l.id} /><button>Save listing</button></form>
      <form action={report}><input type="hidden" name="id" value={l.id} /><input name="reason" placeholder="What looks wrong?" required /> <button>Report listing</button></form></>}
  </main>);
}
