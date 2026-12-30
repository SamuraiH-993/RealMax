import { notFound } from "next/navigation";
import { db, type Row } from "@/lib/supabase";
const TEXT: Record<string, [string, string[]]> = {
  about: ["About RealMax", ["RealMax Mineral Exchange is a specialist B2B marketplace proposed by Realmax Gems Ltd, Uganda.", "It connects mineral suppliers with international buyers, starting with the Uganda and DRC corridor."]],
  "how-it-works": ["How it works", ["Register and upload your documents.", "Compliance staff review suppliers and listings.", "Buyers enquire or send a confidential sourcing request.", "Fees are agreed in writing before a transaction. RealMax does not hold client money."]],
  verification: ["What verification means", ["Unverified: no substantive checks completed.", "Identity checked: specified identity checks for the named person.", "Company checked: specified registration information reviewed.", "Licence reviewed: a stated licence was reviewed. It is not a blanket guarantee."]],
  suppliers: ["Find a supplier", []],
};
export default async function Info({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  if (!Object.hasOwn(TEXT, page)) notFound();
  const [title, lines] = TEXT[page]!;
  const rows: Row[] = page === "suppliers" ? (await (await db()).from("public_suppliers").select("*")).data ?? [] : [];
  return (<main><h1>{title}</h1>{lines.map((l) => <p key={l}>{l}</p>)}
    <div className="grid">{rows.map((r, i) => <div className="card" key={i}><h3><a href={`/supplier/${r.id}`}>{r.company}</a></h3>{r.verification}</div>)}</div></main>);
}
