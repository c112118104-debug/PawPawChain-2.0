import { useWalletAuth } from '../hooks/useWalletAuth';

const ROLE_LABELS = {
  ADMIN: '收容所管理員',
  SHELTER: '動物專戶',
  DONOR: '公益捐贈者',
};

export default function WalletProtectedRoute({ children, allowedRoles }) {
  const { isConnected, isLoading, role, address } = useWalletAuth();

  if (isLoading) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white rounded-2xl border text-center text-sm text-slate-500">
        正在驗證 MetaMask 錢包與鏈上權限...
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white rounded-2xl border text-center space-y-3 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">請先連接 MetaMask 錢包</h2>
        <p className="text-sm text-slate-500">
          PawPawChain 2.0 採用 Web3 錢包登入，請點擊右上角連接 MetaMask（Sepolia 測試網）即可自動辨識身分。
        </p>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const requiredText = allowedRoles.map((r) => ROLE_LABELS[r] || r).join(' / ');
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-2">
        <h2 className="text-lg font-bold text-amber-900">錢包權限不符</h2>
        <p className="text-xs font-mono text-amber-800 break-all">目前錢包：{address}</p>
        <p className="text-sm text-amber-900">
          此頁面僅限 <strong>{requiredText}</strong> 使用，請直接在 MetaMask 切換至對應帳號後頁面會自動解鎖。
        </p>
      </div>
    );
  }

  return children;
}