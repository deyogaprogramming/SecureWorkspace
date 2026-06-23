import React, { useState } from 'react';
import { 
  Play, 
  ShieldCheck, 
  CheckCircle, 
  XCircle, 
  Cpu, 
  Calendar, 
  Clock, 
  Eye, 
  EyeOff, 
  Search, 
  Sparkles, 
  TrendingUp, 
  Layers, 
  Lock
} from 'lucide-react';
import { WorkflowLog, PerformanceStats, UserRole } from '../types';

interface DashboardProps {
  logs: WorkflowLog[];
  stats: PerformanceStats[];
  activeRole: UserRole;
  activeKey: string;
  onRunWorkflow: (id: string) => void;
  workflowsCount: number;
}

export default function Dashboard({
  logs,
  stats,
  activeRole,
  activeKey,
  onRunWorkflow,
  workflowsCount
}: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<WorkflowLog | null>(null);
  const [showDecryptedId, setShowDecryptedId] = useState<string | null>(null);

  // Filter logs
  const filteredLogs = logs.filter(log =>
    log.workflowName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sum stats
  const totalRuns = stats.reduce((sum, curr) => sum + curr.runs, 0);
  const totalSuccess = stats.reduce((sum, curr) => sum + curr.success, 0);
  const successRate = totalRuns > 0 ? ((totalSuccess / totalRuns) * 100).toFixed(1) : '100';

  // Find max runs for SVG scaling
  const maxRuns = Math.max(...stats.map(s => s.runs), 10);

  return (
    <div className="space-y-6">
      {/* Visual Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-sm font-semibold mb-1 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 animate-pulse" />
            Dasbor Analitik Real-Time
          </div>
          <h2 className="text-2xl font-bold font-sans tracking-tight text-white">
            Workflow Monitor & Keamanan E2E
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Pantau status otomatisasi Google Sheets secara langsung, terenkripsi penuh tanpa perantara.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-slate-950 p-3 border border-slate-800/80 rounded-xl max-w-xs self-start md:self-auto">
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
          <div className="text-xs font-mono text-slate-300">
            Fungsi: <span className="text-indigo-400 font-semibold">{activeRole}</span>
          </div>
        </div>
      </div>

      {/* Analytics KPI Widgets grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Runs */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400">Total Eksekusi Alur</span>
            <div className="text-3xl font-extrabold text-white tracking-tight">{totalRuns}</div>
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              +14% minggu ini
            </span>
          </div>
          <div className="bg-indigo-950/60 p-3.5 rounded-2xl border border-indigo-900/50 text-indigo-400">
            <Cpu className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Success Rate */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 font-sans">Rasio Keberhasilan</span>
            <div className="text-3xl font-extrabold text-white tracking-tight">{successRate}%</div>
            <span className="text-xs text-teal-400 flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-emerald-400" />
              Sistem sangat stabil
            </span>
          </div>
          <div className="bg-emerald-950/60 p-3.5 rounded-2xl border border-emerald-900/50 text-emerald-400">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Security Metric */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400">Keamanan Enkripsi</span>
            <div className="text-3xl font-extrabold text-white tracking-tight">100% E2E</div>
            <span className="text-xs text-cyan-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              AES-GCM-256 Aktif
            </span>
          </div>
          <div className="bg-cyan-950/60 p-3.5 rounded-2xl border border-cyan-900/50 text-cyan-400">
            <Lock className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Active Workflows */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400">Alur Kerja Terpasang</span>
            <div className="text-3xl font-extrabold text-white tracking-tight">{workflowsCount}</div>
            <span className="text-xs text-slate-400 underline decoration-indigo-500/50">
              Sinkronisasi Google Sheets
            </span>
          </div>
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 text-slate-400">
            <Play className="w-6 h-6 text-indigo-400" />
          </div>
        </div>
      </div>

      {/* Main Grid: Live Trend Chart & Running Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SVG Analytics Trend Chart */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-800 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400" />
                Grafik Volume Eksekusi Alur Kerja (7 Hari Terakhir)
              </h3>
              <p className="text-xs text-slate-400">
                Sistem mengukur waktu respon perantara dan efisiensi volume data.
              </p>
            </div>
            <div className="flex gap-4 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-indigo-400">
                <span className="w-3 h-1 bg-indigo-500 rounded"></span> Sukses
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-3 h-1 bg-rose-500 rounded"></span> Gagal
              </span>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-1 pt-6 relative border-b border-l border-slate-800 pb-2 px-4">
            {/* Chart Area Background lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-6 pl-4 border-b border-slate-800">
              <div className="w-full border-t border-slate-800/60"></div>
              <div className="w-full border-t border-slate-800/60"></div>
              <div className="w-full border-t border-slate-800/60"></div>
            </div>

            {/* Rendering SVG or Bars dynamically */}
            {stats.map((day, idx) => {
              const successHeight = (day.success / maxRuns) * 100;
              const failedHeight = (day.failed / maxRuns) * 100;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full z-10 group relative">
                  {/* Floating tooltip */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950 border border-slate-700 text-white font-mono text-[10px] p-2 rounded-lg pointer-events-none shadow-xl z-20 whitespace-nowrap">
                    <p className="font-semibold text-slate-300">{day.date}</p>
                    <p className="text-indigo-400">Sukses: {day.success} alur</p>
                    {day.failed > 0 && <p className="text-rose-400">Gagal: {day.failed} alur</p>}
                    <p className="text-slate-400">Rerata: {day.avgTimeMs} ms</p>
                  </div>

                  <div className="w-full max-w-[28px] flex items-end gap-1 px-[2px] h-full justify-center">
                    {/* Success bar */}
                    <div 
                      style={{ height: `${successHeight}%` }} 
                      className="w-3 bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-sm transition-all duration-500 hover:brightness-125"
                    />
                    {/* Failed bar */}
                    {day.failed > 0 && (
                      <div 
                        style={{ height: `${failedHeight}%` }} 
                        className="w-1.5 bg-gradient-to-t from-rose-600 to-rose-400 rounded-t-sm transition-all duration-500"
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 mt-2 truncate max-w-full">
                    {day.date.split('-')[2]}/{day.date.split('-')[1]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* E2E Informational sidebar cards */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-sm">Metodologi Enkripsi E2E</h4>
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Platform ini mendemonstrasikan integrasi Google API yang super-aman. Sebelum data dikirim
              ke API Google Sheets, client melakukan enkripsi menggunakan kunci rahasia AES-GCM 256-bit Anda yang disimpan secara lokal di browser.
            </p>
            
            <div className="space-y-2.5 bg-slate-900/60 p-3.5 border border-slate-800 rounded-xl">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Kunci Aktif Saat Ini:</span>
                <span className="font-mono text-indigo-400 truncate max-w-[120px]" title={activeKey}>
                  {activeKey ? activeKey : 'Tidak Dibuat'}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Algoritma:</span>
                <span className="font-mono text-emerald-400">AES-GCM-256</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Transparansi Server:</span>
                <span className="text-teal-400 font-medium">Bebas Pelacakan Key</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/60 mt-4 text-[11px] text-slate-500 leading-normal flex items-start gap-1.5">
            <span className="text-amber-500 font-semibold">⚠️ Catatan:</span>
            <span>Server atau database perantara tidak pernah menerima atau menyimpan kunci E2E Anda.</span>
          </div>
        </div>
      </div>

      {/* Transactional Audit Logs */}
      <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              Audit Log Interaksi & Sinkronisasi Real-Time
            </h3>
            <p className="text-xs text-slate-400">
              Setiap catatan transaksi alur kerja ke Google Spreadsheet terekam di bawah. Klik tombol dekripsi untuk memverifikasi data.
            </p>
          </div>

          {/* Search tool */}
          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input 
              type="text"
              placeholder="Cari Workflow..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-1.5 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-600 transition-colors"
            />
          </div>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto border border-slate-800/80 rounded-xl bg-slate-950">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 font-mono bg-slate-900/40">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Alur Kerja</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Hasil Alur Kerja (Spreadsheet Payload)</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-xs divide-y divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 font-mono">
                    Belum ada log aktivitas untuk dicari atau ditampilkan.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {log.timestamp.slice(11, 19)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-300 whitespace-nowrap">
                      {log.workflowName}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {log.status === 'Success' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-950/70 text-emerald-400 border border-emerald-900/60 font-mono">
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          SUCCESS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-rose-950/70 text-rose-400 border border-rose-900/60 font-mono">
                          <XCircle className="w-3 h-3 text-rose-400" />
                          FAILED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="space-y-1">
                        <p className="text-slate-400 text-[11px] leading-relaxed truncate hover:text-indigo-300 transition-colors" title={log.message}>
                          {log.message}
                        </p>
                        {/* Sample encryption code */}
                        {log.dataSample && (
                          <div className="bg-slate-900 p-2 border border-slate-800 rounded-lg space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-mono text-amber-500 flex items-center gap-1 bg-amber-950/40 px-1 py-0.2 rounded border border-amber-900/60">
                                <Lock className="w-2.5 h-2.5" /> Payload Tersandi E2E
                              </span>
                              <span className="text-[9px] font-mono text-slate-500">
                                Ukuran: {log.payloadSize} byte
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-slate-400 text-wrap break-all select-all font-light select-text">
                              {log.dataSample}
                            </p>
                            {/* Shows Decrypted Sample if active */}
                            {showDecryptedId === log.id && log.decryptedSample && (
                              <div className="mt-2 pt-1.5 border-t border-slate-800/80 bg-emerald-950/20 p-1.5 rounded-md border border-emerald-900/40">
                                <p className="text-[9px] font-mono text-emerald-400 font-semibold mb-0.5">
                                  ✓ Dekripsi Berhasil (Kunci Client):
                                </p>
                                <p className="font-mono text-[10px] text-emerald-300 break-all leading-normal">
                                  {log.decryptedSample}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {log.dataSample ? (
                        <button
                          onClick={() => {
                            if (showDecryptedId === log.id) {
                              setShowDecryptedId(null);
                            } else {
                              setShowDecryptedId(log.id);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-mono font-medium transition-all ${
                            showDecryptedId === log.id 
                            ? 'bg-rose-950/30 text-rose-300 border-rose-800' 
                            : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                          }`}
                        >
                          {showDecryptedId === log.id ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Sembunyikan
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              Dekripsi E2E
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-600 italic">No Crypto Payloads</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
