"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeftRight, Bell, Building2, ClipboardList, CreditCard, DollarSign, FileCheck, Flag, History, Home, LayoutDashboard, Package, Search, Shield, Store, User, Users, type LucideIcon } from "lucide-react";
import { signOut } from "@/lib/actions";
type Item = [string, string, LucideIcon, string[]?];
const MARKET: Item[] = [["/", "Home", Home], ["/market", "Marketplace", Store], ["/info/suppliers", "Suppliers", Building2], ["/offers", "Offers", ArrowLeftRight], ["/dashboard", "My workspace", LayoutDashboard], ["/notifications", "Alerts", Bell], ["/account", "Account", User]];
const ALL = ["admin", "compliance", "manager", "finance"];
const ADMIN: Item[] = [["/admin", "Overview", LayoutDashboard, ALL], ["/admin/users", "Users", Users, ["admin","compliance","manager"]], ["/admin/listings", "Listings", Package, ["admin","compliance","manager"]],
  ["/admin/documents", "Compliance", FileCheck, ["admin","compliance"]], ["/admin/reports", "Flags", Flag, ["admin","compliance"]], ["/admin/rfqs", "Quote requests", ClipboardList, ["admin","manager"]],
  ["/admin/offers", "Offers", ArrowLeftRight, ["admin","manager"]], ["/admin/deals", "Transactions", DollarSign, ["admin","finance"]], ["/admin/subscriptions", "Subscriptions", CreditCard, ["admin","finance"]], ["/admin/audit", "Audit log", History, ["admin"]]];
export default function Shell({ role, name, unread, children }: { role: string | null; name: string; unread: number; children: React.ReactNode }) {
  const path = usePathname();
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  const staff = !!role && ALL.includes(role);
  const admin = staff && path.startsWith("/admin");
  const items = admin ? ADMIN.filter((i) => i[3]!.includes(role!)) : MARKET;
  const on = (h: string) => (h === "/" || h === "/admin" ? path === h : path.startsWith(h));
  const link = ([href, label, Icon]: Item) => <Link key={href} href={href} className={on(href) ? "on" : ""}><Icon size={20} /><span>{label}</span>{href === "/notifications" && unread > 0 && <em>{unread}</em>}</Link>;
  return (<div className="app">
    <aside className="side"><Link href="/" className="logo"><i>R</i>RealMax</Link><small>{admin ? "Admin console" : "Mineral Exchange"}</small>
      {items.map(link)}
      <div className="foot">{staff && <Link href={admin ? "/" : "/admin"}><Shield size={20} /><span>{admin ? "Open marketplace" : "Admin console"}</span></Link>}<Link href="/info/how-it-works">How it works</Link><Link href="/info/verification">Verification</Link><Link href="/info/about">About</Link></div></aside>
    <div className="body">
      <header><form className="search" action="/market"><Search size={18} /><input name="q" placeholder="Search minerals, countries, suppliers" aria-label="Search" /></form>
        {role ? <><Link href="/notifications" className="bell" aria-label="Alerts"><Bell size={20} />{unread > 0 && <em>{unread}</em>}</Link><Link href="/account" className="who"><i>{name.slice(0, 1).toUpperCase()}</i><span>{name}</span></Link><form action={signOut}><button className="quiet">Log out</button></form></> : <Link href="/login" className="btn">Sign in</Link>}</header>
      {children}
    </div>
    <div className="tabs">{(admin ? items : [MARKET[0]!, MARKET[1]!, MARKET[3]!, MARKET[4]!, MARKET[6]!]).map(link)}</div>
  </div>);
}
