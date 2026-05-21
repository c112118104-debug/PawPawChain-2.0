# ALL-IN-Stray-Animals

## PawPawChain 浪浪飼料捐贈平台

PawPawChain 是一個結合 Web3 技術的流浪動物飼料捐贈平台。系統提供線上捐贈、收容所收貨回報、捐贈狀態追蹤、IPFS 收據、XRPL Testnet 上鏈紀錄、PAWPAW Token 回饋與感謝 NFT 展示，讓每一份飼料都有紀錄，讓每一份愛心都被看見。

## 技術架構

```text
client/   React + Vite + Tailwind CSS + React Router + Axios + Zustand + Recharts
server/   Node.js + Express + JWT + Multer + Prisma schema + XRPL/Xaman/Pinata service
```

## 環境設定若不會，可以參考hackmd教學
https://hackmd.io/@IM-Xiang/B1Ujxj21fx/edit


## 快速啟動

```bash
npm install
cp .env.example server/.env
npm run dev
```

Windows PowerShell 若遇到 `npm.ps1` 權限問題，可改用：

```powershell
npm.cmd install
npm.cmd run dev
```

- 前端：http://localhost:5173
- 後端健康檢查：http://localhost:4000/api/health

## Demo 帳號

| 角色 | Email | 密碼 |
| --- | --- | --- |
| 一般使用者 | user@pawpaw.test | password123 |
| 收容所管理員 | shelter@pawpaw.test | password123 |
| 系統管理員 | admin@pawpaw.test | password123 |

## Web3 設定

複製 `.env.example` 到 `server/.env` 後填入自己的測試用金鑰。真實 `.env` 已被 `.gitignore` 排除，請勿提交到 GitHub。

需要設定的主要環境變數：

- `JWT_SECRET`
- `DATABASE_URL`
- `XRPL_ISSUER_SEED`
- `XRPL_PLATFORM_SEED`
- `XAMAN_API_KEY`
- `XAMAN_API_SECRET`
- `PINATA_JWT`

沒有完整 Web3 憑證時，可先使用：

```env
DEMO_MODE=true
```

## 主要功能

- 使用者註冊、登入與 Xaman 錢包登入
- 建立 PAWPAW TrustLine
- 飼料捐贈與指定收容所
- 捐贈紀錄查詢、狀態追蹤、IPFS 收據與 XRPL Hash
- PAWPAW Token 發送紀錄
- 感謝 NFT 圖鑑與公益徽章展示
- 收容所後台收貨、照片與備註管理
- 系統管理員後台統計、會員、收容所、捐贈與獎勵管理
- 公益排行榜

## Prisma 指令

```bash
npm run prisma:generate
npm run prisma:migrate
```
