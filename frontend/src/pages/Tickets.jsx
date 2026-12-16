import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, AlertCircle, UserCheck, Mailbox } from 'lucide-react';
import ticketService from '../services/ticketService';
import MyQueue from '../components/MyQueue';
import UnassignedTickets from '../components/UnassignedTickets';
import TicketTable from '../components/TicketTable';
import SearchBar from '../components/SearchBar';
import TicketFilters from '../components/TicketFilters';
import { useAuth } from '../contexts/AuthContext';
import { downloadFile } from '../utils/downloadFile';

export default function Tickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    category: searchParams.get('category') || '',
    urgency: searchParams.get('urgency') || ''
  };

  const activeTab = searchParams.get('tab') || 'all';

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setIsLoading(true);
        setError(null);
        let data;
        if (activeTab === 'needs_review') {
          data = await ticketService.getNeedsReviewTickets();
        } else {
          data = await ticketService.getTickets(filters);
        }
        setTickets(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTickets();
  }, [filters.search, filters.status, filters.category, filters.urgency, activeTab]);

  const updateSearchParams = useCallback((newFilters) => {
    setSearchParams(prev => {
      const updated = new URLSearchParams(prev);
      let changed = false;
      
      Object.entries(newFilters).forEach(([key, value]) => {
        if (value) {
          if (updated.get(key) !== value) {
            updated.set(key, value);
            changed = true;
          }
        } else {
          if (updated.has(key)) {
            updated.delete(key);
            changed = true;
          }
        }
      });
      
      return changed ? updated : prev;
    }, { replace: true });
  }, [setSearchParams]);

  const handleSearch = useCallback((searchTerm) => {
    updateSearchParams({ search: searchTerm });
  }, [updateSearchParams]);

  const handleFilterChange = useCallback((newFilters) => {
    updateSearchParams(newFilters);
  }, [updateSearchParams]);

  const handleClearFilters = useCallback(() => {
    updateSearchParams({ status: '', category: '', urgency: '' });
  }, [updateSearchParams]);

  const handleExport = async () => {
    try {
      downloadFile(await ticketService.exportTickets(filters), 'tickets_export.csv');
    } catch {
      alert('Failed to export tickets. Please try again.');
    }
  };

  const isAgent = user?.role === 'agent';
  const isMyQueueTab = activeTab === 'my_queue';

  // Agents land on my_queue by default
  const effectiveTab = isAgent && activeTab === 'all' ? 'my_queue' : activeTab;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Tickets</h1>
          <p className="text-slate-400 text-sm mt-1">
            {isAgent ? 'Your assigned tickets and unassigned queue.' : 'Manage and view all customer support tickets.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Export is admin-only */}
          {user?.role === 'admin' && !isMyQueueTab && (
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all duration-200 text-sm"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          )}
        </div>
      </div>

      {/* Tabs — agents see My Queue + Unassigned only */}
      <div className="flex space-x-1 border-b border-slate-200">
        {isAgent ? (
          <>
            <button
              id="tab-my-queue"
              onClick={() => updateSearchParams({ tab: 'my_queue' })}
              className={`py-2.5 px-3 text-sm font-medium border-b-2 flex items-center gap-1.5 transition-colors -mb-px ${
                effectiveTab === 'my_queue' ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              My Queue
            </button>
            <button
              id="tab-unassigned"
              onClick={() => updateSearchParams({ tab: 'unassigned' })}
              className={`py-2.5 px-3 text-sm font-medium border-b-2 flex items-center gap-1.5 transition-colors -mb-px ${
                effectiveTab === 'unassigned' ? 'border-slate-500 text-slate-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Mailbox className="w-4 h-4" />
              Unassigned
            </button>
          </>
        ) : (
          <>
            <button
              id="tab-all-tickets"
              onClick={() => updateSearchParams({ tab: 'all' })}
              className={`py-2.5 px-3 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'all' ? 'border-indigo-500 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'}`}
            >
              All Tickets
            </button>
            <button
              id="tab-needs-review"
              onClick={() => updateSearchParams({ tab: 'needs_review' })}
              className={`py-2.5 px-3 text-sm font-medium border-b-2 flex items-center gap-1.5 transition-colors -mb-px ${activeTab === 'needs_review' ? 'border-violet-500 text-violet-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'}`}
            >
              <AlertCircle className="w-4 h-4" />
              Needs Review
            </button>
          </>
        )}
      </div>

      {/* Tab content */}
      {effectiveTab === 'my_queue' ? (
        <MyQueue />
      ) : effectiveTab === 'unassigned' ? (
        <UnassignedTickets />
      ) : (
        <>
          {/* Toolbar / Filters (admin only) */}
          <div className="flex flex-col lg:flex-row gap-4 justify-between bg-white p-4 rounded-2xl border border-slate-200/80 items-start lg:items-center">
            <SearchBar
              onSearch={handleSearch}
              disabled={isLoading && tickets.length === 0}
              initialValue={filters.search}
            />
            <TicketFilters
              filters={filters}
              onFilterChange={handleFilterChange}
              disabled={(isLoading && tickets.length === 0) || activeTab === 'needs_review'}
              onClear={handleClearFilters}
            />
          </div>

          {/* Main Table Content */}
          <TicketTable tickets={tickets} isLoading={isLoading} error={error} />
        </>
      )}
    </div>
  );
}
