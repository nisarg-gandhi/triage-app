/** Page title, with the page's main action on the right. */
export default function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">{title}</h1>
      {children}
    </div>
  );
}
