import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  ChevronDown,
  ClipboardList,
  HeartHandshake,
  Home,
  Languages,
  LogOut,
  Menu,
  SearchCheck,
  Trophy,
  UserRound,
  WalletCards
} from "lucide-react";
import { languages } from "../i18n";
import { useAuthStore } from "../store/authStore";

const baseNav = [
  { to: "/", labelKey: "nav.home", icon: Home },
  { to: "/donate", labelKey: "nav.donate", icon: HeartHandshake },
  { to: "/transparency", labelKey: "nav.transparency", icon: SearchCheck },
  { to: "/records", labelKey: "nav.records", icon: ClipboardList },
  { to: "/nfts", labelKey: "nav.nfts", icon: Award },
  { to: "/leaderboard", labelKey: "nav.leaderboard", icon: Trophy },
  { to: "/profile", labelKey: "nav.profile", icon: WalletCards }
];

function navClass({ isActive }) {
  return [
    "inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-bold transition",
    isActive ? "bg-primary-container text-on-primary-container shadow-sm" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
  ].join(" ");
}

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLanguage = languages.some((language) => language.code === i18n.resolvedLanguage) ? i18n.resolvedLanguage : i18n.language;

  return (
    <label className="focus-within:ring-primary inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-outline-variant/60 bg-white px-2.5 text-sm font-black text-on-surface shadow-sm transition focus-within:ring-2">
      <Languages size={16} className="text-primary" />
      <span className="sr-only">{t("language.label")}</span>
      <span className="relative inline-flex items-center">
        <select
          className="w-[3.75rem] cursor-pointer appearance-none truncate bg-transparent pr-4 text-sm font-black outline-none"
          value={currentLanguage}
          onChange={(event) => i18n.changeLanguage(event.target.value)}
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {t(language.labelKey)}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-0 text-on-surface-variant" />
      </span>
    </label>
  );
}

export default function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background text-on-background">
      <header className="fixed left-0 top-0 z-50 w-full border-b border-outline-variant/40 bg-surface/85 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-[96rem] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <img src="/images/Logo.png" alt="PawPawChain Logo" className="h-12 w-12 rounded-xl object-contain shadow-soft" />
            <div>
              <p className="font-display text-xl font-black leading-tight text-primary">PawPawChain</p>
              <p className="hidden text-xs font-bold text-on-surface-variant sm:block">{t("brand.tagline")}</p>
            </div>
          </Link>

          <nav className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full border border-outline-variant/60 bg-white/70 p-1 shadow-sm xl:flex">
            {baseNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <item.icon size={16} />
                {t(item.labelKey)}
              </NavLink>
            ))}
            {user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? (
              <NavLink to="/shelter" className={navClass}>
                <ClipboardList size={16} />
                {t("nav.shelter")}
              </NavLink>
            ) : null}
            {user?.role === "ADMIN" ? (
              <NavLink to="/admin" className={navClass}>
                <BarChart3 size={16} />
                {t("nav.admin")}
              </NavLink>
            ) : null}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {user ? (
              <>
                <div className="hidden text-right text-sm md:block">
                  <p className="font-bold text-on-surface">{user.name}</p>
                  <p className="text-xs text-on-surface-variant">{user.role}</p>
                </div>
                <button className="btn-secondary min-h-10 px-4" type="button" onClick={handleLogout} title={t("auth.logout")}>
                  <LogOut size={16} />
                  <span className="hidden sm:inline">{t("auth.logout")}</span>
                </button>
              </>
            ) : (
              <Link className="btn-primary min-h-10 px-4" to="/auth">
                <UserRound size={16} />
                <span className="hidden sm:inline">{t("auth.login")}</span>
              </Link>
            )}
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>
            <button className="icon-button xl:hidden" type="button" title={t("menu.open")}>
              <Menu size={18} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-outline-variant/30 px-4 py-2 xl:hidden">
          <div className="flex min-w-max items-center gap-2">
            <nav className="flex gap-2">
              {baseNav.map((item) => (
                <NavLink key={item.to} to={item.to} className={navClass}>
                  <item.icon size={16} />
                  {t(item.labelKey)}
                </NavLink>
              ))}
              {user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? (
                <NavLink to="/shelter" className={navClass}>
                  {t("nav.shelter")}
                </NavLink>
              ) : null}
              {user?.role === "ADMIN" ? (
                <NavLink to="/admin" className={navClass}>
                  {t("nav.admin")}
                </NavLink>
              ) : null}
            </nav>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
