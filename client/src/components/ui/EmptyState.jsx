export default function EmptyState({ icon: Icon, title, description, children }) {
  return <div className="panel empty-state">
    {Icon && <span className="empty-icon"><Icon size={24} /></span>}
    <h2>{title}</h2>
    {description && <p className="muted">{description}</p>}
    {children}
  </div>;
}
