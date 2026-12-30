import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import Print from "./Print";
export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = await db();
  const { data: d } = await s.from("deals").select("*").eq("id", id).maybeSingle();
  if (!d) notFound();
  const { data: l } = await s.from("listings").select("*").eq("id", d.listing_id).single();
  const { data: p } = await s.from("profiles").select("company,email").eq("id", l?.seller_id).single();
  const usd = (n: number) => `USD ${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  return (<main><h1>Commission invoice INV-{String(d.id).padStart(6, "0")}</h1>
    <p>Realmax Gems Ltd, Uganda</p><p>Date: {new Date(d.created_at).toLocaleDateString("en-GB", { timeZone: "Africa/Kampala" })}</p>
    <p>Supplier: {p?.company} ({p?.email})<br />Listing: {l?.ref}, {l?.commodity}</p>
    <p>Transaction value: {usd(d.value_usd)}<br />Commission rate: {d.rate}%<br /><b>Total commission: {usd(d.fee_usd)}</b><br />
      Payable by: {d.payer === "split" ? "buyer and supplier in equal shares" : d.payer}<br />Status: {d.status}</p>
    <p>Taxes are not included.</p><Print /></main>);
}
