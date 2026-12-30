import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { users, publicUser } from "../data/store.js";

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role
    },
    env.jwtSecret,
    { expiresIn: "7d" }
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "請先登入。" });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = users.find((item) => item.id === payload.sub);

    if (!user) {
      return res.status(401).json({ message: "登入狀態已失效。" });
    }

    req.user = user;
    req.publicUser = publicUser(user);
    return next();
  } catch (_error) {
    return res.status(401).json({ message: "登入狀態已失效。" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: "沒有權限執行此操作。" });
    }

    return next();
  };
}
