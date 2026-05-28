import { nanoid } from "nanoid";
import axios from "axios";
import { env } from "../config/env.js";

const supportedProviders = {
  BINANCE_PAY: {
    id: "BINANCE_PAY",
    name: "Binance Pay",
    accent: "#f0b90b"
  },
  OKX_PAY: {
    id: "OKX_PAY",
    name: "OKX Pay",
    accent: "#111827"
  }
};

const supportedAssets = ["USDT", "USDC", "BTC", "ETH", "DOGE", "XRP"];
const walletNetworks = {
  USDT: [
    { id: "TRC20", name: "Tron (TRC20)", addressKey: "usdtTrc20", autoAmount: false },
    { id: "ERC20", name: "Ethereum (ERC20)", addressKey: "usdtErc20", autoAmount: false },
    { id: "BSC", name: "BNB Smart Chain (BEP20)", addressKey: "usdtBsc", autoAmount: false },
    { id: "POLYGON", name: "Polygon", addressKey: "usdtPolygon", autoAmount: false }
  ],
  USDC: [
    { id: "ERC20", name: "Ethereum (ERC20)", addressKey: "usdcErc20", autoAmount: false },
    { id: "POLYGON", name: "Polygon", addressKey: "usdcPolygon", autoAmount: false },
    { id: "SOLANA", name: "Solana", addressKey: "usdcSolana", autoAmount: false }
  ],
  BTC: [{ id: "BITCOIN", name: "Bitcoin", addressKey: "btc", autoAmount: true }],
  ETH: [{ id: "ETHEREUM", name: "Ethereum", addressKey: "eth", autoAmount: true }],
  DOGE: [{ id: "DOGECOIN", name: "Dogecoin", addressKey: "doge", autoAmount: true }],
  XRP: [{ id: "XRPL", name: "XRP Ledger", addressKey: "xrp", autoAmount: true }]
};
const demoRates = {
  USDT: 0.031,
  USDC: 0.031,
  BTC: 0.00000045,
  ETH: 0.000012,
  DOGE: 0.23,
  XRP: 0.065
};

const payments = new Map();
function assertSupportedProvider(provider) {
  if (!supportedProviders[provider]) {
    const error = new Error("Unsupported crypto payment provider.");
    error.status = 400;
    throw error;
  }
}

function assertSupportedAsset(asset) {
  if (!supportedAssets.includes(asset)) {
    const error = new Error("Unsupported crypto payment asset.");
    error.status = 400;
    throw error;
  }
}

function assertSupportedNetwork(asset, network) {
  const networks = walletNetworks[asset] ?? [];
  const matched = networks.find((item) => item.id === network);
  if (!matched) {
    const error = new Error("Unsupported wallet payment network.");
    error.status = 400;
    throw error;
  }
  return matched;
}

function getWalletAddress(addressKey) {
  return String(env.walletAddresses[addressKey] ?? "").trim();
}

function toPayAmount(amountTwd, asset) {
  const value = Number(amountTwd || 0) * (demoRates[asset] ?? demoRates.USDT);
  if (["BTC", "ETH"].includes(asset)) return value.toFixed(8);
  if (["DOGE", "XRP"].includes(asset)) return value.toFixed(4);
  return value.toFixed(2);
}

function createAddressQrData({ address }) {
  return address;
}

function markPaid(payment, txHash, timestamp) {
  payment.status = "PAID";
  payment.chainTxHash = txHash;
  payment.paidAt = timestamp ? new Date(timestamp).toISOString() : new Date().toISOString();
  payment.checkedAt = new Date().toISOString();
  return payment;
}

function markChecked(payment, message) {
  payment.verificationMessage = message;
  payment.checkedAt = new Date().toISOString();
  return payment;
}

function maskValue(value) {
  const text = String(value ?? "");
  if (text.length <= 10) return text;
  return `${text.slice(0, 6)}...${text.slice(-4)}`;
}

function logVerification(payment, stage, details = {}) {
  const safeDetails = Object.fromEntries(
    Object.entries(details).map(([key, value]) => {
      if (["address", "to", "from", "hash", "txHash"].includes(key)) return [key, maskValue(value)];
      return [key, value];
    })
  );
  console.log(`[payment-verify] ${stage}`, {
    id: payment.id,
    asset: payment.asset,
    network: payment.network,
    expected: payment.payAmount,
    address: maskValue(payment.address),
    ...safeDetails
  });
}

function isRecentEnough(payment, seconds) {
  return Number(seconds || 0) >= Math.floor(new Date(payment.createdAt).getTime() / 1000);
}

function tokenTransferMatches(payment, transfer) {
  const toMatches = String(transfer.to ?? "").toLowerCase() === String(payment.address).toLowerCase();
  const decimals = Number(transfer.tokenDecimal || 18);
  const amount = Number(transfer.value || 0) / 10 ** decimals;
  return toMatches && isRecentEnough(payment, transfer.timeStamp) && amount >= Number(payment.payAmount);
}

export function listCryptoPaymentOptions() {
  return {
    providers: Object.values(supportedProviders),
    assets: supportedAssets,
    walletNetworks
  };
}

export function createCryptoPaymentRequest({ provider, asset, amountTwd, donation }) {
  assertSupportedProvider(provider);
  assertSupportedAsset(asset);

  const id = `crypto-pay-${nanoid()}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const payAmount = toPayAmount(amountTwd, asset);
  const providerInfo = supportedProviders[provider];
  const qrData = [
    "pawpawchain-demo-crypto-payment",
    `provider=${provider}`,
    `asset=${asset}`,
    `amount=${payAmount}`,
    `paymentId=${id}`,
    `donation=${donation?.feedItemId ?? "unknown"}`
  ].join("&");

  const payment = {
    id,
    provider,
    providerName: providerInfo.name,
    asset,
    amountTwd: Number(amountTwd || 0),
    payAmount,
    status: "WAITING_PAYMENT",
    expiresAt,
    hostedUrl: `https://pay.pawpawchain.test/${provider.toLowerCase()}/${id}`,
    qrData,
    qrPng: `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrData)}`,
    createdAt: new Date().toISOString()
  };

  payments.set(id, payment);
  return payment;
}

export function getCryptoPaymentRequest(id) {
  const payment = payments.get(id);
  if (!payment) return null;

  if (payment.status === "WAITING_PAYMENT" && new Date(payment.expiresAt).getTime() < Date.now()) {
    payment.status = "EXPIRED";
  }

  return payment;
}

async function verifyEtherscanTokenPayment(payment, { chainId, contractAddress, apiKeyName }) {
  if (!env.etherscanApiKey && apiKeyName === "ETHERSCAN_API_KEY") {
    return markChecked(payment, "ETHERSCAN_API_KEY is not configured.");
  }
  if (!env.bscScanApiKey && apiKeyName === "BSCSCAN_API_KEY") {
    return markChecked(payment, "BSCSCAN_API_KEY is not configured.");
  }

  const useBscLegacy = chainId === "56" && env.bscScanApiKey;
  const response = await axios.get(useBscLegacy ? "https://api.bscscan.com/api" : "https://api.etherscan.io/v2/api", {
    params: {
      ...(useBscLegacy ? {} : { chainid: chainId }),
      module: "account",
      action: "tokentx",
      contractaddress: contractAddress,
      address: payment.address,
      page: 1,
      offset: 20,
      sort: "desc",
      apikey: useBscLegacy ? env.bscScanApiKey : env.etherscanApiKey
    }
  });

  const transfers = Array.isArray(response.data?.result) ? response.data.result : [];
  const matched = transfers.find((transfer) => tokenTransferMatches(payment, transfer));

  if (matched) return markPaid(payment, matched.hash, Number(matched.timeStamp) * 1000);

  return markChecked(payment, "No matching token transfer found yet.");
}

async function verifyEtherscanNativePayment(payment, chainId = "1") {
  if (!env.etherscanApiKey) return markChecked(payment, "ETHERSCAN_API_KEY is not configured.");

  const response = await axios.get("https://api.etherscan.io/v2/api", {
    params: {
      chainid: chainId,
      module: "account",
      action: "txlist",
      address: payment.address,
      page: 1,
      offset: 20,
      sort: "desc",
      apikey: env.etherscanApiKey
    }
  });

  const transactions = Array.isArray(response.data?.result) ? response.data.result : [];
  const expectedWei = BigInt(Math.ceil(Number(payment.payAmount) * 1e8)) * 10n ** 10n;
  const matched = transactions.find((tx) => {
    const toMatches = String(tx.to ?? "").toLowerCase() === String(payment.address).toLowerCase();
    const value = BigInt(tx.value || "0");
    return toMatches && isRecentEnough(payment, tx.timeStamp) && value >= expectedWei;
  });

  if (matched) return markPaid(payment, matched.hash, Number(matched.timeStamp) * 1000);
  return markChecked(payment, "No matching native transfer found yet.");
}

async function verifyBitcoinPayment(payment) {
  const response = await axios.get(`https://blockstream.info/api/address/${payment.address}/txs`);
  const transactions = Array.isArray(response.data) ? response.data : [];
  const expectedSats = Math.ceil(Number(payment.payAmount) * 1e8);
  const matched = transactions.find((tx) => {
    const received = tx.vout
      ?.filter((output) => output.scriptpubkey_address === payment.address)
      ?.reduce((sum, output) => sum + Number(output.value || 0), 0) ?? 0;
    return tx.status?.confirmed && isRecentEnough(payment, tx.status?.block_time) && received >= expectedSats;
  });

  if (matched) return markPaid(payment, matched.txid, Number(matched.status.block_time) * 1000);
  return markChecked(payment, "No matching Bitcoin transfer found yet.");
}

async function verifyDogePayment(payment) {
  const response = await axios.get(`https://api.blockcypher.com/v1/doge/main/addrs/${payment.address}/full`, {
    params: {
      limit: 20,
      ...(env.blockCypherToken ? { token: env.blockCypherToken } : {})
    }
  });
  const transactions = Array.isArray(response.data?.txs) ? response.data.txs : [];
  const expectedKoinu = Math.ceil(Number(payment.payAmount) * 1e8);
  const matched = transactions.find((tx) => {
    const received = tx.outputs
      ?.filter((output) => output.addresses?.includes(payment.address))
      ?.reduce((sum, output) => sum + Number(output.value || 0), 0) ?? 0;
    const confirmedAt = tx.confirmed ? Math.floor(new Date(tx.confirmed).getTime() / 1000) : 0;
    return confirmedAt && isRecentEnough(payment, confirmedAt) && received >= expectedKoinu;
  });

  if (matched) return markPaid(payment, matched.hash, new Date(matched.confirmed).getTime());
  return markChecked(payment, "No matching Dogecoin transfer found yet.");
}

async function verifyXrpPayment(payment) {
  const xrpl = await import("xrpl");
  const client = new xrpl.Client(env.xrpVerifyNetwork);
  await client.connect();

  try {
    const response = await client.request({
      command: "account_tx",
      account: payment.address,
      ledger_index_min: -1,
      ledger_index_max: -1,
      limit: 20
    });
    const expectedDrops = BigInt(Math.ceil(Number(payment.payAmount) * 1_000_000));
    const rippleEpoch = 946684800;
    const matched = response.result.transactions.find((entry) => {
      const tx = entry.tx_json ?? entry.tx;
      const meta = entry.meta ?? entry.metaData;
      const txSeconds = Number(tx?.date || 0) + rippleEpoch;
      const amount = typeof tx?.Amount === "string" ? BigInt(tx.Amount) : 0n;
      return tx?.TransactionType === "Payment"
        && tx?.Destination === payment.address
        && meta?.TransactionResult === "tesSUCCESS"
        && isRecentEnough(payment, txSeconds)
        && amount >= expectedDrops;
    });

    if (matched) {
      const tx = matched.tx_json ?? matched.tx;
      return markPaid(payment, tx.hash, (Number(tx.date) + rippleEpoch) * 1000);
    }
    return markChecked(payment, "No matching XRP payment found yet.");
  } finally {
    await client.disconnect();
  }
}

async function verifyTrc20Payment(payment) {
  if (!env.tronGridApiKey) return markChecked(payment, "TRONGRID_API_KEY is not configured.");

  logVerification(payment, "trc20:start", {
    contract: env.usdtTrc20Contract
  });

  const response = await axios.get(`https://api.trongrid.io/v1/accounts/${payment.address}/transactions/trc20`, {
    headers: { "TRON-PRO-API-KEY": env.tronGridApiKey },
    params: {
      limit: 20,
      contract_address: env.usdtTrc20Contract,
      only_confirmed: true,
      only_to: true
    }
  });
  const transfers = Array.isArray(response.data?.data) ? response.data.data : [];
  logVerification(payment, "trc20:response", {
    count: transfers.length,
    success: response.data?.success
  });

  payment.verificationDebug = {
    provider: "TRONGRID",
    checkedAt: new Date().toISOString(),
    contract: maskValue(env.usdtTrc20Contract),
    transferCount: transfers.length,
    expectedAmount: payment.payAmount,
    samples: transfers.slice(0, 5).map((transfer) => ({
      to: maskValue(transfer.to),
      amount: Number(transfer.value || 0) / 10 ** Number(transfer.token_info?.decimals || 6),
      token: transfer.token_info?.symbol,
      hash: maskValue(transfer.transaction_id),
      timestamp: transfer.block_timestamp ? new Date(Number(transfer.block_timestamp)).toISOString() : null
    }))
  };

  const matched = transfers.find((transfer) => {
    const toMatches = String(transfer.to ?? "") === String(payment.address);
    const decimals = Number(transfer.token_info?.decimals || 6);
    const amount = Number(transfer.value || 0) / 10 ** decimals;
    const seconds = Math.floor(Number(transfer.block_timestamp || 0) / 1000);
    logVerification(payment, "trc20:candidate", {
      to: transfer.to,
      amount,
      seconds,
      recent: isRecentEnough(payment, seconds),
      toMatches,
      hash: transfer.transaction_id
    });
    return toMatches && isRecentEnough(payment, seconds) && amount >= Number(payment.payAmount);
  });

  if (matched) return markPaid(payment, matched.transaction_id, Number(matched.block_timestamp));

  return verifyTronscanTrc20Payment(payment);
}

async function verifyTronscanTrc20Payment(payment) {
  logVerification(payment, "tronscan-trc20:start", {
    contract: env.usdtTrc20Contract
  });

  const response = await axios.get("https://apilist.tronscanapi.com/api/token_trc20/transfers-with-status", {
    params: {
      limit: 20,
      start: 0,
      trc20Id: env.usdtTrc20Contract,
      address: payment.address,
      direction: 2,
      reverse: true,
      db_version: 1
    }
  });

  const transfers = Array.isArray(response.data?.data) ? response.data.data : [];
  logVerification(payment, "tronscan-trc20:response", {
    count: transfers.length
  });

  const samples = transfers.slice(0, 5).map((transfer) => {
    const rawAmount = transfer.amount_str ?? transfer.quant ?? transfer.amount ?? transfer.value ?? 0;
    const decimals = Number(transfer.tokenInfo?.tokenDecimal ?? transfer.tokenInfo?.tokenDecimalNum ?? 6);
    const amount = Number(rawAmount) / 10 ** decimals;
    return {
      to: maskValue(transfer.to_address ?? transfer.toAddress ?? transfer.to),
      amount,
      token: transfer.tokenInfo?.tokenAbbr ?? transfer.tokenInfo?.tokenName ?? "TRC20",
      hash: maskValue(transfer.transaction_id ?? transfer.hash),
      timestamp: transfer.block_ts ? new Date(Number(transfer.block_ts)).toISOString() : null
    };
  });

  payment.verificationDebug = {
    provider: "TRONGRID + TRONSCAN",
    checkedAt: new Date().toISOString(),
    contract: maskValue(env.usdtTrc20Contract),
    transferCount: transfers.length,
    expectedAmount: payment.payAmount,
    samples
  };

  const matched = transfers.find((transfer) => {
    const to = transfer.to_address ?? transfer.toAddress ?? transfer.to;
    const rawAmount = transfer.amount_str ?? transfer.quant ?? transfer.amount ?? transfer.value ?? 0;
    const decimals = Number(transfer.tokenInfo?.tokenDecimal ?? transfer.tokenInfo?.tokenDecimalNum ?? 6);
    const amount = Number(rawAmount) / 10 ** decimals;
    const seconds = Math.floor(Number(transfer.block_ts || 0) / 1000);
    const hash = transfer.transaction_id ?? transfer.hash;
    const toMatches = String(to ?? "") === String(payment.address);
    logVerification(payment, "tronscan-trc20:candidate", {
      to,
      amount,
      seconds,
      recent: isRecentEnough(payment, seconds),
      toMatches,
      hash
    });
    return toMatches && isRecentEnough(payment, seconds) && amount >= Number(payment.payAmount);
  });

  if (matched) return markPaid(payment, matched.transaction_id ?? matched.hash, Number(matched.block_ts));
  return markChecked(payment, "No matching TRC20 transfer found yet.");
}

async function verifyPayment(payment) {
  if (payment.asset === "BTC" && payment.network === "BITCOIN") return verifyBitcoinPayment(payment);
  if (payment.asset === "DOGE" && payment.network === "DOGECOIN") return verifyDogePayment(payment);
  if (payment.asset === "XRP" && payment.network === "XRPL") return verifyXrpPayment(payment);
  if (payment.asset === "ETH" && payment.network === "ETHEREUM") return verifyEtherscanNativePayment(payment, "1");
  if (payment.asset === "USDT" && payment.network === "TRC20") return verifyTrc20Payment(payment);
  if (payment.asset === "USDT" && payment.network === "BSC") {
    return verifyEtherscanTokenPayment(payment, { chainId: "56", contractAddress: env.usdtBscContract, apiKeyName: "BSCSCAN_API_KEY" });
  }
  if (payment.asset === "USDT" && payment.network === "ERC20") {
    return verifyEtherscanTokenPayment(payment, { chainId: "1", contractAddress: env.usdtErc20Contract, apiKeyName: "ETHERSCAN_API_KEY" });
  }
  if (payment.asset === "USDT" && payment.network === "POLYGON") {
    return verifyEtherscanTokenPayment(payment, { chainId: "137", contractAddress: env.usdtPolygonContract, apiKeyName: "ETHERSCAN_API_KEY" });
  }
  if (payment.asset === "USDC" && payment.network === "ERC20") {
    return verifyEtherscanTokenPayment(payment, { chainId: "1", contractAddress: env.usdcErc20Contract, apiKeyName: "ETHERSCAN_API_KEY" });
  }
  if (payment.asset === "USDC" && payment.network === "POLYGON") {
    return verifyEtherscanTokenPayment(payment, { chainId: "137", contractAddress: env.usdcPolygonContract, apiKeyName: "ETHERSCAN_API_KEY" });
  }
  return markChecked(payment, `${payment.asset} ${payment.network} auto verification is not configured yet.`);
}

export async function refreshCryptoPaymentRequest(id) {
  const payment = getCryptoPaymentRequest(id);
  if (!payment) return null;

  const shouldCheck = payment.provider === "DIRECT_WALLET"
    && payment.autoVerify
    && ["WAITING_TRANSFER", "WAITING_CHAIN_PAYMENT", "WAITING_PAYMENT", "WAITING_CHAIN_VERIFICATION"].includes(payment.status);

  if (!shouldCheck) return payment;

  try {
    return await verifyPayment(payment);
  } catch (error) {
    payment.verificationMessage = error.response?.data?.message ?? error.message ?? "Chain verification failed.";
    payment.checkedAt = new Date().toISOString();
    return payment;
  }
}

export function createWalletPaymentRequest({ asset, network, amountTwd, donation }) {
  assertSupportedAsset(asset);
  const networkInfo = assertSupportedNetwork(asset, network);

  const id = `wallet-pay-${nanoid()}`;
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const payAmount = toPayAmount(amountTwd, asset);
  const address = getWalletAddress(networkInfo.addressKey);
  const missingWalletAddress = !address;
  const qrData = missingWalletAddress ? null : createAddressQrData({ address });

  const payment = {
    id,
    provider: "DIRECT_WALLET",
    providerName: "My Wallet",
    asset,
    network,
    networkName: networkInfo.name,
    address: address || null,
    usesDemoAddress: false,
    missingWalletAddress,
    configurationMessage: missingWalletAddress
      ? `尚未設定 ${asset} ${networkInfo.name} 的收款地址，請先在 server/.env 填入對應的 WALLET_*_ADDRESS。`
      : null,
    amountTwd: Number(amountTwd || 0),
    payAmount,
    status: missingWalletAddress ? "MISSING_WALLET_ADDRESS" : "WAITING_CHAIN_PAYMENT",
    expiresAt,
    donation: donation ?? null,
    qrData,
    addressQrData: qrData,
    qrPng: qrData ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrData)}` : null,
    paymentUri: null,
    paymentUriQrPng: null,
    supportsAutoAmount: false,
    supportsPaymentUri: false,
    qrMode: "ADDRESS_ONLY",
    autoVerify: !missingWalletAddress && network !== "SOLANA",
    createdAt: new Date().toISOString()
  };

  payments.set(id, payment);
  return payment;
}

export function attachWalletTxHash({ id, txHash }) {
  const payment = getCryptoPaymentRequest(id);
  if (!payment || payment.provider !== "DIRECT_WALLET") return null;

  const normalizedHash = String(txHash ?? "").trim();
  if (normalizedHash.length < 8) {
    const error = new Error("Please enter a valid transaction hash.");
    error.status = 400;
    throw error;
  }

  payment.txHash = normalizedHash;
  payment.status = "WAITING_CHAIN_VERIFICATION";
  payment.updatedAt = new Date().toISOString();
  return payment;
}
