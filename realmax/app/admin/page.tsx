import Link from "next/link";
import { db, type Row } from "@/lib/supabase";
function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map((d) => d[1]));
  return <div className="card"><h3>{title}</h3>{data.map(([k, n]) => <div className="bar" key={k}><span>{k}</span><div><b style={{ width: `${(n / max) * 100}%` }} /></div>{n}</div>)}</div>;
}
export default async function Overview() {
  const s = await db();
  const get = async (t: string) => ((await s.from(t).select("*").limit(1000)).data ?? []) as Row[];
  const [u, l, r, d, docs, p] = await Promise.all(["profiles", "listings", "rfqs", "deals", "documents", "subscriptions"].map(get));
  const sum = (a: Row[], k: string) => a.reduce((t, x) => t + Number(x[k]), 0);
  const count = (a: Row[], k: string, val: string) => a.filter((x) => x[k] === val).length;
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
  const kpis: [string, string | number][] = [["Gross transaction value", usd(sum(d, "value_usd"))], ["Fees collected", usd(sum(d.filter((x) => x.status === "paid"), "fee_usd"))],
    ["Active listings", count(l, "status", "approved")], ["Suppliers", count(u, "role", "seller")], ["Buyers", count(u, "role", "buyer")], ["Monthly subscriptions", usd(sum(p.filter((x) => x.status === "active"), "price_usd"))]];
  const queue: [string, number, string][] = [["Listings awaiting review", count(l, "status", "pending"), "/admin/listings"], ["Documents to check", count(docs, "status", "pending"), "/admin/documents"], ["Open quote requests", count(r, "status", "open"), "/admin/rfqs"], ["Overdue fees", count(d, "status", "overdue"), "/admin/deals"]];
  return (<main className="wide"><h1>Overview</h1><p className="muted">Figures show only what your role may access.</p>
    <div className="kpis">{kpis.map(([k, n]) => <div className="card kpi" key={k}><span>{k}</span><strong>{n}</strong></div>)}</div>
    <div className="grid"><Bars title="Listings by commodity" data={["Gold","Copper","Cobalt","Tantalum","Other"].map((c) => [c, count(l, "commodity", c)])} />
      <Bars title="Listings by status" data={["pending","approved","rejected","suspended","withdrawn"].map((c) => [c, count(l, "status", c)])} />
      <div className="card"><h3>Needs attention</h3>{queue.map(([k, n, h]) => <Link className="task" href={h} key={k}>{k}<em>{n}</em></Link>)}</div></div></main>);
}
