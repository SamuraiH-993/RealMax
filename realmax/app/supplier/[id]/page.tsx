import { notFound } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import { db, type Row } from "@/lib/supabase";
export default async function Supplier({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = await db();
  const rows = ((await s.from("public_listings").select("*").eq("seller_id", id)).data ?? []) as Row[];
  const { data } = await s.from("public_suppliers").select("*").eq("id", id).maybeSingle();
  const info = data ?? rows[0];
  if (!info) notFound();
  const reviews = ((await s.from("public_reviews").select("*").eq("seller_id", id).order("id", { ascending: false })).data ?? []) as Row[];
  return (<main className="wide"><section className="hero"><h1>{info.company}</h1><p>{info.verification}</p></section>
    <h2>Products</h2><div className="products">{rows.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    <h2>Reviews from buyers with an accepted offer</h2>{!reviews.length && <p>No reviews yet.</p>}{reviews.map((r) => <div className="card" key={r.id}>{r.rating} of 5 stars<br />{r.body}</div>)}</main>);
}
