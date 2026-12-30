import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import WalletProtectedRoute from './components/WalletProtectedRoute';
import HomePage from './pages/HomePage';
import ArchitecturePage from './pages/ArchitecturePage';
import TransparencyPage from './pages/TransparencyPage';
import LeaderboardPage from './pages/LeaderboardPage';

// PawPawChain 2.0 核心頁面
import DonateV2Page from './pages/DonateV2Page';
import ShelterPage from './pages/ShelterPage';
import CrmPage from './pages/CrmPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/transparency" element={<TransparencyPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />

          {/* 愛心捐款與動態 NFT 憑證牆 */}
          <Route
            path="/donate"
            element={
              <WalletProtectedRoute>
                <DonateV2Page />
              </WalletProtectedRoute>
            }
          />

          {/* 動物簽收：限動物專戶（或收容所管理員） */}
          <Route
            path="/shelter"
            element={
              <WalletProtectedRoute allowedRoles={['SHELTER']}>
                <ShelterPage />
              </WalletProtectedRoute>
            }
          />

          {/* 公益 CRM 與 PAW 兌換 */}
          <Route
            path="/crm"
            element={
              <WalletProtectedRoute>
                <CrmPage />
              </WalletProtectedRoute>
            }
          />

          {/* 舊路由相容轉址 */}
          <Route path="/donate-v2" element={<Navigate to="/donate" replace />} />
          <Route path="/shelter-v2" element={<Navigate to="/shelter" replace />} />
          <Route path="/auth" element={<Navigate to="/donate" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}