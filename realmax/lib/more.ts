"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "./supabase";

const v = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function done(path: string, error: { message: string } | null, ok = "Saved"): never {
  redirect(`${path}?msg=${encodeURIComponent(error ? error.message : ok)}`);
}
export async function upload(f: FormData) {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const file = f.get("file") as File;
  const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const up = await s.storage.from("documents").upload(path, file);
  if (up.error) done("/account", up.error);
  const { error } = await s.from("documents").insert({ kind: v(f, "kind"), path, expires_on: v(f, "expires_on") || null });
  done("/account", error, "Uploaded for review");
}
export async function openDoc(f: FormData) {
  const { data, error } = await (await db()).storage.from("documents").createSignedUrl(v(f, "path"), 60);
  if (!data) done("/account", error);
  redirect(data.signedUrl);
}
export async function save(f: FormData) {
  const { error } = await (await db()).from("saved").upsert({ listing_id: v(f, "id") }, { ignoreDuplicates: true });
  done(`/market/${Number(v(f, "id"))}`, error, "Added to your shortlist");
}
export async function report(f: FormData) {
  const { error } = await (await db()).from("reports").insert({ listing_id: v(f, "id"), reason: v(f, "reason") });
  done(`/market/${Number(v(f, "id"))}`, error, "Report sent");
}
export async function reviewDoc(f: FormData) {
  const { error } = await (await db()).from("documents").update({ status: v(f, "status") }).eq("id", v(f, "id"));
  done("/admin/documents", error);
}
export async function resolveReport(f: FormData) {
  const { error } = await (await db()).from("reports").update({ status: "resolved" }).eq("id", v(f, "id"));
  done("/admin/reports", error);
}
export async function addSub(f: FormData) {
  const { error } = await (await db()).from("subscriptions").insert({ user_id: v(f, "user_id"), plan: v(f, "plan"), price_usd: v(f, "price_usd"), renews_on: v(f, "renews_on") || null });
  done("/admin/subscriptions", error);
}
export async function setSub(f: FormData) {
  const { error } = await (await db()).from("subscriptions").update({ status: v(f, "status") }).eq("id", v(f, "id"));
  done("/admin/subscriptions", error);
}
export async function requestReset(f: FormData) {
  const origin = (await headers()).get("origin");
  const { error } = await (await db()).auth.resetPasswordForEmail(v(f, "email"), { redirectTo: `${origin}/auth/callback` });
  done("/reset", error, "Check your email. Open the link in this same browser.");
}
export async function newPassword(f: FormData) {
  const { error } = await (await db()).auth.updateUser({ password: v(f, "password") });
  done("/reset", error, "Password changed");
}
