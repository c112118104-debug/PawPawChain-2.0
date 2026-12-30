import express from 'express';

const router = express.Router();

router.post('/notify-release', async (req, res) => {
  const { email, donorName, donationId, amountEth, proofImageUrl, releaseTxHash } = req.body || {};

  if (!email) {
    return res.status(400).json({ sent: false, error: 'Missing recipient email' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.json({ sent: false, skipped: true, reason: 'RESEND_API_KEY not configured' });
  }

  const etherscanUrl = `https://sepolia.etherscan.io/tx/${releaseTxHash}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
      <h2 style="color: #047857;">您的愛心物資已送達並完成撥款！</h2>
      <p>親愛的 ${donorName || '愛心捐贈者'} 您好：</p>
      <p>您的 <strong>PawPawChain 憑證 #${donationId}</strong>（金額：<strong>${amountEth} Sepolia ETH</strong>）已由合作收容所完成簽收，平台管理員已核驗並透過智能合約自動撥款（98% 予收容所、2% 維運）。</p>
      ${
        proofImageUrl
          ? `<div style="margin: 16px 0;"><img src="${proofImageUrl}" alt="收容所簽收照" style="max-width: 100%; border-radius: 12px; border: 1px solid #e2e8f0;" /></div>`
          : ''
      }
      <p>
        <a href="${etherscanUrl}" style="display: inline-block; background: #059669; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold;">
          前往 Sepolia Etherscan 查核 98%/2% 鏈上撥款紀錄
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">此信件由 PawPawChain 2.0 公益區塊鏈系統自動發送。</p>
    </div>
  `;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'PawPawChain <onboarding@resend.dev>',
        to: [email],
        subject: `[PawPawChain] 憑證 #${donationId} 物資已簽收並完成鏈上撥款！`,
        html,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(502).json({ sent: false, error: data });
    }
    return res.json({ sent: true, id: data.id });
  } catch (err) {
    return res.status(500).json({ sent: false, error: err.message });
  }
});

export default router;