"use server";
import { redirect } from "next/navigation";
import { db } from "./supabase";
export async function addPhoto(f: FormData) {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const file = f.get("photo") as File;
  const path = `${user.id}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
  let { error }: { error: { message: string } | null } = await s.storage.from("photos").upload(path, file);
  if (!error) ({ error } = await s.rpc("set_photo", { l: String(f.get("id")), p: path }));
  redirect(`/dashboard?msg=${encodeURIComponent(error ? error.message : "Photo added. Listing sent for review.")}`);
}
