import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { injected } from "wagmi/connectors";
import { sepolia } from "wagmi/chains";

export function ConnectButton() {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const handleConnect = async () => {
    if (!window.ethereum) {
      alert("找不到 MetaMask，請確認擴充功能已啟用。");
      return;
    }
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      connect({ connector: connectors[0] || injected() });
    } catch (err) {
      console.error("連接錢包失敗:", err);
    }
  };

  if (isConnected && address) {
    if (chainId !== sepolia.id) {
      return (
        <button
          type="button"
          onClick={() => switchChain({ chainId: sepolia.id })}
          className="inline-flex min-h-10 shrink-0 whitespace-nowrap items-center rounded-full bg-rose-600 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
        >
          切換至 Sepolia
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => disconnect()}
        title="點擊斷開錢包"
        className="inline-flex min-h-10 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-200" />
        {address.slice(0, 6)}...{address.slice(-4)}
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleConnect}
      className="inline-flex min-h-10 shrink-0 whitespace-nowrap items-center rounded-full bg-blue-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
    >
      {isPending ? "連接中..." : "連接 MetaMask"}
    </button>
  );
}