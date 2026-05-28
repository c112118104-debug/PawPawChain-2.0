import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Lock, QrCode, UserPlus, WalletCards } from "lucide-react";
import { api } from "../lib/api";
import { useAuthStore } from "../store/authStore";

const authBackground = "/images/spin3_cat.gif";

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, register, setSession, loading, error } = useAuthStore();
  const [mode, setMode] = useState("login");
  const [xamanPayload, setXamanPayload] = useState(null);
  const [form, setForm] = useState({
    email: "user@pawpaw.test",
    password: "password123",
    name: "",
    phone: ""
  });

  const submit = async (event) => {
    event.preventDefault();
    if (mode === "login") {
      await login({ email: form.email, password: form.password });
    } else {
      await register(form);
    }
    navigate("/profile");
  };

  const createXamanRequest = async () => {
    const response = await api.post("/auth/xaman/request");
    setXamanPayload(response.data);
  };

  const verifyXaman = async () => {
    const response = await api.post("/auth/xaman/verify", { uuid: xamanPayload.uuid });
    setSession(response.data);
    navigate("/profile");
  };

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-28 sm:px-6 lg:px-8">
      <img src={authBackground} alt="" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-br from-white/35 via-primary-container/20 to-primary/20" />
      <div className="absolute inset-0 bg-black/10" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-primary/25 bg-white/95 p-6 shadow-[0_28px_90px_rgba(15,36,20,0.35)] ring-1 ring-white/80 sm:p-8">
        <div>
          <div className="mb-6 flex items-center gap-2">
            <img src="/images/Logo.png" alt="PawPawChain Logo" className="h-12 w-12 rounded-xl object-contain shadow-sm" />
            <p className="font-display text-2xl font-black text-primary">PawPawChain</p>
          </div>
          <h1 className="font-display text-3xl font-black text-on-surface">{mode === "login" ? "歡迎回來" : "建立公益帳號"}</h1>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">
            使用 demo 帳號登入，或透過 Xaman 錢包建立 XRPL 測試環境的公益身份。
          </p>
        </div>

        <div className="mt-8 flex gap-2 rounded-full border border-outline-variant bg-white p-1">
          <button className={mode === "login" ? "btn-primary flex-1" : "btn-secondary flex-1 border-0 shadow-none"} type="button" onClick={() => setMode("login")}>
            <KeyRound size={17} />
            登入
          </button>
          <button className={mode === "register" ? "btn-primary flex-1" : "btn-secondary flex-1 border-0 shadow-none"} type="button" onClick={() => setMode("register")}>
            <UserPlus size={17} />
            註冊
          </button>
        </div>

        <form className="mt-6 grid gap-4" onSubmit={submit}>
          {mode === "register" ? (
            <>
              <label className="grid gap-2 text-sm font-bold">
                姓名
                <input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                手機號碼
                <input className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </label>
            </>
          ) : null}
          <label className="grid gap-2 text-sm font-bold">
            電子郵件
            <input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            密碼
            <input className="input" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          </label>
          {error ? <p className="rounded-xl bg-error-container px-4 py-3 text-sm font-bold text-error">{error}</p> : null}
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {mode === "login" ? "登入 PawPawChain" : "建立帳號"}
          </button>
        </form>

        <div className="relative py-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-outline-variant" />
          </div>
          <div className="relative flex justify-center text-xs font-bold">
            <span className="bg-white px-4 text-on-surface-variant">或使用錢包登入</span>
          </div>
        </div>

        <button className="btn-secondary w-full" type="button" onClick={createXamanRequest} disabled={loading}>
          <WalletCards size={18} />
          建立 Xaman 登入請求
        </button>

        {xamanPayload ? (
          <div className="panel mt-4 grid gap-4 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <img src={xamanPayload.qrPng} alt="Xaman QR Code" className="h-32 w-32 rounded-xl border border-outline-variant bg-white object-cover" />
            <div className="text-sm text-on-surface-variant">
              <p className="font-bold text-on-surface">使用 Xaman App 掃描 QR Code</p>
              <p className="mt-1 break-all font-mono text-xs">{xamanPayload.uuid}</p>
              <button className="btn-primary mt-3" type="button" onClick={verifyXaman}>
                <QrCode size={17} />
                驗證簽署
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex items-center gap-2 text-xs font-bold text-on-surface-variant/70">
          <Lock size={16} />
          XRPL Testnet demo environment
        </div>
      </div>
    </section>
  );
}
