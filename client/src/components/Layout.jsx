import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  ClipboardList,
  HeartHandshake,
  Home,
  LogOut,
  Menu,
  SearchCheck,
  ShieldCheck,
  Trophy,
  UserRound,
  WalletCards
} from "lucide-react";
import { useAuthStore } from "../store/authStore";

const baseNav = [
  { to: "/", label: "首頁", icon: Home },
  { to: "/donate", label: "捐贈", icon: HeartHandshake },
  { to: "/transparency", label: "透明帳本", icon: SearchCheck },
  { to: "/records", label: "我的紀錄", icon: ClipboardList },
  { to: "/nfts", label: "NFT 徽章", icon: Award },
  { to: "/leaderboard", label: "排行榜", icon: Trophy },
  { to: "/profile", label: "錢包中心", icon: WalletCards }
];

function navClass({ isActive }) {
  return [
    "inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-bold transition",
    isActive ? "bg-primary-container text-on-primary-container shadow-sm" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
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
    <div className="min-h-screen bg-background text-on-background">
      <header className="fixed left-0 top-0 z-50 w-full border-b border-outline-variant/40 bg-surface/85 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-soft">
              <ShieldCheck size={21} />
            </div>
            <div>
              <p className="font-display text-xl font-black leading-tight text-primary">PawPawChain</p>
              <p className="hidden text-xs font-bold text-on-surface-variant sm:block">浪浪飼料捐贈與鏈上憑證</p>
            </div>
          </Link>

          <nav className="hidden flex-wrap items-center gap-1 rounded-full border border-outline-variant/60 bg-white/70 p-1 shadow-sm xl:flex">
            {baseNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
            {user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? (
              <NavLink to="/shelter" className={navClass}>
                <ClipboardList size={16} />
                收容所
              </NavLink>
            ) : null}
            {user?.role === "ADMIN" ? (
              <NavLink to="/admin" className={navClass}>
                <BarChart3 size={16} />
                管理
              </NavLink>
            ) : null}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden text-right text-sm md:block">
                  <p className="font-bold text-on-surface">{user.name}</p>
                  <p className="text-xs text-on-surface-variant">{user.role}</p>
                </div>
                <button className="btn-secondary min-h-10 px-4" type="button" onClick={handleLogout} title="登出">
                  <LogOut size={16} />
                  <span className="hidden sm:inline">登出</span>
                </button>
              </>
            ) : (
              <Link className="btn-primary min-h-10 px-4" to="/auth">
                <UserRound size={16} />
                <span className="hidden sm:inline">登入</span>
              </Link>
            )}
            <button className="icon-button xl:hidden" type="button" title="選單">
              <Menu size={18} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-outline-variant/30 px-4 py-2 xl:hidden">
          <nav className="flex min-w-max gap-2">
            {baseNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
            {user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? (
              <NavLink to="/shelter" className={navClass}>
                收容所
              </NavLink>
            ) : null}
            {user?.role === "ADMIN" ? (
              <NavLink to="/admin" className={navClass}>
                管理
              </NavLink>
            ) : null}
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
