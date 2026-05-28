import { shortText } from "./labels";

const explorerByNetwork = {
  TRC20: (hash) => `https://tronscan.org/#/transaction/${hash}`,
  ERC20: (hash) => `https://etherscan.io/tx/${hash}`,
  BSC: (hash) => `https://bscscan.com/tx/${hash}`,
  POLYGON: (hash) => `https://polygonscan.com/tx/${hash}`,
  BITCOIN: (hash) => `https://blockstream.info/tx/${hash}`,
  DOGECOIN: (hash) => `https://live.blockcypher.com/doge/tx/${hash}`,
  XRPL: (hash) => `https://livenet.xrpl.org/transactions/${hash}`,
  ETHEREUM: (hash) => `https://etherscan.io/tx/${hash}`
};

export function getDonationChainProof(donation) {
  if (donation?.paymentTxHash) {
    const asset = donation.paymentAsset ?? donation.paymentAssetSymbol ?? donation.paymentMethodAsset;
    const network = donation.paymentNetwork;
    const label = [asset, network].filter(Boolean).join(" ") || "付款鏈上";
    const explorer = explorerByNetwork[network]?.(donation.paymentTxHash);

    return {
      label: `${label} Hash`,
      hash: donation.paymentTxHash,
      shortHash: shortText(donation.paymentTxHash, 12, 8),
      explorerUrl: explorer
    };
  }

  if (donation?.xrplHash) {
    return {
      label: "XRPL Hash",
      hash: donation.xrplHash,
      shortHash: shortText(donation.xrplHash, 12, 8),
      explorerUrl: `https://testnet.xrpl.org/transactions/${donation.xrplHash}`
    };
  }

  return {
    label: "鏈上 Hash",
    hash: null,
    shortHash: null,
    explorerUrl: null
  };
}
