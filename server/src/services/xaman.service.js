import axios from "axios";
import { nanoid } from "nanoid";
import { env } from "../config/env.js";
import { xamanPayloads } from "../data/store.js";

function getForceNetwork() {
  const network = String(env.xrplNetwork ?? "").toLowerCase();
  if (network.includes("altnet") || network.includes("test")) return "TESTNET";
  if (network.includes("dev")) return "DEVNET";
  return undefined;
}

function demoPayload(prefix, extra = {}) {
  const payloadId = nanoid();
  const payload = {
    uuid: payloadId,
    qrPng: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${prefix}-${payloadId}`,
    websocketStatus: "demo-approved",
    next: {
      always: "https://xumm.app/sign/demo"
    },
    createdAt: new Date().toISOString(),
    ...extra
  };
  xamanPayloads.set(payloadId, payload);
  return payload;
}

export async function createSignInPayload() {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    return demoPayload("pawpawchain-demo", {
      account: `rDemo${nanoid().replaceAll("-", "").slice(0, 22)}`
    });
  }

  const response = await axios.post(
    "https://xumm.app/api/v1/platform/payload",
    {
      txjson: {
        TransactionType: "SignIn"
      },
      options: {
        submit: false,
        expire: 5
      }
    },
    {
      headers: {
        "X-API-Key": env.xamanApiKey,
        "X-API-Secret": env.xamanApiSecret
      }
    }
  );

  return {
    uuid: response.data.uuid,
    qrPng: response.data.refs.qr_png,
    websocketStatus: response.data.refs.websocket_status,
    next: response.data.next,
    createdAt: new Date().toISOString()
  };
}

function mapPayloadResponse(data) {
  return {
    signed: data.meta?.signed === true,
    cancelled: data.meta?.cancelled === true,
    expired: data.meta?.expired === true,
    account: data.response?.account,
    txid: data.response?.txid,
    dispatchedResult: data.response?.dispatched_result,
    dispatchedTo: data.response?.dispatched_to
  };
}

export async function createTrustLinePayload({ account, issuerAddress, currency, limit = "1000000" }) {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    return demoPayload("pawpawchain-trustline-demo", {
      account,
      txid: `TRUSTLINE${Date.now().toString(16).toUpperCase()}DEMO`
    });
  }

  const response = await axios.post(
    "https://xumm.app/api/v1/platform/payload",
    {
      txjson: {
        TransactionType: "TrustSet",
        LimitAmount: {
          currency,
          issuer: issuerAddress,
          value: limit
        },
        Flags: 131072
      },
      options: {
        submit: true,
        expire: 10,
        force_network: getForceNetwork()
      },
      custom_meta: {
        identifier: "pawpawchain-trustline",
        instruction: Number(limit) === 0
          ? `解除 ${currency} TrustLine，將持有上限設為 0。`
          : `建立 ${currency} TrustLine，讓 PawPawChain 可以發送 PAWPAW Token。`
      }
    },
    {
      headers: {
        "X-API-Key": env.xamanApiKey,
        "X-API-Secret": env.xamanApiSecret
      }
    }
  );

  return {
    uuid: response.data.uuid,
    qrPng: response.data.refs.qr_png,
    websocketStatus: response.data.refs.websocket_status,
    next: response.data.next,
    createdAt: new Date().toISOString()
  };
}

export async function createReturnTokenPayload({ account, issuerAddress, currency, amount }) {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    return demoPayload("pawpawchain-return-token-demo", {
      account,
      txid: `RETURNTOKEN${Date.now().toString(16).toUpperCase()}DEMO`
    });
  }

  const response = await axios.post(
    "https://xumm.app/api/v1/platform/payload",
    {
      txjson: {
        TransactionType: "Payment",
        Destination: issuerAddress,
        Amount: {
          currency,
          issuer: issuerAddress,
          value: String(amount)
        }
      },
      options: {
        submit: true,
        expire: 10,
        force_network: getForceNetwork()
      },
      custom_meta: {
        identifier: "pawpawchain-return-token",
        instruction: `將 ${amount} ${currency} 退回 PawPawChain issuer，讓 TrustLine 餘額歸零。`
      }
    },
    {
      headers: {
        "X-API-Key": env.xamanApiKey,
        "X-API-Secret": env.xamanApiSecret
      }
    }
  );

  return {
    uuid: response.data.uuid,
    qrPng: response.data.refs.qr_png,
    websocketStatus: response.data.refs.websocket_status,
    next: response.data.next,
    createdAt: new Date().toISOString()
  };
}

export async function createNftAcceptOfferPayload({ offerId, account }) {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    return demoPayload("pawpawchain-nft-accept-demo", {
      account,
      txid: `NFTACCEPT${Date.now().toString(16).toUpperCase()}DEMO`
    });
  }

  const response = await axios.post(
    "https://xumm.app/api/v1/platform/payload",
    {
      txjson: {
        TransactionType: "NFTokenAcceptOffer",
        NFTokenSellOffer: offerId
      },
      options: {
        submit: true,
        expire: 10,
        force_network: getForceNetwork()
      },
      custom_meta: {
        identifier: "pawpawchain-nft-claim",
        instruction: "領取 PawPawChain 感謝 NFT 到你的 Xaman 錢包。"
      }
    },
    {
      headers: {
        "X-API-Key": env.xamanApiKey,
        "X-API-Secret": env.xamanApiSecret
      }
    }
  );

  return {
    uuid: response.data.uuid,
    qrPng: response.data.refs.qr_png,
    websocketStatus: response.data.refs.websocket_status,
    next: response.data.next,
    createdAt: new Date().toISOString()
  };
}

export async function resolveXamanPayload(uuid) {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    const payload = xamanPayloads.get(uuid);
    if (!payload) return null;
    return {
      signed: true,
      account: payload.account,
      txid: payload.txid,
      dispatchedResult: "tesSUCCESS"
    };
  }

  const response = await axios.get(`https://xumm.app/api/v1/platform/payload/${uuid}`, {
    headers: {
      "X-API-Key": env.xamanApiKey,
      "X-API-Secret": env.xamanApiSecret
    }
  });

  return mapPayloadResponse(response.data);
}

export async function resolveSignInPayload(uuid) {
  return resolveXamanPayload(uuid);
}
