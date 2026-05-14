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

export async function createSignInPayload() {
  if (env.demoMode || !env.xamanApiKey || !env.xamanApiSecret) {
    const payloadId = nanoid();
    const payload = {
      uuid: payloadId,
      qrPng: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=pawpawchain-demo-${payloadId}`,
      websocketStatus: "demo-approved",
      next: {
        always: "https://xumm.app/sign/demo"
      },
      createdAt: new Date().toISOString(),
      account: `rDemo${payloadId.replaceAll("-", "").slice(0, 22)}`
    };
    xamanPayloads.set(payloadId, payload);
    return payload;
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
    const payloadId = nanoid();
    const payload = {
      uuid: payloadId,
      qrPng: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=pawpawchain-trustline-demo-${payloadId}`,
      websocketStatus: "demo-approved",
      next: {
        always: "https://xumm.app/sign/demo"
      },
      createdAt: new Date().toISOString(),
      account,
      txid: `TRUSTLINE${Date.now().toString(16).toUpperCase()}DEMO`
    };
    xamanPayloads.set(payloadId, payload);
    return payload;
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
        instruction: `建立 ${currency} TrustLine，讓 PawPawChain 可以發送 PAWPAW Token。`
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
      txid: payload.txid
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
