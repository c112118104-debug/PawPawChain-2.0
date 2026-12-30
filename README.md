# 🐾 PawPawChain 2.0 — 基於區塊鏈託管與動態 NFT 之高透明度浪浪公益交易平台

> **A High-Transparency Stray Animal Charity Platform Based on Smart Contract Escrow and Dynamic NFTs**

![Ethereum Sepolia](https://img.shields.io/badge/Network-Ethereum%20Sepolia-3C3C3D?logo=ethereum&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-OpenZeppelin%20v5-363636?logo=solidity&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20Tailwind-61DAFB?logo=react&logoColor=black)
![Wagmi](https://img.shields.io/badge/Web3-Wagmi%20%2F%20Viem-1C1C1C)
![IPFS](https://img.shields.io/badge/Storage-Pinata%20IPFS-65C2CB?logo=ipfs&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E?logo=supabase&logoColor=white)

國立高雄科技大學 資訊管理系｜《金融科技》課程期末專題報告  
**指導教授**：許孟祥 教授｜**專題製作**：廖哲言

---

## 📖 專案簡介（Overview）

傳統流浪動物公益捐款長期面臨「**善款流向不透明**」、「**實體物資送達難以驗證**」與「**非飼主族群缺乏回饋誘因**」三大痛點。

**PawPawChain 2.0** 建構於 Ethereum Sepolia 測試網，採用「**雙智能合約 ＋ Pinata IPFS 存證 ＋ Supabase 高速索引**」四層混合式 Web3 架構：
* **條件式資金託管（Escrow）**：捐款後 ETH 鎖定於智能合約，前端直覺換算為飼料公斤數與貓狗餐數（`0.001 ETH = 1 kg`）。
* **實體簽收動態變圖（Dynamic SBT）**：動物專戶上傳飼料簽收實拍照至 IPFS 後，不可轉讓之靈魂綁定憑證（SBT）圖面即時更新為實拍照。
* **98% / 2% 自動分帳與 100% 異常退款**：管理員核驗無誤後，合約原子化撥付 98% 至受助專戶、2% 作為平台維運並寄發感謝信；若逾期未簽收或審核退件，則 100% 全額退款、銷毀 SBT 並自動扣回積分。
* **無養寵也能參與的回饋生態**：捐贈者累積之 `PAW` 積分可鑄造「**可自由轉讓 ERC-721**」合作商家優惠券或日常實體商品（濾掛咖啡、馬克杯、帆布包），並支援轉贈親友與鏈上防偽核銷。

---

## 🏗️ 四層混合式 Web3 系統架構

| 架構層級 | 技術選型 | 核心職責 |
| :--- | :--- | :--- |
| **Layer 1：前端互動層** | React + Vite + Tailwind CSS + Wagmi / Viem + MetaMask | 捐款託管、專戶簽收、公益 CRM、透明帳本、榮譽排行榜、交易前 `simulateContract` 預檢 |
| **Layer 2：智能合約層** | Solidity (OpenZeppelin v5) on Ethereum Sepolia | `PawPawEscrow`（SBT 託管與分帳）與 `PawPawCouponNFT`（可轉讓回饋券與核銷） |
| **Layer 3：去中心化存證層** | Pinata IPFS Gateway | 貓／狗初始 SBT 圖面、實體飼料簽收實拍照、ERC-721 Metadata JSON、異常降級 Base64 / SVG 備援 |
| **Layer 4：資料與通知層** | Supabase PostgreSQL + Node.js API | 5 張關聯式資料表高速索引、全鏈掃描自動補單校準、撥款感謝信 API、公開頁面 Email 隱私隔離 |

### 端到端交易狀態機流程

```mermaid
flowchart LR
    A[STEP 1: 發起捐款<br/>狀態: Locked] -->|專戶上傳實拍照<br/>submitProof| B[STEP 2: 實體簽收<br/>狀態: ProofSubmitted<br/>SBT 動態變圖]
    B -->|管理員核驗通過<br/>releaseFunds| C[STEP 3: 核驗撥款<br/>狀態: Released<br/>98% 專戶 / 2% 維運]
    A -.->|逾期未簽收<br/>refundDonation| D[異常保護分支: Refunded<br/>100% 全額退款 + 銷毀 SBT + 扣回積分]
    B -.->|照片審核不符<br/>refundDonation| D
```

---

## 🔐 智能合約部署與安全設計（Sepolia Testnet）

### 鏈上合約與實測驗證入口

| 項目名稱 | 說明 | Sepolia 地址 / Etherscan 查帳連結 |
| :--- | :--- | :--- |
| **PawPawEscrow 主合約** | ERC-721 SBT 資金託管合約 | [`0x2fDC378b6cB571240377486F74c4B755E5A340c8`](https://sepolia.etherscan.io/address/0x2fDC378b6cB571240377486F74c4B755E5A340c8) |
| **PawPawCouponNFT 副合約** | 可自由轉讓 ERC-721 回饋券合約 | [`0xc35c5aE20C051c49855A7DB07fD67c5Aeda8Ee4e`](https://sepolia.etherscan.io/address/0xc35c5aE20C051c49855A7DB07fD67c5Aeda8Ee4e) |
| **實測驗證 1（捐款鑄造）** | 憑證 #15：0.01 ETH 捐助並鑄造 SBT | [Token #15 查帳](https://sepolia.etherscan.io/token/0x2fDC378b6cB571240377486F74c4B755E5A340c8?a=15) (`0xc33d560d362a19548e651039b4991cc3afc02cfef92f8304f2f6517e758e9e47`) |
| **實測驗證 2（核驗分帳）** | 管理員核驗並執行 98% / 2% 分帳 | [Internal Tx 查帳](https://sepolia.etherscan.io/address/0x2fDC378b6cB571240377486F74c4B755E5A340c8#internaltx) (`0xf30c761c892e79757211d4da1d338469b6cc682d6ab17794bf2e7df47df761e5`) |

### Solidity 三大核心安全防護
1. **CEI 防重入模式（Checks-Effects-Interactions）**：`releaseFunds` 與 `refundDonation` 皆嚴格先檢查狀態（Checks），再更新狀態與執行 `_burn`（Effects），最後才進行 `.call{value: ...}("")` 外部轉帳（Interactions），並以 `platformFee = d.amount - shelterShare` 避免除法餘數殘留。
2. **最小權限控管（OpenZeppelin `Ownable` ＋ 專戶驗證）**：撥款與退款限定 `onlyOwner` 執行；`submitProof` 強制驗證 `msg.sender == d.shelter` 且狀態為 `Locked`。
3. **SBT 不可轉讓鎖定**：繼承 OpenZeppelin v5 `ERC721URIStorage` 並覆寫 `_update`，僅允許鑄造（`from == address(0)`）與退款銷毀（`to == address(0)`），任何錢包間轉移將直接還原交易。

---

## 📊 商業模式與量化規則

* **飼料與餐數換算**：`0.001 Sepolia ETH = 1 kg 飼料（約 NT$100）`｜小貓基準 `40g/餐（1 kg ≈ 25 餐）`｜小狗基準 `150g/餐（1 kg ≈ 6 餐）`
* **公益積分（PAW）**：`0.001 ETH = 10 PAW`（僅計入有效捐款，退款自動扣回）
* **榮譽稱號分級**：
  * 🥇 **VIP 愛心大使**（Rank 3）：有效捐贈 ≥ 5 次 或 累計 ≥ 0.05 ETH（50 kg）
  * 🥈 **熱心守護者**（Rank 2）：有效捐贈 ≥ 2 次 或 累計 ≥ 0.01 ETH（10 kg）
  * 🥉 **一般捐贈者**（Rank 1）：已完成 1 次有效捐贈

---

## 🧭 前端路由與角色權限（Wallet-based RBAC）

| 路由路徑 | 對應元件 | 存取權限 | 功能說明 |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage` | 公開 | 平台核心理念介紹與主要功能入口 |
| `/architecture` | `ArchitecturePage` | 公開 | 系統白皮書、四層架構、雙合約對照與三大角色流程圖 |
| `/donate` | `DonateV2Page` | 需連接錢包 | 雙動物專戶選擇（含禁止自捐防呆）、飼料餐數換算、動態 SBT 憑證牆 |
| `/shelter` | `ShelterPage` | 限 `SHELTER` | 自動撈取待簽收 Token ID、上傳實拍照至 IPFS 觸發 SBT 變圖 |
| `/crm` | `CrmPage` | 需連接錢包（管理員解鎖） | 捐贈者 CRM、簽收照預覽、撥款/退款、全鏈補單同步、回饋 NFT 兌換/轉贈/核銷 |
| `/transparency` | `TransparencyPage` | 公開 | 去識別化公開帳本（嚴格隱藏 Email）與 Etherscan 驗證連結 |
| `/leaderboard` | `LeaderboardPage` | 公開 | 與 CRM 統一讀取 `donors` 資料源之榮譽排行榜與雙動物受助統計 |

---

## 🚀 本機啟動指南（Quick Start）

### 1. 複製專案並安裝套件
```bash
git clone [https://github.com/c112118104-debug/PawPawChain-2.0.git](https://github.com/c112118104-debug/PawPawChain-2.0.git)
cd PawPawChain-2.0

# 安裝前端套件
cd client
npm install
```

### 2. 設定環境變數（`client/.env`）
請於 `client/` 目錄下建立 `.env` 檔案並填入以下設定（機密憑證請自行向 Supabase / Pinata 申請）：

```env
VITE_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
VITE_PAWPAW_CONTRACT_ADDRESS=0x2fDC378b6cB571240377486F74c4B755E5A340c8
VITE_COUPON_CONTRACT_ADDRESS=0xc35c5aE20C051c49855A7DB07fD67c5Aeda8Ee4e
VITE_INITIAL_METADATA_URI=[https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafkreiappgykls3fzruomjbv5a5q45vjybqdyclyiinkeyymocczdctxzu](https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafkreiappgykls3fzruomjbv5a5q45vjybqdyclyiinkeyymocczdctxzu)
VITE_INITIAL_IMAGE_CAT=[https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeigru6gdvxn52m4qhjuisekakwwhkk7lm5oecg4rksrzr5ygdmtlca](https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeigru6gdvxn52m4qhjuisekakwwhkk7lm5oecg4rksrzr5ygdmtlca)
VITE_INITIAL_IMAGE_DOG=[https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeiekr7yzsa72esycanaqdb37jt66zm35ubgojlnpyucpz6lqmzldci](https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeiekr7yzsa72esycanaqdb37jt66zm35ubgojlnpyucpz6lqmzldci)
VITE_SUPABASE_URL=[https://ffdswxpeesucxnieonid.supabase.co](https://ffdswxpeesucxnieonid.supabase.co)
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_PINATA_JWT=your_pinata_jwt
VITE_PINATA_GATEWAY=[https://gray-biological-kangaroo-828.mypinata.cloud/ipfs](https://gray-biological-kangaroo-828.mypinata.cloud/ipfs)
VITE_API_BASE_URL=http://localhost:4000
```

> **資料庫安全說明**：本專案於 Sepolia 測試網原型驗證階段暫時關閉 Supabase 5 張資料表之 RLS，以便純前端寫入與管理員一鍵全鏈補單同步；正式上線（Mainnet）架構規劃全面開啟 RLS，前端僅保留唯讀權限，寫入操作統一由後端 Event Listener 搭配 Service Role Key 執行。

### 3. 啟動開發伺服器
```bash
# 啟動前端（預設 http://localhost:5173）
cd client
npm run dev

# （選配）另開終端機啟動後端 Email 通知 API（http://localhost:4000）
cd server
npm install
npm start
```

---

## ✅ 測試驗證摘要（Sepolia 實測）

系統已完整通過 10 項正向交易與異常防呆測試案例（`TC-01` ～ `TC-10`），涵蓋：
* 正向流程：捐款託管與 SBT 鑄造、實體簽收動態變圖、核驗撥款（98%/2%）與通知 API、PAW 積分兌換 1:1 回饋 NFT、好友轉贈（`safeTransferFrom`）與鏈上防偽核銷（`markAsUsed`）。
* 異常與安全：禁止專戶自捐攔截、異常 100% 退款銷毀 SBT 並自動扣回統計與積分、全鏈掃描自動補單校準（憑證 #15 實測）、公開頁 Email 個資完全隔離。

---

## 🔮 未來展望
* **遷移至 Layer 2（Base / Arbitrum / Polygon）**：將單筆捐款與簽收 Gas 成本壓低至台幣 1 元以內，並導入獨立後端 Event Indexer 與 Supabase RLS。
* **帳戶抽象化（ERC-4337）與法幣入金**：整合信用卡／行動支付與 Paymaster Gas 代付，降低無錢包民眾參與門檻。
* **多簽審核與法規合規**：導入 Gnosis Safe 多簽審核機制，並於台灣正式落地時遵循《公益勸募條例》與 VASP 洗錢防制（AML）規範。
