import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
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
  WalletCards,
  X
} from "lucide-react";
import { languages } from "../i18n";
import { useAuthStore } from "../store/authStore";

const baseNav = [
  { to: "/", labelKey: "nav.home", icon: Home },
  { to: "/donate", labelKey: "nav.donate", icon: HeartHandshake },
  { to: "/records", labelKey: "nav.records", icon: ClipboardList },
  { to: "/nfts", labelKey: "nav.nfts", icon: Award },
  { to: "/profile", labelKey: "nav.profile", icon: WalletCards }
];

const footerNav = [
  { to: "/transparency", labelKey: "nav.transparency", icon: SearchCheck },
  { to: "/leaderboard", labelKey: "nav.leaderboard", icon: Trophy }
];

function navClass({ isActive }) {
  return [
    "inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-bold transition",
    isActive ? "bg-primary-container text-on-primary-container shadow-sm" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
  ].join(" ");
}

function mobileNavClass({ isActive }) {
  return [
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-sm font-black transition",
    isActive ? "bg-primary-container text-on-primary-container shadow-sm" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
  ].join(" ");
}

function LanguageFlag({ code }) {
  const baseClass = "relative h-4 w-5 shrink-0 overflow-hidden rounded-[0.25rem] border border-outline-variant/60 shadow-sm";

  if (code === "zh-TW") {
    return (
      <span className={`${baseClass} bg-[#d81e34]`} aria-hidden="true">
        <span className="absolute left-0 top-0 h-2.5 w-3 bg-[#203a8f]">
          <span className="absolute left-1 top-[0.1875rem] h-1 w-1 rounded-full bg-white" />
        </span>
      </span>
    );
  }

  if (code === "ja") {
    return (
      <span className={`${baseClass} bg-white`} aria-hidden="true">
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#bc002d]" />
      </span>
    );
  }

  if (code === "de") {
    return (
      <span
        className={`${baseClass} bg-[linear-gradient(to_bottom,#000_0,#000_33.333%,#dd0000_33.333%,#dd0000_66.666%,#ffce00_66.666%,#ffce00_100%)]`}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className={`${baseClass} bg-[repeating-linear-gradient(to_bottom,#b22234_0,#b22234_0.125rem,#fff_0.125rem,#fff_0.25rem)]`}
      aria-hidden="true"
    >
      <span className="absolute left-0 top-0 h-[0.5625rem] w-2.5 bg-[#3c3b6e]">
        <span className="absolute left-[0.125rem] top-[0.125rem] h-[0.125rem] w-[0.125rem] rounded-full bg-white" />
        <span className="absolute left-[0.375rem] top-[0.125rem] h-[0.125rem] w-[0.125rem] rounded-full bg-white" />
        <span className="absolute left-[0.625rem] top-[0.125rem] h-[0.125rem] w-[0.125rem] rounded-full bg-white" />
        <span className="absolute left-[0.25rem] top-[0.375rem] h-[0.125rem] w-[0.125rem] rounded-full bg-white" />
        <span className="absolute left-[0.5rem] top-[0.375rem] h-[0.125rem] w-[0.125rem] rounded-full bg-white" />
      </span>
    </span>
  );
}

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const switcherRef = useRef(null);
  const currentLanguage = languages.some((language) => language.code === i18n.resolvedLanguage) ? i18n.resolvedLanguage : i18n.language;
  const activeLanguage = languages.find((language) => language.code === currentLanguage) ?? languages[0];

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!switcherRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectLanguage = (languageCode) => {
    i18n.changeLanguage(languageCode);
    setOpen(false);
  };

  return (
    <div ref={switcherRef} className="relative shrink-0">
      <button
        type="button"
        className={[
          "focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline-variant/60 bg-white px-3 text-sm font-black text-on-surface shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:text-primary",
          open ? "border-primary bg-primary-container/20 text-primary shadow-lift" : ""
        ].join(" ")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language.label")}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <Languages size={16} className="text-primary" aria-hidden="true" />
        <LanguageFlag code={activeLanguage.code} />
        <span className="w-14 truncate text-left">{t(activeLanguage.labelKey)}</span>
        <ChevronDown size={14} className={`text-on-surface-variant transition ${open ? "rotate-180 text-primary" : ""}`} aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-[70] mt-2 w-40 overflow-hidden rounded-xl border border-outline-variant/70 bg-white/95 p-1.5 shadow-lift backdrop-blur-xl">
          <div className="px-3 pb-1.5 pt-1 text-[0.68rem] font-black uppercase text-on-surface-variant">{t("language.label")}</div>
          <div role="listbox" aria-label={t("language.label")} className="grid gap-1">
            {languages.map((language) => {
              const selected = language.code === currentLanguage;

              return (
                <button
                  key={language.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={[
                    "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-bold transition",
                    selected ? "bg-primary-container text-on-primary-container" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
                  ].join(" ")}
                  onClick={() => selectLanguage(language.code)}
                >
                  <LanguageFlag code={language.code} />
                  <span>{t(language.labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const navigationItems = [
    ...baseNav,
    ...(user?.role === "SHELTER_ADMIN" || user?.role === "ADMIN" ? [{ to: "/shelter", labelKey: "nav.shelter", icon: ClipboardList }] : []),
    ...(user?.role === "ADMIN" ? [{ to: "/admin", labelKey: "nav.admin", icon: BarChart3 }] : [])
  ];

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-on-background">
      <header className="fixed left-0 top-0 z-50 w-full bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-[96rem] items-center gap-3 px-4 py-3 sm:px-6 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <Link to="/" className="flex shrink-0 items-center gap-2 xl:justify-self-start">
            <img src="/images/Logo.png" alt="PawPawChain Logo" className="h-12 w-12 rounded-xl object-contain shadow-soft" width="48" height="48" />
            <div>
              <p className="font-display text-xl font-black leading-tight text-primary">PawPawChain</p>
              <p className="hidden text-xs font-bold text-on-surface-variant sm:block">{t("brand.tagline")}</p>
            </div>
          </Link>

          <nav className="hidden min-w-0 items-center gap-1 justify-self-center overflow-x-auto rounded-full bg-white/70 p-1 xl:flex">
            {navigationItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                <item.icon size={16} aria-hidden="true" />
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center justify-end gap-2 xl:ml-0 xl:justify-self-end">
            {user ? (
              <>
                <div className="hidden text-right text-sm md:block">
                  <p className="font-bold text-on-surface">{user.name}</p>
                  <p className="text-xs text-on-surface-variant">{user.role}</p>
                </div>
                <button className="btn-secondary min-h-10 px-4" type="button" onClick={handleLogout} title={t("auth.logout")}>
                  <LogOut size={16} aria-hidden="true" />
                  <span className="hidden sm:inline">{t("auth.logout")}</span>
                </button>
              </>
            ) : (
              <div className="hidden xl:block">
                <Link className="btn-primary min-h-10 px-4" to="/auth">
                  <UserRound size={16} aria-hidden="true" />
                  <span>{t("auth.login")}</span>
                </Link>
              </div>
            )}
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>
            <button
              className="icon-button xl:hidden"
              type="button"
              title={menuOpen ? t("menu.close") : t("menu.open")}
              aria-label={menuOpen ? t("menu.close") : t("menu.open")}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((isOpen) => !isOpen)}
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div
          className={[
            "fixed inset-x-0 top-[4.5rem] z-40 max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-outline-variant/40 bg-surface/95 px-4 pb-5 pt-3 shadow-lift backdrop-blur-xl transition xl:hidden",
            menuOpen ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
          ].join(" ")}
          id="mobile-navigation"
        >
          <nav className="grid gap-1.5" aria-label="Mobile navigation">
            {navigationItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={mobileNavClass}>
                <item.icon size={18} aria-hidden="true" />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
            {user ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-on-surface">{user.name}</p>
                <p className="truncate text-xs font-bold text-on-surface-variant">{user.role}</p>
              </div>
            ) : (
              <Link className="btn-primary min-h-10 px-4" to="/auth">
                <UserRound size={16} aria-hidden="true" />
                {t("auth.login")}
              </Link>
            )}
            <LanguageSwitcher />
          </div>
        </div>

        {menuOpen ? <button className="fixed inset-0 top-[4.5rem] z-30 cursor-default bg-on-surface/15 xl:hidden" type="button" aria-label={t("menu.close")} onClick={() => setMenuOpen(false)} /> : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="warm-band border-t border-outline-variant/40">
        <div className="section-shell grid gap-8 py-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <Link to="/" className="focus-ring inline-flex w-fit items-center gap-2 rounded-xl">
              <img src="/images/Logo.png" alt="PawPawChain Logo" className="h-10 w-10 rounded-lg object-contain shadow-sm" width="40" height="40" loading="lazy" />
              <div className="min-w-0">
                <p className="font-display text-lg font-black leading-tight text-primary">PawPawChain</p>
                <p className="text-sm font-bold text-on-surface-variant">{t("brand.tagline")}</p>
              </div>
            </Link>
          </div>

          <nav className="flex flex-wrap gap-2" aria-label="Footer navigation">
            {footerNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full bg-white/75 px-4 text-sm font-black text-primary transition duration-200 hover:bg-primary-container hover:text-on-primary-container"
              >
                <item.icon size={16} aria-hidden="true" />
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
