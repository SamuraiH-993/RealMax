"use server";
import { redirect } from "next/navigation";
import { db } from "./supabase";
const v = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = (error: { message: string } | null, ok: string): never => redirect(`/offers?msg=${encodeURIComponent(error ? error.message : ok)}`);

export async function makeOffer(f: FormData) {
  const { error } = await (await db()).rpc("make_offer", { l: v(f, "listing_id"), b: v(f, "buyer_id") || null, price: v(f, "price"), qty: v(f, "qty"), msg: v(f, "note") });
  done(error, "Offer sent");
}
export async function respond(f: FormData) {
  const { error } = await (await db()).rpc("respond_offer", { o: v(f, "id"), accept: v(f, "accept") === "yes" });
  done(error, "Response saved");
}
export async function markRead() {
  await (await db()).from("notifications").update({ read: true }).eq("read", false);
  redirect("/notifications");
}
