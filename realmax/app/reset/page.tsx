import { me } from "@/lib/supabase";
import { newPassword, requestReset } from "@/lib/more";
export default async function Reset({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams; const user = await me();
  return (<main>{msg && <p className="msg">{msg}</p>}<h1>Password</h1><p>Using two-factor login? <a href="/mfa">Verify your code</a> first, then return here.</p>{user
    ? <form className="stack" action={newPassword}><input name="password" type="password" minLength={8} placeholder="New password" required /><button>Change password</button></form>
    : <form className="stack" action={requestReset}><input name="email" type="email" placeholder="Email" required /><button>Send reset link</button></form>}</main>);
}
