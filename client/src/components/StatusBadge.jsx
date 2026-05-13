const tone = {
  PENDING: "bg-[#fff4d6] text-[#8a5a00]",
  DONATED: "bg-sky text-[#21556f]",
  PROCESSING: "bg-mint text-leaf",
  SHIPPING: "bg-[#ffe2d9] text-coral",
  DELIVERED: "bg-[#e8f0ff] text-[#3152a0]",
  ON_CHAIN: "bg-[#e9e4ff] text-[#5a45a0]",
  REWARDED: "bg-[#e6f5dd] text-[#3f6b20]"
};

export default function StatusBadge({ status, label }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${tone[status] ?? "bg-gray-100 text-gray-700"}`}>
      {label ?? status}
    </span>
  );
}
