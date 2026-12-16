import Button from './Button';
import { CATEGORIES, STATUSES, URGENCIES } from '../utils/ticketOptions';

function FilterSelect({ label, value, options, onChange }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`min-h-11 border border-ink px-3 text-sm ${value ? 'bg-tag font-semibold' : 'bg-white'}`}
    >
      <option value="">{label}: all</option>
      {options.map((option) => (
        <option key={option} value={option}>{option.charAt(0).toUpperCase() + option.slice(1).replace('_', ' ')}</option>
      ))}
    </select>
  );
}

export default function TicketFilters({ filters, onFilterChange, onClear }) {
  const isFiltered = Object.values(filters).some(Boolean);

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <FilterSelect label="Status" value={filters.status} options={STATUSES} onChange={(status) => onFilterChange({ status })} />
      <FilterSelect label="Urgency" value={filters.urgency} options={URGENCIES} onChange={(urgency) => onFilterChange({ urgency })} />
      <FilterSelect label="Category" value={filters.category} options={CATEGORIES} onChange={(category) => onFilterChange({ category })} />
      {isFiltered && <Button onClick={onClear}>Clear</Button>}
      {filters.search && (
        <p className="text-sm">
          Searching for <span className="font-semibold">“{filters.search}”</span>
        </p>
      )}
    </div>
  );
}
