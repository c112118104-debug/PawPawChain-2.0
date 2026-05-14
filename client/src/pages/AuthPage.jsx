import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, QrCode, ShieldCheck, UserPlus, WalletCards } from "lucide-react";
import { api } from "../lib/api";
import { useAuthStore } from "../store/authStore";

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
    <section className="section-shell grid gap-6 py-10 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="panel overflow-hidden">
        <div className="warm-band border-b border-[#eadfce] p-6">
          <p className="eyebrow w-fit">
            <ShieldCheck size={14} />
            Secure Sign In
          </p>
          <h1 className="mt-4 text-3xl font-black">登入 PawPawChain</h1>
          <p className="mt-2 leading-7 text-[#4e5b52]">你可以使用一般帳號登入，也可以透過 Xaman 錢包登入並綁定 XRPL 地址。</p>
        </div>
        <div className="p-6">
          <div className="flex gap-2">
            <button className={mode === "login" ? "btn-primary" : "btn-secondary"} type="button" onClick={() => setMode("login")}>
              <KeyRound size={17} />
              一般登入
            </button>
            <button className={mode === "register" ? "btn-primary" : "btn-secondary"} type="button" onClick={() => setMode("register")}>
              <UserPlus size={17} />
              註冊帳號
            </button>
          </div>

          <form className="mt-6 grid gap-4" onSubmit={submit}>
            {mode === "register" ? (
              <>
                <label className="grid gap-2 text-sm font-semibold">
                  姓名
                  <input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                </label>
                <label className="grid gap-2 text-sm font-semibold">
                  電話
                  <input className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                </label>
              </>
            ) : null}
            <label className="grid gap-2 text-sm font-semibold">
              Email
              <input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              密碼
              <input className="input" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
            </label>
            {error ? <p className="rounded-md bg-[#ffe2d9] px-3 py-2 text-sm font-semibold text-coral">{error}</p> : null}
            <button className="btn-primary" type="submit" disabled={loading}>
              {mode === "login" ? "登入" : "建立帳號"}
            </button>
          </form>
        </div>
      </div>

      <div className="panel grid overflow-hidden lg:grid-rows-[220px_1fr]">
        <div className="relative hidden overflow-hidden lg:block">
          <img
            src="/images/spin3_cat.gif"
            alt="可愛貓咪"
            className="h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = "/nft-badges/guardian.png";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
          <div className="absolute bottom-4 left-4 rounded-md bg-white/15 px-3 py-2 text-sm font-bold text-white backdrop-blur">
            Web3 身分驗證
          </div>
        </div>
        <div className="p-6">
          <WalletCards className="text-leaf" size={34} />
          <h1 className="mt-4 text-3xl font-bold">使用 Xaman 錢包登入</h1>
          <p className="mt-3 leading-7 text-[#4e5b52]">
            系統會建立 Xaman SignIn 簽名請求。使用 Xaman App 掃描 QR Code 並確認後，平台即可取得你的 XRPL 錢包地址。
          </p>
          <button className="btn-secondary mt-5" type="button" onClick={createXamanRequest} disabled={loading}>
            <QrCode size={18} />
            建立 Xaman 簽名請求
          </button>
          {xamanPayload ? (
            <div className="mt-5 grid gap-4 rounded-md border border-[#e0dfd7] p-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <img src={xamanPayload.qrPng} alt="Xaman QR Code" className="h-28 w-28 rounded-md border" />
              <div className="text-sm text-[#4e5b52]">
                <p className="font-semibold text-ink">請使用 Xaman App 掃描 QR Code</p>
                <p className="mt-1 break-all">{xamanPayload.uuid}</p>
                <button className="btn-primary mt-3" type="button" onClick={verifyXaman}>
                  我已完成簽名
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
