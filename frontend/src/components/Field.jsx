/**
 * A labelled text box.
 * @param {'input'|'textarea'} as
 * @param {string} hint - Short help under the box
 */
export default function Field({ id, label, as: Tag = 'input', hint, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <Tag
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`block min-h-11 w-full border border-ink bg-white px-3 py-2 placeholder:text-muted disabled:bg-paper ${Tag === 'textarea' ? 'resize-y leading-relaxed' : ''}`}
        {...props}
      />
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}
