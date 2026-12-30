import { useEffect, useState } from 'react';
import { useAccount, usePublicClient } from 'wagmi';
import { PAWPAW_ABI, PAWPAW_CONTRACT_ADDRESS } from '../constants/pawpaw';
import { supabase } from '../lib/supabase';

const FALLBACK_ANIMAL_WALLETS = [
  '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F', // 動物 1
  '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c', // 動物 2
].map((addr) => addr.toLowerCase());

export function useWalletAuth() {
  const { address, isConnected, isConnecting } = useAccount();
  const publicClient = usePublicClient();

  const [role, setRole] = useState('GUEST'); // 'GUEST' | 'DONOR' | 'SHELTER' | 'ADMIN'
  const [roleLoading, setRoleLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const resolveRole = async () => {
      if (!isConnected || !address) {
        setRole('GUEST');
        return;
      }

      const normalizedAddr = address.toLowerCase();
      setRoleLoading(true);

      try {
        // 1. 先從鏈上讀取合約 owner() 判斷是否為收容所管理員
        if (publicClient && PAWPAW_CONTRACT_ADDRESS) {
          try {
            const ownerAddr = await publicClient.readContract({
              address: PAWPAW_CONTRACT_ADDRESS,
              abi: PAWPAW_ABI,
              functionName: 'owner',
            });
            if (active && ownerAddr && ownerAddr.toLowerCase() === normalizedAddr) {
              setRole('ADMIN');
              return;
            }
          } catch (err) {
            console.warn('讀取合約 owner() 失敗:', err);
          }
        }

        // 2. 再查詢 Supabase shelters 資料表（搭配內建動物錢包備援）判斷是否為動物專戶
        let animalWallets = [...FALLBACK_ANIMAL_WALLETS];
        try {
          const { data } = await supabase.from('shelters').select('wallet_address');
          if (Array.isArray(data) && data.length > 0) {
            const dbWallets = data
              .map((item) => item.wallet_address?.toLowerCase())
              .filter(Boolean);
            animalWallets = Array.from(new Set([...animalWallets, ...dbWallets]));
          }
        } catch (err) {
          console.warn('讀取 Supabase shelters 失敗，改用預設動物錢包清單:', err);
        }

        if (!active) return;

        if (animalWallets.includes(normalizedAddr)) {
          setRole('SHELTER');
        } else {
          setRole('DONOR');
        }
      } finally {
        if (active) setRoleLoading(false);
      }
    };

    resolveRole();
    return () => {
      active = false;
    };
  }, [address, isConnected, publicClient]);

  return {
    address,
    isConnected,
    isLoading: isConnecting || roleLoading,
    role,
    isAdmin: role === 'ADMIN',
    isShelter: role === 'SHELTER',
    isDonor: role === 'DONOR',
  };
}