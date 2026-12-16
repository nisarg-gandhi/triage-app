import { useState, useEffect } from 'react';
import { customerService } from '../services/customerService';
import Badge from '../components/Badge';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import { formatDate } from '../utils/formatDate';
import { STATUS_VARIANT } from '../utils/ticketOptions';

const COLUMNS = [
  {
    header: 'Customer',
    cell: (customer) => (
      <>
        <span className="block font-semibold">{customer.name}</span>
        <span className="block text-muted">{customer.email}</span>
      </>
    ),
  },
  { header: 'Tickets', cell: (customer) => customer.tickets },
  { header: 'Last ticket', cell: (customer) => formatDate(customer.lastActive) },
  {
    header: 'Last ticket status',
    cell: (customer) => <Badge label={customer.status} variant={STATUS_VARIANT[customer.status]} />,
  },
];

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    customerService.getCustomers()
      .then(setCustomers)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const term = search.trim().toLowerCase();
  const visibleCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(term) || customer.email.toLowerCase().includes(term)
  );

  return (
    <>
      <PageHeader title="Customers">
        <input
          type="search"
          aria-label="Find a customer"
          placeholder="Find a customer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-11 w-64 border border-ink bg-white px-3 text-sm placeholder:text-muted"
        />
      </PageHeader>
      <DataTable
        label="Customers"
        columns={COLUMNS}
        rows={visibleCustomers}
        rowKey={(customer) => `${customer.name} ${customer.email}`}
        isLoading={isLoading}
        error={error}
        emptyText="No customers found."
      />
    </>
  );
}
