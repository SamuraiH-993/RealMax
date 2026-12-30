"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
const client = () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function Mfa() {
  const [factor, setFactor] = useState(""); const [qr, setQr] = useState(""); const [secret, setSecret] = useState("");
  const [code, setCode] = useState(""); const [msg, setMsg] = useState("");
  async function start() {
    const s = client();
    const { data, error } = await s.auth.mfa.listFactors();
    if (error) return setMsg("Log in first. " + error.message);
    if (data.totp[0]) return setFactor(data.totp[0].id);
    for (const f of data.all.filter((x) => x.status === "unverified")) await s.auth.mfa.unenroll({ factorId: f.id });
    const e = await s.auth.mfa.enroll({ factorType: "totp" });
    if (e.error) return setMsg(e.error.message);
    setFactor(e.data.id); setQr(e.data.totp.qr_code); setSecret(e.data.totp.secret);
  }
  async function verify() {
    const { error } = await client().auth.mfa.challengeAndVerify({ factorId: factor, code });
    if (error) return setMsg(error.message);
    window.location.assign("/admin");
  }
  return (<main><h1>Two-factor login</h1>{msg && <p className="msg">{msg}</p>}
    {!factor && <button onClick={start}>Continue</button>}
    {qr && <><p>Scan with an authenticator app, or type this key: <code>{secret}</code></p><img src={qr} alt="QR code" width={200} height={200} /></>}
    {factor && <p><input inputMode="numeric" maxLength={6} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} /> <button onClick={verify}>Verify</button></p>}
  </main>);
}
