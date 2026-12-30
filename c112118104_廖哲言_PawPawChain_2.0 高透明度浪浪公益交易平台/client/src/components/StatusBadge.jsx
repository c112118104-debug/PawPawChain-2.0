import { useTranslation } from "react-i18next";
import { getStatusLabel } from "../lib/labels";

const tone = {
  PENDING: "bg-secondary-container text-on-secondary-container",
  DONATED: "bg-primary-container/60 text-on-primary-container",
  PROCESSING: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  SHIPPING: "bg-secondary-fixed text-on-secondary-fixed-variant",
  DELIVERED: "bg-primary-fixed text-on-primary-fixed-variant",
  ON_CHAIN: "bg-surface-container-highest text-primary",
  REWARDED: "bg-primary text-on-primary",
  SENT: "bg-primary-fixed text-on-primary-fixed-variant",
  CLAIMED: "bg-primary text-on-primary",
  READY_TO_CLAIM: "bg-secondary-container text-on-secondary-container",
  WAITING_SIGNATURE: "bg-surface-container-high text-primary",
  EXPIRED: "bg-error-container text-error",
  CANCELLED: "bg-surface-container text-on-surface-variant"
};

export default function StatusBadge({ status, label }) {
  const { t } = useTranslation();

  return (
    <span className={`inline-flex min-w-14 items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${tone[status] ?? "bg-surface-container text-on-surface-variant"}`}>
      {label ?? getStatusLabel(t, status, status)}
    </span>
  );
}
