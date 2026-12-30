import { signIn, signUp } from "@/lib/actions";
export default async function Login({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  return (<main>{msg && <p className="msg">{msg}</p>}<div className="grid">
    <form className="stack" action={signIn}><h2>Log in</h2>
      <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button>Log in</button></form>
    <form className="stack" action={signUp}><h2>Register</h2>
      <input name="full_name" placeholder="Full name" required /><input name="company" placeholder="Company" required />
      <select name="role"><option value="buyer">Buyer</option><option value="seller">Seller</option></select>
      <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password (min 8)" minLength={8} required /><button>Create account</button></form>
  </div></main>);
}
