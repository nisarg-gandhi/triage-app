export default function FormError({ children }) {
  if (!children) return null;
  return <p role="alert" className="border-2 border-danger px-4 py-3 text-sm font-medium text-danger">{children}</p>;
}
