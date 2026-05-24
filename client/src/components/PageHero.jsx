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
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-black leading-tight text-on-background md:text-5xl">{title}</h1>
          {description ? <p className="mt-4 max-w-3xl text-base leading-8 text-on-surface-variant md:text-lg">{description}</p> : null}
        </div>
        {children ? <div className="min-w-0">{children}</div> : null}
      </div>
    </section>
  );
}
