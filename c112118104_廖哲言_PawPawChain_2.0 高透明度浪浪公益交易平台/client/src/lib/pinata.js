const PINATA_JWT = import.meta.env.VITE_PINATA_JWT;
const PINATA_GATEWAY = (
  import.meta.env.VITE_PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs'
).replace(/\/$/, '');

export function isPinataConfigured() {
  return Boolean(PINATA_JWT && PINATA_JWT.trim().length > 20);
}

export async function uploadProofImageAndMetadata(file, donationId) {
  if (!isPinataConfigured()) {
    throw new Error('尚未於 client/.env 設定 VITE_PINATA_JWT');
  }

  // 1. 上傳收容所實體簽收照片至 Pinata
  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    'pinataMetadata',
    JSON.stringify({ name: `pawpaw-proof-img-${donationId}-${Date.now()}` })
  );

  const imgRes = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${PINATA_JWT}` },
    body: formData,
  });

  if (!imgRes.ok) {
    const errText = await imgRes.text();
    throw new Error(`圖片上傳 Pinata 失敗：${errText}`);
  }

  const imgData = await imgRes.json();
  const imageUrl = `${PINATA_GATEWAY}/${imgData.IpfsHash}`;

  // 2. 動態組裝 final.json Metadata 並上傳至 Pinata
  const metadata = {
    name: `PawPawChain 捐贈憑證 #${donationId}（已送達簽收）`,
    description: '飼料與愛心物資已送達收容所並完成實體簽收，紀錄永久保存於 Sepolia 區塊鏈。',
    image: imageUrl,
    attributes: [
      { trait_type: 'Status', value: 'ProofSubmitted' },
      { trait_type: 'Donation ID', value: String(donationId) },
      { trait_type: 'Signed At', value: new Date().toISOString() },
    ],
  };

  const jsonRes = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: JSON.stringify({
      pinataMetadata: { name: `pawpaw-final-meta-${donationId}.json` },
      pinataContent: metadata,
    }),
  });

  if (!jsonRes.ok) {
    const errText = await jsonRes.text();
    throw new Error(`Metadata 上傳 Pinata 失敗：${errText}`);
  }

  const jsonData = await jsonRes.json();
  const metadataUrl = `${PINATA_GATEWAY}/${jsonData.IpfsHash}`;

  return { imageUrl, metadataUrl };
}

// 輔助函式：從 metadata JSON 網址解析出圖片網址（含防快取參數）
export async function resolveMetadataFromUri(uri) {
  if (!uri) return null;
  const separator = uri.includes('?') ? '&' : '?';
  const res = await fetch(`${uri}${separator}t=${Date.now()}`);
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.startsWith('image/')) {
    return { name: '簽收憑證照片', description: '', image: uri };
  }
  return await res.json();
}