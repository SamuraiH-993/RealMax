"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "./supabase";

const v = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const pick = (f: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, v(f, k)]));
function done(path: string, error: { message: string } | null, ok = "Saved"): never {
  revalidatePath(path);
  redirect(`${path}?msg=${encodeURIComponent(error ? error.message : ok)}`);
}

export async function signUp(f: FormData) {
  const s = await db();
  const { error } = await s.auth.signUp({ email: v(f, "email"), password: v(f, "password"), options: { data: pick(f, ["full_name", "company", "role"]) } });
  done("/login", error, "Account created. Confirm your email, then log in.");
}
export async function signIn(f: FormData) {
  const s = await db();
  const { error } = await s.auth.signInWithPassword({ email: v(f, "email"), password: v(f, "password") });
  if (error) done("/login", error);
  redirect("/dashboard");
}
export async function signOut() {
  await (await db()).auth.signOut();
  redirect("/");
}
export async function addListing(f: FormData) {
  const { error } = await (await db()).from("listings").insert(pick(f, ["commodity", "origin", "quantity", "unit", "grade", "assay_status", "price_note", "delivery"]));
  done("/dashboard", error, "Submitted for review");
}
export async function withdraw(f: FormData) {
  const { error } = await (await db()).from("listings").update({ status: "withdrawn" }).eq("id", v(f, "id"));
  done("/dashboard", error);
}
export async function enquire(f: FormData) {
  const { error } = await (await db()).from("enquiries").insert(pick(f, ["listing_id", "message"]));
  done(`/market/${Number(v(f, "listing_id"))}`, error, "Enquiry sent. See replies in your dashboard.");
}
export async function reply(f: FormData) {
  const { error } = await (await db()).from("enquiries").update({ reply: v(f, "reply") }).eq("id", v(f, "id"));
  done("/dashboard", error);
}
export async function addRfq(f: FormData) {
  const { error } = await (await db()).from("rfqs").insert(pick(f, ["commodity", "quantity", "origin_pref", "destination", "requirements"]));
  done("/dashboard", error, "Confidential request sent");
}
export async function review(f: FormData) {
  const { error } = await (await db()).from("listings").update({ status: v(f, "status"), reason: v(f, "reason") }).eq("id", v(f, "id"));
  done("/admin/listings", error);
}
export async function setUser(f: FormData) {
  const { error } = await (await db()).rpc("admin_set_user", { uid: v(f, "id"), new_role: v(f, "role"), new_verification: v(f, "verification") });
  done("/admin/users", error);
}
export async function setRfq(f: FormData) {
  const { error } = await (await db()).from("rfqs").update({ status: v(f, "status") }).eq("id", v(f, "id"));
  done("/admin/rfqs", error);
}
export async function addDeal(f: FormData) {
  const { error } = await (await db()).from("deals").insert(pick(f, ["listing_id", "value_usd", "rate", "payer"]));
  done("/admin/deals", error);
}
export async function setDeal(f: FormData) {
  const { error } = await (await db()).from("deals").update({ status: v(f, "status") }).eq("id", v(f, "id"));
  done("/admin/deals", error);
}
