import { Router } from "express";
import multer from "multer";
import path from "path";
import { donations, expandDonation, saveRuntimeState } from "../data/store.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.]/g, "-");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({ storage });

export const shelterRouter = Router();

function visibleShelterDonations(user) {
  if (user.role === "ADMIN") return donations;
  return donations.filter((item) => !user.shelterId || item.shelterId === user.shelterId);
}

shelterRouter.get("/donations", requireAuth, requireRole("SHELTER_ADMIN", "ADMIN"), (req, res) => {
  return res.json({
    donations: visibleShelterDonations(req.user).map(expandDonation).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  });
});

shelterRouter.patch("/donations/:id/status", requireAuth, requireRole("SHELTER_ADMIN", "ADMIN"), (req, res) => {
  const { status, shelterNote } = req.body;
  const donation = visibleShelterDonations(req.user).find((item) => item.id === req.params.id);

  if (!donation) {
    return res.status(404).json({ message: "找不到捐贈紀錄。" });
  }

  const allowed = ["PENDING", "DONATED", "PROCESSING", "SHIPPING", "DELIVERED", "ON_CHAIN", "REWARDED"];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: "狀態不正確。" });
  }

  donation.status = status;
  donation.shelterNote = shelterNote ?? donation.shelterNote;
  donation.updatedAt = new Date().toISOString();
  saveRuntimeState();

  return res.json({ donation: expandDonation(donation) });
});

shelterRouter.post(
  "/donations/:id/receipt-photo",
  requireAuth,
  requireRole("SHELTER_ADMIN", "ADMIN"),
  upload.single("photo"),
  (req, res) => {
    const donation = visibleShelterDonations(req.user).find((item) => item.id === req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "找不到捐贈紀錄。" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "請選擇照片。" });
    }

    donation.receiptPhotoUrl = `/uploads/${path.basename(req.file.filename)}`;
    donation.shelterNote = req.body.shelterNote ?? donation.shelterNote;
    donation.status = "DELIVERED";
    donation.updatedAt = new Date().toISOString();
    saveRuntimeState();

    return res.json({ donation: expandDonation(donation) });
  }
);
