import { notFound } from "next/navigation";
import { photo } from "@/components/ListingCard";
import { db, type Row } from "@/lib/supabase";
import { addDeal, review, setDeal, setRfq, setUser } from "@/lib/actions";
import { addSub, openDoc, resolveReport, reviewDoc, setSub } from "@/lib/more";
const Sel = ({ n, o, d }: { n: string; o: string[]; d?: string }) => <select name={n} defaultValue={d}>{o.map((x) => <option key={x}>{x}</option>)}</select>;
const Id = ({ id }: { id: string | number }) => <input type="hidden" name="id" value={id} />;
const TABLE: Record<string, string> = { users: "profiles", listings: "listings", rfqs: "rfqs", deals: "deals", audit: "audit_log", documents: "documents", reports: "reports", subscriptions: "subscriptions", offers: "offers" };
export default async function Section({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { section } = await params; const { msg } = await searchParams;
  if (!Object.hasOwn(TABLE, section)) notFound();
  const s = await db();
  let q = s.from(TABLE[section]!).select("*").limit(500);
  if (section === "audit") q = q.order("id", { ascending: false });
  const rows = ((await q).data ?? []) as Row[];
  const users = rows, listings = rows, rfqs = rows, deals = rows, logs = rows;
  const people = section === "subscriptions" ? (((await s.from("profiles").select("id,company,email")).data ?? []) as Row[]) : [];
  return (<main>{msg && <p className="msg">{msg}</p>}
    {section === "users" && <><h2>Users and verification</h2>{users.map((u) => <form className="card" action={setUser} key={u.id}><Id id={u.id} />{u.company} ({u.email})<br />
      <Sel n="role" d={u.role} o={["buyer","seller","admin","compliance","manager","finance"]} /> <Sel n="verification" d={u.verification} o={["Unverified","Identity checked","Company checked","Licence reviewed"]} /> <button>Save</button></form>)}</>}
    {section === "listings" && <><h2>Listing review</h2>{listings.map((l) => <form className="card" action={review} key={l.id}><Id id={l.id} />{l.image_path && <img src={photo(l.image_path)} alt="" width={120} />} {l.ref} {l.commodity} {l.quantity}{l.unit}, {l.origin}, {l.grade}<br />
      <Sel n="status" d={l.status} o={["pending","approved","rejected","suspended","withdrawn"]} /> <input name="reason" placeholder="Reason" defaultValue={l.reason ?? ""} /> <button>Save</button></form>)}</>}
    {section === "rfqs" && <><h2>Sourcing requests</h2>{rfqs.map((r) => <form className="card" action={setRfq} key={r.id}><Id id={r.id} />{r.commodity}, {r.quantity}, {r.origin_pref} to {r.destination}. {r.requirements}<br /><Sel n="status" d={r.status} o={["open","matched","closed"]} /> <button>Save</button></form>)}</>}
    {section === "deals" && <><h2>Transactions and commission</h2><form action={addDeal}><input name="listing_id" type="number" placeholder="Listing ID" required /> <input name="value_usd" type="number" step="any" placeholder="Value USD" required /> <input name="rate" type="number" step="0.01" placeholder="Rate %" required /> <Sel n="payer" o={["seller","buyer","split"]} /> <button>Add deal</button></form>
    {deals.map((d) => <form className="card" action={setDeal} key={d.id}><Id id={d.id} /><a href={`/invoice/${d.id}`}>Invoice</a> Listing #{d.listing_id}: USD {d.value_usd} at {d.rate}% = fee USD {d.fee_usd} ({d.payer}) <Sel n="status" d={d.status} o={["due","paid","overdue","waived","disputed"]} /> <button>Save</button></form>)}</>}
    {section === "audit" && <><h2>Audit log</h2>{logs.map((a) => <div key={a.id}>{a.at}: {a.action} {a.tbl}</div>)}</>}
    {section === "documents" && <><h2>Compliance documents</h2>{rows.map((d) => <div className="card" key={d.id}>{d.kind}, expires {d.expires_on ?? "n/a"} (owner {d.owner_id})
  <form action={openDoc}><input type="hidden" name="path" value={d.path} /><button>Open file</button></form>
  <form action={reviewDoc}><Id id={d.id} /><Sel n="status" d={d.status} o={["pending","accepted","rejected"]} /> <button>Save</button></form></div>)}</>}
    {section === "reports" && <><h2>Flagged listings</h2>{rows.map((r) => <form className="card" action={resolveReport} key={r.id}><Id id={r.id} />Listing #{r.listing_id}: {r.reason} ({r.status}) <button>Resolve</button></form>)}</>}
    {section === "subscriptions" && <><h2>Subscriptions</h2><form action={addSub}><select name="user_id">{people.map((p) => <option key={p.id} value={p.id}>{p.company} ({p.email})</option>)}</select> <Sel n="plan" o={["Basic","Verified","Enterprise","Buyer"]} /> <input name="price_usd" type="number" min="0" placeholder="USD per month" required /> <input name="renews_on" type="date" /> <button>Add</button></form>
  {rows.map((r) => <form className="card" action={setSub} key={r.id}><Id id={r.id} />{people.find((p) => p.id === r.user_id)?.company}: {r.plan}, USD {r.price_usd}, renews {r.renews_on} <Sel n="status" d={r.status} o={["active","overdue","cancelled"]} /> <button>Save</button></form>)}</>}
    {section === "offers" && <><h2>Offer history</h2>{rows.map((o) => <div className="card" key={o.id}>Listing #{o.listing_id}: USD {o.price_usd}, qty {o.quantity}, {o.status}, {o.created_at}</div>)}</>}
  </main>);
}
