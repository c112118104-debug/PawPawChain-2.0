import { Router } from "express";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { publicUser, saveRuntimeState, users } from "../data/store.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { createSignInPayload, resolveSignInPayload } from "../services/xaman.service.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const { email, password, name, phone } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ message: "請填寫 Email、密碼與姓名。" });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ message: "密碼至少需要 6 個字元。" });
  }

  const exists = users.some((user) => user.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ message: "這個 Email 已經註冊。" });
  }

  const user = {
    id: `user-${nanoid()}`,
    email: email.toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    name,
    phone,
    role: "USER",
    walletAddress: null,
    createdAt: new Date().toISOString()
  };
  users.push(user);
  saveRuntimeState();

  return res.status(201).json({
    token: signToken(user),
    user: publicUser(user)
  });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = users.find((item) => item.email.toLowerCase() === String(email).toLowerCase());

  if (!user || !user.passwordHash) {
    return res.status(401).json({ message: "帳號或密碼不正確。" });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: "帳號或密碼不正確。" });
  }

  return res.json({
    token: signToken(user),
    user: publicUser(user)
  });
});

authRouter.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.publicUser });
});

authRouter.patch("/profile", requireAuth, (req, res) => {
  const name = String(req.body.name ?? "").trim();

  if (!name) {
    return res.status(400).json({ message: "請輸入顯示名稱。" });
  }

  if (name.length > 40) {
    return res.status(400).json({ message: "顯示名稱最多 40 個字。" });
  }

  req.user.name = name;
  saveRuntimeState();
  return res.json({ user: publicUser(req.user) });
});

authRouter.post("/xaman/request", async (_req, res, next) => {
  try {
    const payload = await createSignInPayload();
    return res.json(payload);
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/xaman/verify", async (req, res, next) => {
  try {
    const { uuid } = req.body;
    const result = await resolveSignInPayload(uuid);

    if (!result?.signed || !result.account) {
      return res.status(400).json({ message: "尚未完成 Xaman 簽署。" });
    }

    let user = users.find((item) => item.walletAddress === result.account);
    if (!user) {
      user = {
        id: `user-${nanoid()}`,
        email: `${result.account.toLowerCase()}@xaman.pawpaw`,
        passwordHash: null,
        name: "Xaman 使用者",
        phone: "",
        role: "USER",
        walletAddress: result.account,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      saveRuntimeState();
    }

    return res.json({
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/wallet/bind", requireAuth, (req, res) => {
  const { walletAddress } = req.body;

  if (!walletAddress) {
    return res.status(400).json({ message: "請輸入 XRPL 錢包地址。" });
  }

  req.user.walletAddress = walletAddress;
  saveRuntimeState();
  return res.json({ user: publicUser(req.user) });
});
