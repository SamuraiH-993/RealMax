import Link from "next/link";
import { redirect } from "next/navigation";
import { db, me, type Row } from "@/lib/supabase";
import { signOut } from "@/lib/actions";
import { openDoc, upload } from "@/lib/more";
export default async function Account({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const user = await me(); if (!user) redirect("/login");
  const { msg } = await searchParams; const s = await db();
  const [I, D, S, P] = await Promise.all([
    s.from("deals").select("*"),
    s.from("documents").select("*").eq("owner_id", user.id),
    s.from("saved").select("listing_id"),
    s.from("subscriptions").select("*").eq("user_id", user.id),
  ]);
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>My account</h1><p><Link href="/reset">Change password</Link> | <Link href="/mfa">Two-factor login</Link></p>
    <h2>Verification documents</h2><form className="stack" action={upload}>
      <select name="kind">{["Identity","Company registration","Licence","Beneficial ownership","Assay report"].map((k) => <option key={k}>{k}</option>)}</select>
      <label>Expiry date (if any) <input name="expires_on" type="date" /></label>
      <input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required /><button>Upload (max 5 MB)</button></form>
    {(D.data ?? []).map((d: Row) => <form className="card" action={openDoc} key={d.id}><input type="hidden" name="path" value={d.path} />{d.kind}: {d.status} <button>Open</button></form>)}
    <h2>Saved listings</h2>{(S.data ?? []).map((x: Row) => <p key={x.listing_id}><Link href={`/market/${x.listing_id}`}>Listing #{x.listing_id}</Link></p>)}
    <h2>Subscription</h2>{(P.data ?? []).map((p: Row) => <p key={p.id}>{p.plan}, USD {p.price_usd}: {p.status}. Renews {p.renews_on}</p>)}
    <h2>Invoices</h2>{(I.data ?? []).map((d: Row) => <p key={d.id}><Link href={`/invoice/${d.id}`}>Invoice {d.id}: USD {d.fee_usd} ({d.status})</Link></p>)}
    <p><Link href="/dashboard">My listings, enquiries and quote requests</Link></p><form action={signOut}><button>Log out</button></form>
  </main>);
}
