import { env } from "../config/env.js";
import { displayCurrencyCode, toXrplCurrencyCode } from "../utils/xrplCurrency.js";

async function loadXrpl() {
  return import("xrpl");
}

function extractNftTokenIdFromMeta(meta) {
  return meta?.nftoken_id ?? meta?.AffectedNodes
    ?.map((node) => node.CreatedNode)
    ?.find((node) => node?.LedgerEntryType === "NFTokenPage")
    ?.NewFields?.NFTokens?.at(-1)?.NFToken?.NFTokenID;
}

function extractOfferIdFromMeta(meta) {
  return meta?.AffectedNodes
    ?.map((node) => node.CreatedNode)
    ?.find((node) => node?.LedgerEntryType === "NFTokenOffer")
    ?.LedgerIndex;
}

export async function getIssuerAddress() {
  if (!env.xrplIssuerSeed) return null;
  const xrpl = await loadXrpl();
  return xrpl.Wallet.fromSeed(env.xrplIssuerSeed).address;
}

export async function isValidClassicAddress(account) {
  if (!account) return false;
  const xrpl = await loadXrpl();
  return xrpl.isValidClassicAddress(account);
}

export async function getPawpawTrustLineStatus(account) {
  if (env.demoMode || !env.xrplIssuerSeed || !account) {
    return {
      exists: true,
      account,
      issuer: "rDemoIssuerPawPawChain",
      currency: displayCurrencyCode(env.pawpawCurrency),
      limit: "1000000",
      balance: "0"
    };
  }

  const xrpl = await loadXrpl();
  if (!xrpl.isValidClassicAddress(account)) {
    return {
      exists: false,
      invalidAddress: true,
      account,
      issuer: xrpl.Wallet.fromSeed(env.xrplIssuerSeed).address,
      currency: displayCurrencyCode(env.pawpawCurrency),
      chainCurrency: toXrplCurrencyCode(env.pawpawCurrency),
      limit: "0",
      balance: "0"
    };
  }

  const issuer = xrpl.Wallet.fromSeed(env.xrplIssuerSeed);
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const response = await client.request({
      command: "account_lines",
      account,
      peer: issuer.address,
      ledger_index: "validated"
    });
    const chainCurrency = toXrplCurrencyCode(env.pawpawCurrency);
    const line = response.result.lines.find((item) => item.currency === chainCurrency && item.account === issuer.address);

    return {
      exists: Boolean(line),
      account,
      issuer: issuer.address,
      currency: displayCurrencyCode(env.pawpawCurrency),
      chainCurrency,
      limit: line?.limit ?? "0",
      balance: line?.balance ?? "0",
      noRipple: line?.no_ripple ?? false
    };
  } catch (error) {
    const notFound = error?.data?.error === "actNotFound" || error?.message?.includes("Account not found");
    if (notFound) {
      return {
        exists: false,
        accountNotFound: true,
        account,
        issuer: issuer.address,
        currency: displayCurrencyCode(env.pawpawCurrency),
        chainCurrency: toXrplCurrencyCode(env.pawpawCurrency),
        limit: "0",
        balance: "0"
      };
    }
    throw error;
  } finally {
    await client.disconnect();
  }
}

export async function writeDonationRecord(summary) {
  if (env.demoMode || !env.xrplPlatformSeed) {
    return {
      hash: `XRPL${Date.now().toString(16).toUpperCase()}DEMO`,
      ledgerIndex: Math.floor(100000 + Math.random() * 900000)
    };
  }

  const xrpl = await loadXrpl();
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const wallet = xrpl.Wallet.fromSeed(env.xrplPlatformSeed);
    const destination = env.xrplIssuerSeed ? xrpl.Wallet.fromSeed(env.xrplIssuerSeed).address : wallet.address;

    if (destination === wallet.address) {
      throw new Error("XRPL_PLATFORM_SEED 與 XRPL_ISSUER_SEED 不能相同，捐贈上鏈 Memo 交易需要送到另一個 Testnet 帳戶。");
    }

    const prepared = await client.autofill({
      TransactionType: "Payment",
      Account: wallet.address,
      Destination: destination,
      Amount: "1",
      Memos: [
        {
          Memo: {
            MemoType: Buffer.from("PawPawChainDonation", "utf8").toString("hex").toUpperCase(),
            MemoData: Buffer.from(JSON.stringify(summary), "utf8").toString("hex").toUpperCase()
          }
        }
      ]
    });
    const signed = wallet.sign(prepared);
    const result = await client.submitAndWait(signed.tx_blob);

    return {
      hash: result.result.hash,
      ledgerIndex: result.result.ledger_index
    };
  } finally {
    await client.disconnect();
  }
}

export async function sendPawpawToken({ destination, amount }) {
  if (env.demoMode || !env.xrplIssuerSeed || !destination) {
    return {
      hash: `TOKEN${Date.now().toString(16).toUpperCase()}DEMO`,
      amount
    };
  }

  const xrpl = await loadXrpl();
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const issuer = xrpl.Wallet.fromSeed(env.xrplIssuerSeed);
    const prepared = await client.autofill({
      TransactionType: "Payment",
      Account: issuer.address,
      Destination: destination,
      Amount: {
        currency: toXrplCurrencyCode(env.pawpawCurrency),
        value: String(amount),
        issuer: issuer.address
      }
    });
    const signed = issuer.sign(prepared);
    const result = await client.submitAndWait(signed.tx_blob);

    return { hash: result.result.hash, amount };
  } finally {
    await client.disconnect();
  }
}

export async function mintDonationNft({ destination, metadataUri }) {
  if (env.demoMode || !env.xrplIssuerSeed || !destination) {
    return {
      hash: `NFT${Date.now().toString(16).toUpperCase()}DEMO`,
      tokenId: `0008DEMO${Date.now()}`
    };
  }

  const xrpl = await loadXrpl();
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const issuer = xrpl.Wallet.fromSeed(env.xrplIssuerSeed);
    const prepared = await client.autofill({
      TransactionType: "NFTokenMint",
      Account: issuer.address,
      URI: Buffer.from(metadataUri, "utf8").toString("hex").toUpperCase(),
      NFTokenTaxon: 0,
      Flags: 8,
      TransferFee: 0
    });
    const signed = issuer.sign(prepared);
    const result = await client.submitAndWait(signed.tx_blob);

    return {
      hash: result.result.hash,
      tokenId: extractNftTokenIdFromMeta(result.result.meta)
    };
  } finally {
    await client.disconnect();
  }
}

export async function resolveMintedNftTokenId(txHash) {
  if (!txHash) return null;
  if (env.demoMode || txHash.includes("DEMO")) return `0008DEMO${Date.now()}`;

  const xrpl = await loadXrpl();
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const response = await client.request({
      command: "tx",
      transaction: txHash,
      binary: false
    });
    return extractNftTokenIdFromMeta(response.result.meta);
  } finally {
    await client.disconnect();
  }
}

export async function createNftSellOffer({ tokenId, destination }) {
  if (!tokenId) {
    throw new Error("缺少 NFT Token ID，無法建立領取 Offer");
  }

  if (env.demoMode || !env.xrplIssuerSeed) {
    return {
      hash: `NFTOFFER${Date.now().toString(16).toUpperCase()}DEMO`,
      offerId: `NFTSELL${Date.now().toString(16).toUpperCase()}DEMO`,
      tokenId,
      destination
    };
  }

  const xrpl = await loadXrpl();
  const client = new xrpl.Client(env.xrplNetwork);
  await client.connect();

  try {
    const issuer = xrpl.Wallet.fromSeed(env.xrplIssuerSeed);
    const prepared = await client.autofill({
      TransactionType: "NFTokenCreateOffer",
      Account: issuer.address,
      NFTokenID: tokenId,
      Amount: "0",
      Flags: 1,
      Destination: destination
    });
    const signed = issuer.sign(prepared);
    const result = await client.submitAndWait(signed.tx_blob);

    return {
      hash: result.result.hash,
      offerId: extractOfferIdFromMeta(result.result.meta),
      tokenId,
      destination
    };
  } finally {
    await client.disconnect();
  }
}
