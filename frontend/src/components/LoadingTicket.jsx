export default function LoadingTicket() {
  return (
    <div role="status" aria-label="Loading ticket" className="animate-pulse space-y-4 pt-16">
      <div className="h-4 w-48 bg-paper" />
      <div className="h-10 w-2/3 bg-paper" />
      <div className="h-24 bg-paper" />
    </div>
  );
}
