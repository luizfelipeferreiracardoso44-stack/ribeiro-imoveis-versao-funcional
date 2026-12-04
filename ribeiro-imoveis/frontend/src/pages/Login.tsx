import { FormEvent, useState } from "react";
import { Building2, LockKeyhole, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, setToken } from "../services/api";

type LoginResponse = { token: string; usuario: { nome: string; email: string } };

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(result.token);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="login-brand"><div className="brand-mark"><Building2 size={25}/></div><div><strong>RIBEIRO</strong><span>IMÓVEIS</span></div></div>
        <div className="eyebrow">AMBIENTE ADMINISTRATIVO</div>
        <h1>Acesse sua conta</h1>
        <p>Entre com suas credenciais individuais.</p>
        <form onSubmit={submit} className="login-form">
          <label>E-mail</label>
          <div className="login-input"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoComplete="username"/></div>
          <label>Senha</label>
          <div className="login-input"><LockKeyhole size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha" required autoComplete="current-password"/></div>
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button" disabled={loading}>{loading ? "Entrando..." : "Entrar no sistema"}</button>
        </form>
        <small>Uso interno · Ribeiro Imóveis</small>
      </section>
    </main>
  );
}
