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
        ? "目前綁定的錢包地址格式不正確，請使用 Xaman 登入或綁定有效 XRPL 地址。"
        : status.accountNotFound
          ? "這個 Xaman 錢包地址目前尚未在 XRPL Testnet 啟用，請先切到 Testnet 並取得測試 XRP。"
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
      return res.status(400).json({ message: "目前綁定的錢包地址格式不正確，請使用 Xaman 登入或綁定有效 XRPL 地址。" });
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
      return res.status(400).json({ message: "使用者已取消 Xaman 簽名。" });
    }

    if (payload.expired) {
      return res.status(400).json({ message: "Xaman 簽名請求已逾時。" });
    }

    if (!payload.signed) {
      return res.status(202).json({ signed: false, message: "尚未完成 Xaman 簽名。" });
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
        ? "TrustLine 設定與目前鏈上狀態相同，無需重複建立。"
        : status.exists
          ? "PAWPAW TrustLine 已建立成功。"
          : undefined,
      user: publicUser(req.user)
    });
  } catch (error) {
    return next(error);
  }
});
