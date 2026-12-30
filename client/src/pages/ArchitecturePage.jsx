import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  Copy,
  Database,
  FileCode2,
  Gift,
  Globe,
  HeartHandshake,
  Layers,
  Lock,
  Mail,
  PawPrint,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
  Wallet,
} from 'lucide-react';

const ROLES = [
  {
    id: 'admin',
    title: '收容所管理員（Admin）',
    subtitle: '合約擁有者・核驗撥款與異常退款',
    badge: '管理權限',
    badgeCls: 'bg-purple-100 text-purple-800 border-purple-200',
    activeCardCls: 'border-purple-600 bg-purple-50/70 ring-1 ring-purple-600',
    accentCls: 'text-purple-700',
    stepBgCls: 'border-purple-200 bg-purple-50/60',
    stepNumCls: 'bg-purple-600 text-white',
    wallets: [
      {
        label: '管理員錢包（Contract Owner）',
        address: '0xcb014540a56884ED5590ee58aAeAa0da8c0a7a74',
        note: '部署智能合約之最高權限帳號',
      },
    ],
    routes: [
      { path: '/crm', label: '前往 /crm 公益 CRM 管理後台' },
      { path: '/transparency', label: '前往 /transparency 透明紀錄' },
    ],
    permissions: [
      '設定與維護合法收容所／動物專戶白名單',
      '於 /crm 檢視所有託管案件、預覽 IPFS 實體簽收照',
      '執行 releaseFunds 核驗撥款（98% 撥付專戶、2% 平台維運）',
      '執行 refundDonation 異常／退件全額退款並銷毀 SBT 憑證',
      '一鍵同步鏈上狀態，自動校正 Supabase 捐贈次數、金額與 PAW 積分',
    ],
    flow: [
      {
        step: '01',
        title: '切換管理員錢包並進入 /crm',
        desc: '系統自動比對合約 owner()，解鎖管理員專屬橫幅、「同步鏈上最新狀態」與撥款／退款操作按鈕。',
        tag: '權限驗證',
      },
      {
        step: '02',
        title: '白名單管理與案件審核',
        desc: '確認受助專戶（小貓／小狗）地址正確，並於託管案件清單點擊「預覽簽收照」，查核專戶上傳的 IPFS 實體飼料照片。',
        tag: '實體核驗',
      },
      {
        step: '03-A',
        title: '核驗通過 → 執行撥款（98% / 2%）',
        desc: '呼叫合約 releaseFunds(id)，智能合約自動將 98% ETH 轉入該動物專戶、2% 轉入平台維運錢包，並觸發後端寄送簽收感謝信。',
        tag: '正常結案 (Released)',
        branch: 'success',
      },
      {
        step: '03-B',
        title: '簽收異常 → 執行全額退款',
        desc: '呼叫合約 refundDonation(id)，100% 退還 ETH 給原捐贈者、銷毀 SBT 憑證，並自動扣除該筆捐贈次數、飼料重量與 PAW 積分。',
        tag: '異常退件 (Refunded)',
        branch: 'danger',
      },
    ],
  },
  {
    id: 'animal',
    title: '動物專戶（小貓 / 小狗）',
    subtitle: '受助專戶・上傳簽收照與接收 98% 善款',
    badge: '雙專戶架構',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-200',
    activeCardCls: 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500',
    accentCls: 'text-amber-700',
    stepBgCls: 'border-amber-200 bg-amber-50/60',
    stepNumCls: 'bg-amber-600 text-white',
    wallets: [
      {
        label: '🐱 動物 1（小貓專戶）',
        address: '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F',
        note: '成貓基準：每餐約 40g 飼料（1 kg ≈ 25 餐）',
      },
      {
        label: '🐶 動物 2（小狗專戶）',
        address: '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c',
        note: '中型犬基準：每餐約 150g 飼料（1 kg ≈ 6 餐）',
      },
    ],
    routes: [
      { path: '/shelter-v2', label: '前往 /shelter-v2 動物簽收頁' },
      { path: '/transparency', label: '前往 /transparency 查看簽收存證' },
    ],
    permissions: [
      '連線後自動篩選指派給自己錢包且鏈上狀態為 Locked 的待簽收 Token ID',
      '於 /shelter-v2 直接上傳實體飼料簽收照，自動打包 JSON 上傳 Pinata IPFS',
      '呼叫智能合約更新動態 SBT 的 tokenURI，將憑證圖面從初始圖變為實拍照',
      '管理員核驗通過後，由智能合約自動接收 98% 善款',
      '防呆保護：專戶於捐款頁無法捐贈給自己的錢包',
    ],
    flow: [
      {
        step: '01',
        title: '連接小貓或小狗專戶錢包進入 /shelter-v2',
        desc: '系統自動向 Supabase 與 Sepolia 合約雙重比對，僅列出屬於目前專戶且尚未簽收的有效 Token ID 供點選。',
        tag: '自動對應 ID',
      },
      {
        step: '02',
        title: '拍攝並上傳實體飼料簽收照',
        desc: '選擇簽收照片與填寫備註，前端自動將照片與更新後的 Metadata JSON 上傳至 Pinata IPFS 永久存證。',
        tag: 'IPFS 存證',
      },
      {
        step: '03',
        title: '簽收證明上鏈並動態更新 NFT',
        desc: '呼叫合約 submitProof(tokenId, proofUri)，狀態由「託管中」轉為「已簽收・待核驗」，捐贈者手上的 SBT 憑證即時變圖。',
        tag: '動態 NFT 變圖',
      },
      {
        step: '04',
        title: '等待核驗並接收 98% 善款',
        desc: '待管理員審核通過並執行撥款後，98% ETH 自動入帳至該動物專戶錢包，全程可於 Etherscan 查帳。',
        tag: '98% 善款入帳',
      },
    ],
  },
  {
    id: 'donor',
    title: '公益捐贈者（Donor）',
    subtitle: '愛心贊助・持有動態 SBT 與兌換回饋 NFT',
    badge: '一般用戶',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    activeCardCls: 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600',
    accentCls: 'text-emerald-700',
    stepBgCls: 'border-emerald-200 bg-emerald-50/60',
    stepNumCls: 'bg-emerald-600 text-white',
    wallets: [
      {
        label: '公益捐贈者測試錢包（Donor）',
        address: '0xC34D1101ba6bf0E6ed1A69f445B6F940a6e041F3',
        note: '一般愛心捐贈者身分，可發起捐款、累積積分與兌換回饋',
      },
    ],
    routes: [
      { path: '/donate-v2', label: '前往 /donate-v2 愛心捐款' },
      { path: '/crm', label: '前往 /crm 兌換回饋 NFT' },
      { path: '/leaderboard', label: '前往 /leaderboard 榮譽排行榜' },
    ],
    permissions: [
      '於 /donate-v2 挑選動物專戶與飼料份量（0.001 ETH = 1 kg）發起鏈上託管捐款',
      '立即鑄造並持有該動物專屬的「靈魂綁定動態 NFT（SBT，不可轉讓）」',
      '於憑證牆與透明帳本即時追蹤善款託管、簽收變圖與分帳進度',
      '依捐款金額獲得 PAW 積分（0.001 ETH = 10 PAW），累積榮譽稱號與排行榜名次',
      '於 /crm 使用 PAW 積分鑄造「可自由轉讓 ERC-721」商家優惠券或實體商品 NFT',
    ],
    flow: [
      {
        step: '01',
        title: '於 /donate-v2 選擇動物與飼料份量',
        desc: '系統自動換算 ETH、飼料公斤數、貓狗餐數與預估 PAW 積分（選填 Email 可於撥款後收到簽收照通知信）。',
        tag: '直覺飼料換算',
      },
      {
        step: '02',
        title: '確認交易 → 善款託管並鑄造專屬 SBT',
        desc: '呼叫合約 donate()，善款鎖定於 Sepolia 智能合約，並鑄造該動物專屬初始 SBT 憑證（不可轉讓買賣）。',
        tag: 'SBT 鑄造上鏈',
      },
      {
        step: '03',
        title: '即時追蹤簽收變圖與公開查帳',
        desc: '專戶上傳實體簽收照後，於「我的憑證牆」與「透明紀錄」可即時看到 SBT 圖面更新為實拍照，並查核 Etherscan 紀錄。',
        tag: '全流程透明',
      },
      {
        step: '04',
        title: 'PAW 積分兌換可轉讓回饋 NFT',
        desc: '於 /crm 以積分鑄造 ERC-721 優惠券或無養寵也能換的實體商品 NFT，可自由轉贈親友錢包、匯入 MetaMask 或核銷使用。',
        tag: '公益回饋循環',
      },
    ],
  },
];

const TECH_LAYERS = [
  {
    layer: '前端互動層 (Frontend)',
    icon: Globe,
    color: 'border-emerald-200 bg-emerald-50/50',
    iconCls: 'text-emerald-700',
    stack: ['React + Vite', 'Tailwind CSS', 'Wagmi + Viem', 'MetaMask Wallet'],
    desc: '提供直覺飼料換算、禁止自捐防呆、自動對應待簽收 Token ID、即時讀取鏈上 NFT 憑證牆與公開透明帳本。',
  },
  {
    layer: '區塊鏈智能合約層 (Sepolia)',
    icon: FileCode2,
    color: 'border-sky-200 bg-sky-50/50',
    iconCls: 'text-sky-700',
    stack: ['Ethereum Sepolia Testnet', 'PawPawEscrow (SBT)', 'PawPawCouponNFT (ERC-721)'],
    desc: '雙合約架構：主合約負責資金託管、98%/2% 自動分帳、異常退款與動態 SBT；副合約負責可自由轉讓與核銷的回饋 NFT。',
  },
  {
    layer: '去中心化存證層 (IPFS)',
    icon: UploadCloud,
    color: 'border-amber-200 bg-amber-50/50',
    iconCls: 'text-amber-700',
    stack: ['Pinata IPFS API', 'ERC-721 Metadata JSON', '不可竄改圖片存證'],
    desc: '儲存初始動物 SBT 圖面、專戶實拍飼料簽收照、與合作回饋 NFT 樣式，確保所有憑證圖文公開且不可竄改。',
  },
  {
    layer: '資料索引與通知層 (Backend)',
    icon: Database,
    color: 'border-purple-200 bg-purple-50/50',
    iconCls: 'text-purple-700',
    stack: ['Supabase PostgreSQL', 'CRM 與榮譽稱號統計', 'Node.js Email 通知 API'],
    desc: '加速前端查詢透明帳本、排行榜、PAW 積分餘額與兌換紀錄，並在管理員撥款結案時自動寄送簽收感謝信。',
  },
];

export default function ArchitecturePage() {
  const [activeRoleId, setActiveRoleId] = useState('admin');
  const [copiedAddr, setCopiedAddr] = useState('');

  const activeRole = ROLES.find((r) => r.id === activeRoleId) || ROLES[0];

  const handleCopy = async (addr) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedAddr(addr);
      setTimeout(() => setCopiedAddr(''), 1800);
    } catch {
      // 忽略剪貼簿權限錯誤
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-4">
      {/* 1. Hero 網站介紹 */}
      <section className="rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50/90 via-[#f8f9f5] to-white p-6 md:p-8 shadow-sm space-y-6">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <Layers size={13} />
            PawPawChain 2.0 系統白皮書與架構導覽
          </span>
          <h1 className="font-display text-3xl font-black tracking-tight text-slate-900 md:text-5xl">
            用區塊鏈託管與動態 NFT，打造 100% 透明的浪浪公益平台。
          </h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-600 md:text-base">
            傳統公益捐款常面臨「善款流向不明、物資是否送達難以驗證」的信任痛點。
            <strong>PawPawChain</strong> 結合 Ethereum Sepolia 智能合約託管機制、IPFS 實體簽收存證、
            <strong>靈魂綁定動態憑證（SBT）</strong>與<strong>可轉讓回饋 NFT</strong>，讓每一筆捐款從上鏈、簽收、核驗到撥款都公開透明且可獨立查核。
          </p>
        </div>

        {/* 核心設計指標 4 格 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
              <PawPrint size={15} />
              直覺飼料換算
            </div>
            <div className="mt-1.5 text-lg font-black text-slate-900">0.001 ETH = 1 kg</div>
            <p className="mt-1 text-xs text-slate-500">
              自動換算成貓（40g/餐）與中型犬（150g/餐）實際溫飽餐數。
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
              <Lock size={15} />
              智能合約託管分帳
            </div>
            <div className="mt-1.5 text-lg font-black text-slate-900">98% 專戶 / 2% 維運</div>
            <p className="mt-1 text-xs text-slate-500">
              未簽收前資金鎖定於合約，核驗通過自動分帳，異常則 100% 退回。
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Sparkles size={15} />
              雙 NFT 憑證生態
            </div>
            <div className="mt-1.5 text-lg font-black text-slate-900">SBT 憑證 + ERC-721 回饋</div>
            <p className="mt-1 text-xs text-slate-500">
              捐款憑證不可轉讓且簽收後即時變圖；積分兌換品可自由轉贈親友。
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-700">
              <Award size={15} />
              公益積分與榮譽分級
            </div>
            <div className="mt-1.5 text-lg font-black text-slate-900">0.001 ETH = 10 PAW</div>
            <p className="mt-1 text-xs text-slate-500">
              依捐贈次數與金額晉升「一般捐贈者 → 熱心守護者 → VIP 愛心大使」。
            </p>
          </div>
        </div>
      </section>

      {/* 2. 四層系統技術架構 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">系統四層技術架構</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            採「鏈上確權與託管 + IPFS 圖片存證 + Supabase 高速索引」混合式 Web3 架構
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {TECH_LAYERS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.layer} className={`rounded-2xl border p-5 shadow-sm ${item.color}`}>
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-white p-2 shadow-sm border">
                    <Icon size={18} className={item.iconCls} />
                  </div>
                  <h3 className="font-bold text-slate-900">{item.layer}</h3>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full bg-white/90 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-6 text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* 雙智能合約比較表 */}
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="border-b bg-slate-50 px-5 py-3 text-sm font-bold text-slate-800">
            雙智能合約分工對照表（Ethereum Sepolia）
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50/60 text-slate-500">
                <tr>
                  <th className="p-3.5 whitespace-nowrap">合約名稱</th>
                  <th className="p-3.5 whitespace-nowrap">代幣標準與特性</th>
                  <th className="p-3.5">核心函式</th>
                  <th className="p-3.5">主要用途</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-700">
                <tr>
                  <td className="p-3.5 font-mono font-bold text-emerald-800 whitespace-nowrap">
                    PawPawEscrow
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <span className="inline-block whitespace-nowrap rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      ERC-721 SBT（不可轉讓）
                    </span>
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">
                    donate / submitProof / releaseFunds / refundDonation
                  </td>
                  <td className="p-3.5">
                    資金託管、動態更新簽收照 tokenURI、98%/2% 自動分帳、異常退款並銷毀憑證。
                  </td>
                </tr>
                <tr>
                  <td className="p-3.5 font-mono font-bold text-sky-800 whitespace-nowrap">
                    PawPawCouponNFT
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <span className="inline-block whitespace-nowrap rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-800">
                      標準 ERC-721（可自由轉讓）
                    </span>
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">
                    mintCoupon / safeTransferFrom / markAsUsed
                  </td>
                  <td className="p-3.5">
                    PAW 積分鑄造商家優惠券與實體商品兌換 NFT，支援轉贈親友錢包與鏈上核銷防重複使用。
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. 整體運作流程圖 */}
      <section className="rounded-3xl border bg-white p-6 md:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">整體端到端運作流程圖（End-to-End）</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              一筆愛心捐款從發起託管、實體簽收變圖、管理員審核分帳到積分回饋的完整生命週期
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
            全程鏈上可驗證
          </span>
        </div>

        {/* 主流程 4 階段 */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch">
          {/* Step 1 */}
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 flex flex-col justify-between space-y-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-emerald-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  STEP 1
                </span>
                <span className="text-[11px] font-bold text-emerald-700">捐贈者 Donor</span>
              </div>
              <div className="font-bold text-sm text-slate-900">發起捐款與合約託管</div>
              <p className="text-xs leading-relaxed text-slate-600">
                於 <code className="font-mono">/donate-v2</code> 選取動物與飼料份量，ETH 鎖定於智能合約（狀態：<strong className="text-amber-700">Locked</strong>），同時鑄造動物專屬初始 SBT。
              </p>
            </div>
            <div className="pt-2 border-t border-emerald-200/70 text-[11px] font-bold text-emerald-800">
              同步寫入 Supabase + 發放 PAW 積分
            </div>
          </div>

          <div className="flex items-center justify-center text-slate-400">
            <ArrowRight size={20} className="hidden lg:block" />
            <ArrowDown size={20} className="lg:hidden" />
          </div>

          {/* Step 2 */}
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/50 p-4 flex flex-col justify-between space-y-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-amber-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  STEP 2
                </span>
                <span className="text-[11px] font-bold text-amber-800">動物專戶 貓/狗</span>
              </div>
              <div className="font-bold text-sm text-slate-900">實體簽收與動態變圖</div>
              <p className="text-xs leading-relaxed text-slate-600">
                於 <code className="font-mono">/shelter-v2</code> 自動選取待簽收 Token ID 並上傳飼料實拍照至 Pinata IPFS，更新合約 <code className="font-mono">tokenURI</code>（狀態：<strong className="text-sky-700">ProofSubmitted</strong>）。
              </p>
            </div>
            <div className="pt-2 border-t border-amber-200/70 text-[11px] font-bold text-amber-800">
              SBT 圖面即時更新為實體簽收照
            </div>
          </div>

          <div className="flex items-center justify-center text-slate-400">
            <ArrowRight size={20} className="hidden lg:block" />
            <ArrowDown size={20} className="lg:hidden" />
          </div>

          {/* Step 3 */}
          <div className="rounded-2xl border-2 border-purple-200 bg-purple-50/50 p-4 flex flex-col justify-between space-y-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-purple-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  STEP 3
                </span>
                <span className="text-[11px] font-bold text-purple-800">管理員 Admin</span>
              </div>
              <div className="font-bold text-sm text-slate-900">審核簽收照與決策</div>
              <p className="text-xs leading-relaxed text-slate-600">
                於 <code className="font-mono">/crm</code> 預覽 IPFS 簽收照並核對實物數量，決定執行「核驗撥款」或「退件全額退款」。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-purple-200/70 text-[10px] font-bold">
              <span className="rounded bg-emerald-100 px-1.5 py-1 text-center text-emerald-800">
                ✓ 98% / 2% 撥款
              </span>
              <span className="rounded bg-rose-100 px-1.5 py-1 text-center text-rose-700">
                ✕ 100% 退回銷毀
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center text-slate-400">
            <ArrowRight size={20} className="hidden lg:block" />
            <ArrowDown size={20} className="lg:hidden" />
          </div>

          {/* Step 4 */}
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-4 flex flex-col justify-between space-y-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-sky-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  STEP 4
                </span>
                <span className="text-[11px] font-bold text-sky-800">公開透明與回饋</span>
              </div>
              <div className="font-bold text-sm text-slate-900">結案通知與積分兌換</div>
              <p className="text-xs leading-relaxed text-slate-600">
                撥款後自動寄送簽收感謝信，所有紀錄永久公開於 <code className="font-mono">/transparency</code> 與 <code className="font-mono">/leaderboard</code>；捐贈者可用 PAW 積分鑄造可轉讓回饋 NFT。
              </p>
            </div>
            <div className="pt-2 border-t border-sky-200/70 text-[11px] font-bold text-sky-800">
              正向公益循環（捐款 → 積分 → 轉贈）
            </div>
          </div>
        </div>

        {/* 異常退款分支說明列 */}
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-900">
          <div className="flex items-center gap-2 font-bold">
            <RotateCcw size={15} className="shrink-0 text-rose-600" />
            異常退款保護機制（Refunded 分支）：
          </div>
          <p className="text-rose-800 leading-relaxed">
            若專戶逾期未簽收或照片核驗不符，管理員呼叫 <code className="font-mono font-bold">refundDonation</code> 後，合約 100% 退還 ETH、銷毀 SBT（捐款帳戶不再顯示），並自動扣除排行榜、透明帳本與 PAW 積分統計。
          </p>
        </div>
      </section>

      {/* 4. 三大角色點擊切換專屬流程圖 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">三大角色權限與專屬操作流程圖</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            點選下方任一角色類別，即可查看對應的測試錢包地址、權限範圍與完整步驟流程圖
          </p>
        </div>

        {/* 角色選擇卡片列 */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {ROLES.map((role) => {
            const isSelected = role.id === activeRole.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveRoleId(role.id)}
                className={`text-left rounded-2xl border-2 p-4 transition-all ${
                  isSelected
                    ? role.activeCardCls + ' shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${role.badgeCls}`}
                  >
                    {role.badge}
                  </span>
                  {isSelected && (
                    <span className="text-xs font-bold text-slate-700">✓ 檢視中</span>
                  )}
                </div>
                <div className="mt-2.5 text-base font-black text-slate-900">{role.title}</div>
                <div className="mt-0.5 text-xs text-slate-500">{role.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* 選中角色的詳細資訊與專屬流程圖面板 */}
        <div className="rounded-3xl border bg-white p-6 md:p-8 shadow-sm space-y-6">
          {/* 角色標題與錢包清單 */}
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={`text-xl font-black ${activeRole.accentCls}`}>
                  {activeRole.title}
                </h3>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${activeRole.badgeCls}`}
                >
                  {activeRole.badge}
                </span>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Wallet size={14} />
                  對應 Sepolia 錢包地址（點擊可複製）
                </div>
                {activeRole.wallets.map((w) => (
                  <div
                    key={w.address}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800">{w.label}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-600 break-all">
                        {w.address}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{w.note}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(w.address)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Copy size={12} />
                      {copiedAddr === w.address ? '已複製' : '複製地址'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 核心權限與快速入口 */}
            <div className="rounded-2xl border border-slate-200 bg-stone-50/70 p-4 space-y-3">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck size={14} />
                角色核心職責與系統權限
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {activeRole.permissions.map((perm) => (
                  <li key={perm} className="flex items-start gap-2">
                    <CheckCircle2
                      size={14}
                      className={`mt-0.5 shrink-0 ${activeRole.accentCls}`}
                    />
                    <span className="leading-relaxed">{perm}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-2">
                {activeRole.routes.map((rt) => (
                  <Link
                    key={rt.path}
                    to={rt.path}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
                  >
                    {rt.label}
                    <ArrowRight size={12} />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* 該角色的專屬流程圖 */}
          <div className="space-y-3 pt-2 border-t">
            <div className="text-sm font-bold text-slate-900">
              {activeRole.title} — 專屬作業流程圖
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              {activeRole.flow.map((node, idx) => {
                const isDanger = node.branch === 'danger';
                const isSuccess = node.branch === 'success';
                const cardStyle = isDanger
                  ? 'border-rose-200 bg-rose-50/60'
                  : isSuccess
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : activeRole.stepBgCls;
                const numStyle = isDanger
                  ? 'bg-rose-600 text-white'
                  : isSuccess
                  ? 'bg-emerald-600 text-white'
                  : activeRole.stepNumCls;

                return (
                  <div
                    key={node.step}
                    className={`relative rounded-2xl border p-4 flex flex-col justify-between space-y-2.5 ${cardStyle}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${numStyle}`}
                        >
                          STEP {node.step}
                        </span>
                        <span className="rounded-full bg-white/90 border px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {node.tag}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900">{node.title}</h4>
                      <p className="text-xs leading-relaxed text-slate-600">{node.desc}</p>
                    </div>

                    {idx < activeRole.flow.length - 1 && !node.branch && (
                      <div className="hidden lg:flex items-center justify-end text-slate-400 pt-1">
                        <ArrowRight size={15} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. 隱私與安全設計總結 */}
      <section className="rounded-2xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck size={17} className="text-emerald-700" />
          安全防呆與隱私保護設計
        </div>
        <div className="mt-2 grid gap-2 text-xs leading-6 text-slate-600 md:grid-cols-3">
          <div className="flex items-start gap-2">
            <HeartHandshake size={15} className="mt-1 shrink-0 text-emerald-700" />
            <span>
              <strong>禁止自捐防呆：</strong>前端自動鎖定與目前連線錢包相同的受助專戶，避免帳號自我刷單。
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Mail size={15} className="mt-1 shrink-0 text-emerald-700" />
            <span>
              <strong>去識別化公開帳本：</strong>透明紀錄與排行榜僅顯示縮短錢包與飼料重量，絕不外洩捐贈者 Email。
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Gift size={15} className="mt-1 shrink-0 text-emerald-700" />
            <span>
              <strong>鏈上權限驗證：</strong>撥款、退款與優惠券核銷皆於送出前經 <code className="font-mono">simulateContract</code> 預檢，確保交易安全。
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}