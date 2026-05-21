import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  ClipboardList,
  HeartHandshake,
  Home,
  LogOut,
  SearchCheck,
  ShieldCheck,
  Trophy,
  UserRound,
  WalletCards
} from "lucide-react";
import { useAuthStore } from "../store/authStore";

const baseNav = [
  { to: "/", label: "首頁", icon: Home },
  { to: "/donate", label: "立即捐贈", icon: HeartHandshake },
  { to: "/transparency", label: "透明帳本", icon: SearchCheck },
  { to: "/records", label: "我的紀錄", icon: ClipboardList },
  { to: "/nfts", label: "NFT 徽章", icon: Award },
  { to: "/leaderboard", label: "公益排行", icon: Trophy },
  { to: "/profile", label: "錢包中心", icon: WalletCards }
];

function navClass({ isActive }) {
  return [
    "inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-bold transition",
    isActive ? "bg-ink text-white shadow-sm" : "text-[#4e5b52] hover:bg-white hover:text-leaf"
  ].join(" ");
}

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#e5ded0] bg-[#fffaf0]/90 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-ink text-white shadow-[0_10px_24px_rgba(23,32,26,0.22)]">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-xl font-black leading-tight">PawPawChain</p>
              <p className="text-xs font-bold text-[#637168]">浪浪飼料捐贈與鏈上憑證平台</p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 rounded-md border border-[#eadfce] bg-white/60 p-1 shadow-sm">
            {baseNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <item.icon size={17} />
                {item.label}
              </NavLink>
            ))}
            {user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? (
              <NavLink to="/shelter" className={navClass}>
                <ClipboardList size={17} />
                收容所後台
              </NavLink>
            ) : null}
            {user?.role === "ADMIN" ? (
              <NavLink to="/admin" className={navClass}>
                <BarChart3 size={17} />
                管理儀表板
              </NavLink>
            ) : null}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden text-right text-sm sm:block">
                  <p className="font-bold">{user.name}</p>
                  <p className="text-xs text-[#637168]">{user.role}</p>
                </div>
                <button className="btn-secondary" type="button" onClick={handleLogout} title="登出">
                  <LogOut size={17} />
                  登出
                </button>
              </>
            ) : (
              <Link className="btn-primary" to="/auth">
                <UserRound size={17} />
                登入 / 註冊
              </Link>
            )}
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
