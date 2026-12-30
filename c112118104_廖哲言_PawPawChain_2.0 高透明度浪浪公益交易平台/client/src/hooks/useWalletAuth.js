import { useEffect, useState } from 'react';
import { useAccount, usePublicClient } from 'wagmi';
import { PAWPAW_ABI, PAWPAW_CONTRACT_ADDRESS } from '../constants/pawpaw';
import { supabase } from '../lib/supabase';

const FALLBACK_ADMIN_WALLET =
  '0xcb014540a56884ED5590ee58aAeAa0da8c0a7a74'.toLowerCase();

const FALLBACK_ANIMAL_WALLETS = [
  '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F', // 動物 1
  '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c', // 動物 2
].map((addr) => addr.toLowerCase());

function getKnownRole(address) {
  if (!address) return null;
  const normalized = address.toLowerCase();
  if (normalized === FALLBACK_ADMIN_WALLET) return 'ADMIN';
  if (FALLBACK_ANIMAL_WALLETS.includes(normalized)) return 'SHELTER';
  return null;
}

export function useWalletAuth() {
  const { address, isConnected, isConnecting } = useAccount();
  const publicClient = usePublicClient();

  const knownRole = isConnected ? getKnownRole(address) : null;
  const [asyncRole, setAsyncRole] = useState('GUEST');
  const [roleLoading, setRoleLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const resolveRole = async () => {
      if (!isConnected || !address) {
        setAsyncRole('GUEST');
        return;
      }

      // 已知的管理員或動物專戶直接採用同步判定結果，免去額外查詢
      if (knownRole) {
        setAsyncRole(knownRole);
        return;
      }

      const normalizedAddr = address.toLowerCase();
      setRoleLoading(true);

      try {
        if (publicClient && PAWPAW_CONTRACT_ADDRESS) {
          try {
            const ownerAddr = await publicClient.readContract({
              address: PAWPAW_CONTRACT_ADDRESS,
              abi: PAWPAW_ABI,
              functionName: 'owner',
            });
            if (active && ownerAddr && ownerAddr.toLowerCase() === normalizedAddr) {
              setAsyncRole('ADMIN');
              return;
            }
          } catch (err) {
            console.warn('讀取合約 owner() 失敗:', err);
          }
        }

        try {
          const { data } = await supabase.from('shelters').select('wallet_address');
          const dbWallets = (data || [])
            .map((item) => item.wallet_address?.toLowerCase())
            .filter(Boolean);
          if (active && dbWallets.includes(normalizedAddr)) {
            setAsyncRole('SHELTER');
            return;
          }
        } catch (err) {
          console.warn('讀取 Supabase shelters 失敗:', err);
        }

        if (active) setAsyncRole('DONOR');
      } finally {
        if (active) setRoleLoading(false);
      }
    };

    resolveRole();
    return () => {
      active = false;
    };
  }, [address, isConnected, knownRole, publicClient]);

  const role = !isConnected ? 'GUEST' : knownRole || asyncRole;

  return {
    address,
    isConnected,
    isLoading: isConnecting || (!knownRole && roleLoading),
    role,
    isAdmin: role === 'ADMIN',
    isShelter: role === 'SHELTER',
    isDonor: role === 'DONOR',
  };
}