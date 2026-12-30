export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="panel card-hover flex h-full min-h-40 flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">{label}</p>
          <p className="mt-2 font-display text-3xl font-black text-on-surface">{value}</p>
        </div>
        {Icon ? (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed-variant shadow-sm">
            <Icon size={22} />
          </div>
        ) : null}
      </div>
      {hint ? <p className="mt-4 text-sm leading-6 text-on-surface-variant">{hint}</p> : null}
    </div>
  );
}
