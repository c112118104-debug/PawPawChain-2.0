export default function PageHero({ eyebrow, icon: Icon, title, description, children }) {
  return (
    <section className="page-hero">
      <div className="page-hero-inner">
        <div>
          {eyebrow ? (
            <p className="eyebrow">
              {Icon ? <Icon size={14} /> : null}
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight text-ink md:text-5xl">{title}</h1>
          {description ? <p className="mt-3 max-w-3xl text-base leading-7 text-[#4e5b52] md:text-lg">{description}</p> : null}
        </div>
        {children ? <div className="min-w-0">{children}</div> : null}
      </div>
    </section>
  );
}
