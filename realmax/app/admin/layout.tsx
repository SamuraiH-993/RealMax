import { redirect } from "next/navigation";
import { db, me, STAFF } from "@/lib/supabase";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await me(); if (!user || !STAFF.includes(user.role)) redirect("/");
  const { data: aal } = await (await db()).auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect("/mfa");
  return <div className="console">{children}</div>;
}
