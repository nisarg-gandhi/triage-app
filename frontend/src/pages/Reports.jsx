import { BarChart3, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { analyticsService } from '../services/analyticsService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import ticketService from '../services/ticketService';
import { downloadFile } from '../utils/downloadFile';

export default function Reports() {
  const [charts, setCharts] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user?.role !== 'user') {
      analyticsService.getCharts().then(setCharts).catch(console.error);
    }
  }, [user]);

  const handleExport = async () => {
    try {
      downloadFile(await ticketService.exportTickets(), 'full_report.csv');
    } catch {
      alert('Export failed');
    }
  };

  if (user?.role === 'user') {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
          <h2 className="text-xl font-semibold text-red-700 mb-2">403 Forbidden</h2>
          <p className="text-red-600 mb-4">You don't have permission to view reports.</p>
          <button onClick={() => window.history.back()} className="px-4 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition-colors font-medium text-sm">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Reports &amp; Analytics</h1>
          <p className="text-slate-400 text-sm mt-1">Deep dive into your support metrics.</p>
        </div>
        <button 
          onClick={handleExport}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:from-indigo-500 hover:to-violet-500 transition-all shadow-md shadow-indigo-500/20 text-sm"
        >
          <Download className="w-5 h-5" />
          Export Full CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 min-h-[400px] flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            Tickets by Status
          </h2>
          <p className="text-xs text-slate-400 mb-4">Distribution across status categories</p>
          <div className="flex-1 w-full h-[300px]">
            {charts?.status_distribution ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.status_distribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">Loading...</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 min-h-[400px] flex flex-col items-center justify-center text-center">
           <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4 text-indigo-400">
             <BarChart3 className="w-7 h-7" />
           </div>
           <h3 className="text-base font-semibold text-slate-900 mb-1">More Reports Coming Soon</h3>
           <p className="text-slate-400 text-sm max-w-sm">We are building advanced reporting features including agent performance and sentiment trends.</p>
        </div>
      </div>
    </div>
  );
}
