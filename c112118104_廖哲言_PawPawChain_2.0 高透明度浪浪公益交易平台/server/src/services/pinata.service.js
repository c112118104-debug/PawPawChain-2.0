import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { env } from "../config/env.js";

export async function pinJsonToIpfs(payload, name = "pawpawchain-metadata") {
  if (env.demoMode || !env.pinataJwt) {
    const base = Buffer.from(JSON.stringify(payload)).toString("base64url").slice(0, 32);
    return {
      cid: `QmDemo${base}`,
      uri: `ipfs://QmDemo${base}`,
      gatewayUrl: `${env.pinataGateway}/QmDemo${base}`
    };
  }

  const response = await axios.post(
    "https://api.pinata.cloud/pinning/pinJSONToIPFS",
    {
      pinataMetadata: { name },
      pinataContent: payload
    },
    {
      headers: {
        Authorization: `Bearer ${env.pinataJwt}`
      },
      timeout: env.pinataTimeoutMs
    }
  );

  return {
    cid: response.data.IpfsHash,
    uri: `ipfs://${response.data.IpfsHash}`,
    gatewayUrl: `${env.pinataGateway}/${response.data.IpfsHash}`
  };
}

export async function pinFileToIpfs(file) {
  if (env.demoMode || !env.pinataJwt) {
    return {
      cid: `QmDemoReceiptPhoto${Date.now()}`,
      uri: `ipfs://QmDemoReceiptPhoto${Date.now()}`,
      gatewayUrl: `/uploads/${file.filename}`
    };
  }

  const form = new FormData();
  const buffer = file.buffer ?? await fs.readFile(file.path);
  form.append("file", new Blob([buffer]), file.originalname);

  const response = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", form, {
    headers: {
      Authorization: `Bearer ${env.pinataJwt}`
    },
    timeout: env.pinataTimeoutMs
  });

  return {
    cid: response.data.IpfsHash,
    uri: `ipfs://${response.data.IpfsHash}`,
    gatewayUrl: `${env.pinataGateway}/${response.data.IpfsHash}`
  };
}

export async function pinLocalFileToIpfs(filePath, name) {
  const fileName = name ?? path.basename(filePath);

  if (env.demoMode || !env.pinataJwt) {
    const cid = `QmDemo${Buffer.from(fileName).toString("base64url").slice(0, 24)}${Date.now().toString(16)}`;
    return {
      cid,
      uri: `ipfs://${cid}`,
      gatewayUrl: `${env.pinataGateway}/${cid}`
    };
  }

  const buffer = await fs.readFile(filePath);
  const form = new FormData();
  form.append("file", new Blob([buffer]), fileName);

  const response = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", form, {
    headers: {
      Authorization: `Bearer ${env.pinataJwt}`
    },
    timeout: env.pinataTimeoutMs
  });

  return {
    cid: response.data.IpfsHash,
    uri: `ipfs://${response.data.IpfsHash}`,
    gatewayUrl: `${env.pinataGateway}/${response.data.IpfsHash}`
  };
}
