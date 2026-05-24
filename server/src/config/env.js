import dotenv from "dotenv";

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET ?? "pawpawchain-demo-secret",
  demoMode: process.env.DEMO_MODE !== "false",
  databaseUrl: process.env.DATABASE_URL,
  xrplNetwork: process.env.XRPL_NETWORK ?? "wss://s.altnet.rippletest.net:51233",
  xrplIssuerSeed: process.env.XRPL_ISSUER_SEED,
  xrplPlatformSeed: process.env.XRPL_PLATFORM_SEED,
  pawpawCurrency: process.env.PAWPAW_CURRENCY ?? "PAWPAW",
  xamanApiKey: process.env.XAMAN_API_KEY,
  xamanApiSecret: process.env.XAMAN_API_SECRET,
  pinataJwt: process.env.PINATA_JWT,
  pinataGateway: process.env.PINATA_GATEWAY ?? "https://gateway.pinata.cloud/ipfs",
  pinataTimeoutMs: Number(process.env.PINATA_TIMEOUT_MS ?? 20000)
};
