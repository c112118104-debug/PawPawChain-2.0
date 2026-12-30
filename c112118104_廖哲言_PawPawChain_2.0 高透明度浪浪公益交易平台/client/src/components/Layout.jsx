import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { sepolia } from 'wagmi/chains';
import { useWalletAuth } from '../hooks/useWalletAuth';

const ROLE_BADGE_MAP = {
  ADMIN: {
    label: '收容所管理員',
    style: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  SHELTER: {
    label: '動物專戶',
    style: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  DONOR: {
    label: '公益捐贈者',
    style: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

function shortenAddress(addr) {
  if (!addr) return '';
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function Layout() {
  const { chain } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { address, isConnected, isLoading, role } = useWalletAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isWrongNetwork = isConnected && chain && chain.id !== sepolia.id;
  const badge = ROLE_BADGE_MAP[role];

  const handleConnectMetaMask = () => {
    const metamaskConnector =
      connectors.find(
        (c) => c.id === 'injected' || c.name.toLowerCase().includes('metamask')
      ) || connectors[0];

    if (metamaskConnector) {
      connect({ connector: metamaskConnector });
    }
  };

  const navItems = [
    { to: '/', label: '首頁', end: true },
    { to: '/architecture', label: '系統架構' },
    { to: '/donate', label: '愛心捐款' },
    ...(role === 'SHELTER' ? [{ to: '/shelter', label: '動物簽收' }] : []),
    { to: '/crm', label: '公益 CRM' },
    { to: '/transparency', label: '透明紀錄' },
    { to: '/leaderboard', label: '排行榜' },
  ];

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700 font-bold'
        : 'text-slate-600 hover:text-emerald-700 hover:bg-slate-50'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 頂部導覽列 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Logo 與品牌名稱 */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              🐾
            </div>
            <div className="leading-tight">
              <div className="font-bold text-base text-slate-900">PawPawChain</div>
              <div className="text-[11px] text-slate-500">讓愛心捐助更透明</div>
            </div>
          </Link>

          {/* 桌面版導覽選單 */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* 右側 MetaMask 錢包與角色徽章區 */}
          <div className="flex items-center gap-2">
            {isWrongNetwork && (
              <button
                type="button"
                onClick={() => switchChain({ chainId: sepolia.id })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
              >
                切換至 Sepolia
              </button>
            )}

            {isConnected ? (
              <div className="flex items-center gap-2">
                {!isLoading && badge && (
                  <span
                    className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${badge.style}`}
                  >
                    {badge.label}
                  </span>
                )}

                <span
                  title={address}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-emerald-600 text-white shadow-sm"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-200 animate-pulse" />
                  {shortenAddress(address)}
                </span>

                <button
                  type="button"
                  onClick={() => disconnect()}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  斷開錢包
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={handleConnectMetaMask}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
              >
                {isPending ? '連線中...' : '連接 MetaMask'}
              </button>
            )}

            {/* 手機版漢堡選單按鈕 */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="開啟選單"
            >
              ☰
            </button>
          </div>
        </div>

        {/* 手機版展開選單 */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            {isConnected && !isLoading && badge && (
              <div className="pb-2 border-b border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">目前鏈上身分</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-bold border ${badge.style}`}
                >
                  {badge.label}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* 主內容區 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* 底部頁尾 */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">PawPawChain 2.0</span>
            <span>Sepolia 公益善款託管與動態 NFT 憑證系統</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/transparency" className="hover:text-emerald-700">
              透明紀錄
            </Link>
            <Link to="/leaderboard" className="hover:text-emerald-700">
              排行榜
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}