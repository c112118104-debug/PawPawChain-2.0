import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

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
  pinataTimeoutMs: Number(process.env.PINATA_TIMEOUT_MS ?? 20000),
  bscScanApiKey: process.env.BSCSCAN_API_KEY,
  etherscanApiKey: process.env.ETHERSCAN_API_KEY,
  tronGridApiKey: process.env.TRONGRID_API_KEY,
  blockCypherToken: process.env.BLOCKCYPHER_TOKEN,
  xrpVerifyNetwork: process.env.XRP_VERIFY_NETWORK ?? "wss://xrplcluster.com",
  usdtBscContract: process.env.USDT_BSC_CONTRACT ?? "0x55d398326f99059fF775485246999027B3197955",
  usdtTrc20Contract: process.env.USDT_TRC20_CONTRACT ?? "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  usdtErc20Contract: process.env.USDT_ERC20_CONTRACT ?? "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  usdtPolygonContract: process.env.USDT_POLYGON_CONTRACT ?? "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
  usdcErc20Contract: process.env.USDC_ERC20_CONTRACT ?? "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  usdcPolygonContract: process.env.USDC_POLYGON_CONTRACT ?? "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
  walletAddresses: {
    btc: process.env.WALLET_BTC_ADDRESS,
    eth: process.env.WALLET_ETH_ADDRESS,
    doge: process.env.WALLET_DOGE_ADDRESS,
    xrp: process.env.WALLET_XRP_ADDRESS,
    usdtTrc20: process.env.WALLET_USDT_TRC20_ADDRESS,
    usdtErc20: process.env.WALLET_USDT_ERC20_ADDRESS,
    usdtBsc: process.env.WALLET_USDT_BSC_ADDRESS,
    usdtPolygon: process.env.WALLET_USDT_POLYGON_ADDRESS,
    usdcErc20: process.env.WALLET_USDC_ERC20_ADDRESS,
    usdcPolygon: process.env.WALLET_USDC_POLYGON_ADDRESS,
    usdcSolana: process.env.WALLET_USDC_SOLANA_ADDRESS
  }
};
