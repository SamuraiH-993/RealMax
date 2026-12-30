"use server";
import { redirect } from "next/navigation";
import { db } from "./supabase";
const v = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export async function send(f: FormData) {
  const id = Number(v(f, "id"));
  const { error } = await (await db()).from("messages").insert({ enquiry_id: id, body: v(f, "body") });
  redirect(`/messages/${id}${error ? `?msg=${encodeURIComponent(error.message)}` : ""}`);
}
export async function review(f: FormData) {
  const { error } = await (await db()).rpc("add_review", { o: v(f, "offer"), stars: Number(v(f, "rating")), msg: v(f, "body") });
  redirect(`/offers?msg=${encodeURIComponent(error ? (error.code === "23505" ? "You already reviewed this deal" : error.message) : "Review published")}`);
}
