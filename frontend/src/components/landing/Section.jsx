export const CONTAINER = 'mx-auto max-w-7xl px-4 md:px-8';

/** One landing page section. `className` sets its background. */
export default function Section({ id, title, intro, className = '', children }) {
  return (
    <section id={id} className={className}>
      <div className={`${CONTAINER} py-16 md:py-24`}>
        <h2 className="max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight text-balance md:text-5xl">{title}</h2>
        {intro && <p className="mt-3 max-w-2xl text-lg leading-relaxed">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
