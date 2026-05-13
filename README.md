# PawPawChain 浪浪飼料捐贈平台

PawPawChain 是一個結合 React、Express、MySQL/Prisma、XRPL Testnet、Xaman 與 Pinata/IPFS 的流浪動物飼料捐贈平台。平台支援一般帳號登入、Xaman 錢包登入模擬、捐贈飼料、透明捐贈紀錄、收容所收貨管理、管理員統計、PAWPAW Token 與 NFT 回饋紀錄。

## 專案結構

```text
client/   React + Vite + Tailwind CSS + React Router + Axios + Zustand + Recharts
server/   Node.js + Express + JWT + Multer + Prisma schema + XRPL/Xaman/Pinata service
```

## 快速啟動

```bash
npm install
cp .env.example server/.env
npm run dev
```

Windows PowerShell 若遇到 npm.ps1 執行原則問題，可使用：

```powershell
npm.cmd install
npm.cmd run dev
```

前端：http://localhost:5173
後端：http://localhost:4000/api/health

## Demo 帳號

| 角色 | Email | 密碼 |
| --- | --- | --- |
| 一般使用者 | user@pawpaw.test | password123 |
| 收容所管理員 | shelter@pawpaw.test | password123 |
| 系統管理員 | admin@pawpaw.test | password123 |

## Web3 串接方式

預設 `DEMO_MODE=true`，系統會產生模擬的 Pinata CID、XRPL Hash、Xaman QR Code、PAWPAW Token 與 NFT 紀錄，方便專題展示完整流程。

切換真實服務時請設定：

- `XAMAN_API_KEY`、`XAMAN_API_SECRET`
- `PINATA_JWT`
- `XRPL_ISSUER_SEED`、`XRPL_PLATFORM_SEED`
- `DATABASE_URL`

並執行：

```bash
npm run prisma:generate
npm run prisma:migrate
```

## 已實作功能

- 首頁：平台介紹、累積公斤數、捐贈人次、合作收容所、最新捐贈紀錄、透明上鏈介紹、Token/NFT 回饋。
- 認證：Email 註冊/登入、JWT、Xaman 登入流程模擬。
- 捐贈：選擇飼料品項、數量、指定收容所或平台分配、建立捐贈紀錄、產生 IPFS 收據、XRPL Hash、Token/NFT 回饋。
- 透明紀錄：查詢捐贈狀態、收貨照片、IPFS 收據、區塊鏈 Hash、回饋狀態。
- 收容所後台：查看收到訂單、更新狀態、上傳收貨照片、填寫備註、歷史紀錄。
- 系統後台：會員、收容所、飼料品項、捐贈紀錄、統計圖表、Token/NFT 發送紀錄。
