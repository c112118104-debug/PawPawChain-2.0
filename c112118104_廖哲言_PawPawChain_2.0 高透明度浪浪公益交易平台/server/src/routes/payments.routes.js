import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  attachWalletTxHash,
  createCryptoPaymentRequest,
  createWalletPaymentRequest,
  getCryptoPaymentRequest,
  listCryptoPaymentOptions,
  refreshCryptoPaymentRequest
} from "../services/cryptoPayment.service.js";

export const paymentsRouter = Router();

paymentsRouter.get("/crypto/options", requireAuth, (_req, res) => {
  res.json(listCryptoPaymentOptions());
});

paymentsRouter.post("/crypto/create", requireAuth, (req, res, next) => {
  try {
    const { provider, asset, amountTwd, donation } = req.body;
    const payment = createCryptoPaymentRequest({
      provider,
      asset,
      amountTwd,
      donation
    });

    res.status(201).json({ payment });
  } catch (error) {
    next(error);
  }
});

paymentsRouter.get("/crypto/:id/status", requireAuth, async (req, res) => {
  const payment = await refreshCryptoPaymentRequest(req.params.id);

  if (!payment) {
    return res.status(404).json({ message: "這個 QR Code 已過期或付款請求已失效，請重新產生新的錢包收款 QR Code。" });
  }

  return res.json({ payment });
});

paymentsRouter.post("/wallet/create", requireAuth, (req, res, next) => {
  try {
    const { asset, network, amountTwd, donation } = req.body;
    const payment = createWalletPaymentRequest({
      asset,
      network,
      amountTwd,
      donation
    });

    res.status(201).json({ payment });
  } catch (error) {
    next(error);
  }
});

paymentsRouter.post("/wallet/:id/tx-hash", requireAuth, (req, res, next) => {
  try {
    const payment = attachWalletTxHash({
      id: req.params.id,
      txHash: req.body.txHash
    });

    if (!payment) {
      return res.status(404).json({ message: "Wallet payment request not found." });
    }

    return res.json({ payment });
  } catch (error) {
    return next(error);
  }
});
