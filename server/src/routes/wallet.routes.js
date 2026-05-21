import { Router } from "express";
import { publicUser, saveRuntimeState } from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";
import { createTrustLinePayload, resolveXamanPayload } from "../services/xaman.service.js";
import { getIssuerAddress, getPawpawTrustLineStatus, isValidClassicAddress } from "../services/xrpl.service.js";
import { env } from "../config/env.js";
import { displayCurrencyCode, toXrplCurrencyCode } from "../utils/xrplCurrency.js";

export const walletRouter = Router();

walletRouter.get("/trustline/status", requireAuth, async (req, res, next) => {
  try {
    if (!req.user.walletAddress) {
      return res.json({
        exists: false,
        needsWallet: true,
        message: "請先使用 Xaman 登入或綁定 XRPL 錢包地址。"
      });
    }

    const status = await getPawpawTrustLineStatus(req.user.walletAddress);
    return res.json({
      ...status,
      needsWallet: false,
      message: status.invalidAddress
        ? "目前填寫的地址不是有效的 XRPL Classic Address，請重新確認 Xaman 錢包。"
        : status.accountNotFound
          ? "這個 Xaman 錢包尚未在 XRPL Testnet 啟用，請先領取測試 XRP。"
          : undefined
    });
  } catch (error) {
    return next(error);
  }
});

walletRouter.post("/trustline/request", requireAuth, async (req, res, next) => {
  try {
    if (!req.user.walletAddress) {
      return res.status(400).json({ message: "請先使用 Xaman 登入或綁定 XRPL 錢包地址。" });
    }

    if (!(await isValidClassicAddress(req.user.walletAddress))) {
      return res.status(400).json({ message: "目前填寫的地址不是有效的 XRPL Classic Address。" });
    }

    const issuerAddress = await getIssuerAddress();
    if (!issuerAddress) {
      return res.status(500).json({ message: "平台尚未設定 XRPL Issuer 錢包。" });
    }

    const payload = await createTrustLinePayload({
      account: req.user.walletAddress,
      issuerAddress,
      currency: toXrplCurrencyCode(env.pawpawCurrency),
      limit: req.body.limit ?? "1000000"
    });

    return res.json({
      ...payload,
      issuerAddress,
      currency: displayCurrencyCode(env.pawpawCurrency),
      chainCurrency: toXrplCurrencyCode(env.pawpawCurrency),
      limit: req.body.limit ?? "1000000"
    });
  } catch (error) {
    return next(error);
  }
});

walletRouter.post("/trustline/verify", requireAuth, async (req, res, next) => {
  try {
    const { uuid } = req.body;
    if (!uuid) {
      return res.status(400).json({ message: "缺少 Xaman payload uuid。" });
    }

    const payload = await resolveXamanPayload(uuid);
    if (!payload) {
      return res.status(404).json({ message: "找不到 Xaman payload。" });
    }

    if (payload.cancelled) {
      return res.status(400).json({ message: "使用者取消 Xaman 簽署。" });
    }

    if (payload.expired) {
      return res.status(400).json({ message: "Xaman 簽署請求已過期。" });
    }

    if (!payload.signed) {
      return res.status(202).json({ signed: false, message: "尚未完成 Xaman 簽署。" });
    }

    if (payload.account && payload.account !== req.user.walletAddress) {
      req.user.walletAddress = payload.account;
      saveRuntimeState();
    }

    const status = await getPawpawTrustLineStatus(req.user.walletAddress);
    const redundant = payload.dispatchedResult === "temREDUNDANT";
    return res.json({
      signed: true,
      txid: payload.txid,
      dispatchedResult: payload.dispatchedResult,
      trustLine: status,
      message: redundant
        ? "TrustLine 先前已存在，不需要重複建立。"
        : status.exists
          ? "PAWPAW TrustLine 已建立。"
          : undefined,
      user: publicUser(req.user)
    });
  } catch (error) {
    return next(error);
  }
});
