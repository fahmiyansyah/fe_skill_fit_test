export function SectionCard({ actions, children, description, title }) {
  return (
    <section className="section-card">
      {(title || description || actions) && (
        <div className="section-card__header">
          <div>
            {title ? <h2 className="section-card__title">{title}</h2> : null}
            {description ? <p className="section-card__description">{description}</p> : null}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
