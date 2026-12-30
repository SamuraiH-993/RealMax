import Link from "next/link";
import { ClipboardList, PackagePlus, Search, ArrowLeftRight } from "lucide-react";
import ListingCard from "@/components/ListingCard";
import { db, type Row } from "@/lib/supabase";
const ACTIONS = [["/market", "Source minerals", "Browse reviewed listings", Search], ["/dashboard", "Sell", "Publish a listing", PackagePlus], ["/dashboard", "Request a quote", "Confidential sourcing", ClipboardList], ["/offers", "Negotiate", "Offers and counteroffers", ArrowLeftRight]] as const;
export default async function Home() {
  const rows = ((await (await db()).from("public_listings").select("*").order("id", { ascending: false }).limit(12)).data ?? []) as Row[];
  return (<main className="wide"><h1>Welcome to RealMax</h1><p className="muted">Minerals from Uganda and the DRC, in one workspace.</p>
    <div className="kpis">{ACTIONS.map(([href, title, text, Icon]) => <Link className="card action" href={href} key={title}><i><Icon size={22} /></i><b>{title}</b><span>{text}</span></Link>)}</div>
    <div className="chips">{["Gold","Copper","Cobalt","Tantalum","Other"].map((c) => <Link key={c} href={`/market?commodity=${c}`}>{c}</Link>)}</div>
    <h2>Latest listings</h2><div className="products">{rows.map((l) => <ListingCard key={l.id} l={l} />)}</div>
    {!rows.length && <div className="card">Approved listings will appear here.</div>}</main>);
}
