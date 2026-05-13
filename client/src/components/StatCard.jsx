export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="panel card-hover flex h-full min-h-44 flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#637168]">{label}</p>
          <p className="mt-2 text-3xl font-black text-ink">{value}</p>
        </div>
        {Icon ? (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-mint text-leaf shadow-sm">
            <Icon size={22} />
          </div>
        ) : null}
      </div>
      {hint ? <p className="mt-4 text-sm leading-6 text-[#637168]">{hint}</p> : null}
    </div>
  );
}
