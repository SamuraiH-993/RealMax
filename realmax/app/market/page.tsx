import ListingCard from "@/components/ListingCard";
import { db, type Row } from "@/lib/supabase";
type Query = { q?: string; commodity?: string; origin?: string; verification?: string; assay?: string };
const Sel = ({ n, label, o, d }: { n: string; label: string; o: string[]; d?: string }) => <label>{label}<select name={n} defaultValue={d}><option value="">All</option>{o.map((x) => <option key={x}>{x}</option>)}</select></label>;
export default async function Market({ searchParams }: { searchParams: Promise<Query> }) {
  const p = await searchParams;
  let query = (await db()).from("public_listings").select("*").order("id", { ascending: false }).limit(60);
  const term = (p.q ?? "").replace(/[^\p{L}\p{N} -]/gu, "").trim();
  if (term) query = query.or(`commodity.ilike.%${term}%,origin.ilike.%${term}%,ref.ilike.%${term}%,company.ilike.%${term}%`);
  if (p.commodity) query = query.eq("commodity", p.commodity);
  if (p.origin) query = query.ilike("origin", `%${p.origin}%`);
  if (p.verification) query = query.eq("verification", p.verification);
  if (p.assay) query = query.eq("assay_status", p.assay);
  const rows = ((await query).data ?? []) as Row[];
  return (<main className="wide split">
    <form className="panel" action="/market"><b>Filters</b><input type="hidden" name="q" value={term} />
      <Sel n="commodity" label="Commodity" d={p.commodity} o={["Gold","Copper","Cobalt","Tantalum","Other"]} />
      <label>Origin<input name="origin" defaultValue={p.origin} /></label>
      <Sel n="verification" label="Supplier verification" d={p.verification} o={["Identity checked","Company checked","Licence reviewed"]} />
      <Sel n="assay" label="Assay report" d={p.assay} o={["Available","Pending","Not provided"]} /><button>Apply</button></form>
    <section><h1>{term ? `Results for “${term}”` : "Marketplace"}</h1><p>{rows.length} listings shown</p>
      <div className="products">{rows.map((l) => <ListingCard key={l.id} l={l} />)}</div></section>
  </main>);
}
