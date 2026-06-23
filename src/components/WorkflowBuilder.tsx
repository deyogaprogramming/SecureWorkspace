import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Layers, 
  Plus, 
  Trash2, 
  Database, 
  FileSpreadsheet, 
  ArrowRight, 
  ShieldAlert, 
  Check, 
  Loader2, 
  ExternalLink,
  Sparkles,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { Workflow, TriggerType, ActionType, UserRole } from '../types';
import { fetchSpreadsheetsFromDrive, createAutomationSpreadsheet, appendRowToSpreadsheet, fetchSpreadsheetRows, GoogleFile } from '../utils/googleApis';
import { encryptText } from '../utils/crypto';

interface WorkflowBuilderProps {
  workflows: Workflow[];
  accessToken: string | null;
  onAddWorkflow: (w: Workflow) => void;
  onDeleteWorkflow: (id: string) => void;
  onRunWorkflowManual: (workflowId: string, customRowData: any) => Promise<void>;
  activeRole: UserRole;
  activeKey: string;
  addNotification: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function WorkflowBuilder({
  workflows,
  accessToken,
  onAddWorkflow,
  onDeleteWorkflow,
  onRunWorkflowManual,
  activeRole,
  activeKey,
  addNotification
}: WorkflowBuilderProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRunModal, setShowRunModal] = useState<Workflow | null>(null);
  
  // Google Drive Spreadsheets
  const [googleFiles, setGoogleFiles] = useState<GoogleFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isCreatingNewSheet, setIsCreatingNewSheet] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState('');
  const [selectedSpreadsheetName, setSelectedSpreadsheetName] = useState('');
  const [sheetName, setSheetName] = useState('Workflow_Data_Automated');
  const [triggerType, setTriggerType] = useState<TriggerType>('on_new_row');
  const [actionType, setActionType] = useState<ActionType>('encrypt_and_sync');
  const [encryptedColumns, setEncryptedColumns] = useState<string[]>(['ID Transaksi (E2E Encrypted)', 'Nomor Rahasia (E2E Encrypted)']);

  // Manual run input states
  const [txnIdRaw, setTxnIdRaw] = useState('TXN-94813');
  const [category, setCategory] = useState('Layanan Finansial');
  const [secretNumRaw, setSecretNumRaw] = useState('CVV-294-PASS-X');
  const [operator, setOperator] = useState('DeYoga Frame');
  const [isRunningManual, setIsRunningManual] = useState(false);

  // Load Google Drive spreadsheets if signed in
  const loadFiles = async () => {
    if (!accessToken) return;
    setIsLoadingFiles(true);
    try {
      const files = await fetchSpreadsheetsFromDrive(accessToken);
      setGoogleFiles(files);
      if (files.length > 0 && !selectedSpreadsheetId) {
        setSelectedSpreadsheetId(files[0].id);
        setSelectedSpreadsheetName(files[0].name);
      }
    } catch (err: any) {
      addNotification('Gagal Memuat Drive', err.message || 'Sistem tidak dapat menarik berkas Google Sheets dari akun Anda.', 'error');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      loadFiles();
    }
  }, [accessToken]);

  // Handle creating a new spreadsheet precalculated template
  const handleCreateNewSpreadsheet = async () => {
    if (!accessToken) return;
    setIsCreatingNewSheet(true);
    try {
      const newSheet = await createAutomationSpreadsheet(accessToken, `E2E Workspace Automation - ${new Date().toISOString().slice(0, 10)}`);
      addNotification('Berhasil Membuat Spreadsheet', `Spreadsheet "${newSheet.name}" berhasil dibuat di Google Drive Anda.`, 'success');
      // reload files list and select it
      const files = await fetchSpreadsheetsFromDrive(accessToken);
      setGoogleFiles(files);
      setSelectedSpreadsheetId(newSheet.id);
      setSelectedSpreadsheetName(newSheet.name);
    } catch (err: any) {
      addNotification('Gagal Membuat Spreadsheet', err.message || 'Terjadi kesalahan saat memformat template baru.', 'error');
    } finally {
      setIsCreatingNewSheet(false);
    }
  };

  // Submit new workflow
  const handleCreateWorkflowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole === 'Data Viewer') {
      addNotification('Akses Ditolak', 'Peran Anda (Data Viewer) hanya memiliki hak tonton. Tidak diizinkan membuat Alur Kerja.', 'warning');
      return;
    }

    if (!name.trim()) {
      alert('Tulis nama alur kerja!');
      return;
    }

    let finalSheetId = selectedSpreadsheetId;
    let finalSheetName = selectedSpreadsheetName;

    // If simulating and no sheet selected
    if (!accessToken) {
      finalSheetId = 'mock-spreadsheet-101';
      finalSheetName = 'Simulasi_Sheets_Keuangan_Lokal';
    } else if (!finalSheetId && googleFiles.length > 0) {
      finalSheetId = googleFiles[0].id;
      finalSheetName = googleFiles[0].name;
    } else if (!finalSheetId) {
      alert('Silakan pilih salah satu Google Spreadsheet atau buat baru!');
      return;
    }

    const newWorkflow: Workflow = {
      id: `WF-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      name,
      spreadsheetId: finalSheetId,
      spreadsheetName: finalSheetName,
      sheetName,
      triggerType,
      actionType,
      status: 'Active',
      lastRun: 'Belum Pernah',
      rowsProcessed: 0,
      encryptedColumns,
      createdAt: new Date().toISOString()
    };

    onAddWorkflow(newWorkflow);
    setName('');
    setShowCreateModal(false);
    addNotification('Workflow Berhasil Ditambahkan', `Alur kerja "${name}" aktif dan mengawasi Google Sheet "${finalSheetName}".`, 'success');
  };

  // Submit manual run
  const handleExecuteManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showRunModal) return;

    if (!activeKey) {
      addNotification('Kunci E2E Tidak Tersedia', 'Anda harus menghasilkan Kunci Enkripsi E2E terlebih dahulu di tab "E2E Enkripsi" sebelum melakukan sinkronisasi aman.', 'error');
      return;
    }

    setIsRunningManual(true);
    try {
      // 1. Prepare data variables
      const dataToProcess = {
        timestamp: new Date().toLocaleString('id-ID'),
        txnId: txnIdRaw,
        category: category,
        secretNum: secretNumRaw,
        operator: operator,
        isEncrypted: 'e2e_active'
      };

      // 2. Run the automation manual trigger callback passed from App
      await onRunWorkflowManual(showRunModal.id, dataToProcess);
      
      setShowRunModal(null);
    } catch (err: any) {
      addNotification('Gagal Menjalankan', err.message || 'Sistem tidak berhasil memicu alur kerja otomatisasi.', 'error');
    } finally {
      setIsRunningManual(false);
    }
  };

  // Fill random sample values for the automation test
  const randomizeSampleData = () => {
    const randomTxn = `TXN-${Math.floor(Math.random() * 90000 + 10000)}`;
    const randomSecret = `CVV-${Math.floor(Math.random() * 900 + 100)}-KEY-${Math.floor(Math.random() * 9000 + 1000)}`;
    const categories = ['Pemasukan Kasir', 'Pembayaran Lisensi', 'Insentif Staf', 'Audit Internal', 'Dana Darurat'];
    const operators = ['DeYoga Frame', 'Budi Santoso', 'Siti Rahma', 'Ahmad Dani'];

    setTxnIdRaw(randomTxn);
    setSecretNumRaw(randomSecret);
    setCategory(categories[Math.floor(Math.random() * categories.length)]);
    setOperator(operators[Math.floor(Math.random() * operators.length)]);
    addNotification('Acak Contoh Berhasil', 'Data input diisi dengan variabel transaksi acak siap kirim.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top action section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5.5 h-5.5 text-indigo-400" />
            Manajer Alur Kerja (Workflows Node)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Hubungkan pemicu data Workspace, enkripsi sensitivitas tingkat kolom secara E2E, dan sinkronkan secara real-time.
          </p>
        </div>

        <button
          onClick={() => {
            if (activeRole === 'Data Viewer') {
              addNotification('Akses Ditolak', 'Akun dengan tingkat akses Viewer tidak diperbolehkan mengonfigurasi Alur Kerja baru.', 'warning');
            } else {
              setShowCreateModal(true);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-indigo-600/10 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Konfigurasi Alur Kerja Baru
        </button>
      </div>

      {/* Grid List of installed Workflows */}
      {workflows.length === 0 ? (
        <div className="bg-slate-900/10 border border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-4">
          <Database className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-white">Belum Ada Integrasi Aktif</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Mulailah dengan menambahkan konfigurasi alur kerja baru. Tautkan dengan Google Spreadsheet Anda untuk memulai sinkronisasi terenkripsi secara otomatis.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-mono rounded-xl transition-colors"
          >
            Mulai Konfigurasi
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflows.map((wf) => (
            <div 
              key={wf.id} 
              className={`bg-slate-900/30 border ${
                wf.status === 'Active' ? 'border-slate-800' : 'border-slate-900'
              } rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition-all group`}
            >
              {// Card Body
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900/60">
                      {wf.id}
                    </span>
                    <h3 className="text-sm font-bold text-white mt-2 group-hover:text-indigo-300 transition-colors">
                      {wf.name}
                    </h3>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium font-mono border ${
                    wf.status === 'Active' 
                    ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/50' 
                    : 'bg-slate-950 text-slate-500 border-slate-800'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${wf.status === 'Active' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
                    {wf.status === 'Active' ? 'READY' : 'NONAKTIF'}
                  </span>
                </div>

                <div className="space-y-2 bg-slate-950 p-3.5 border border-slate-800/80 rounded-xl text-xs font-sans">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Google Sheet Target:</span>
                    <span className="text-slate-300 font-medium truncate max-w-[150px]" title={wf.spreadsheetName}>
                      {wf.spreadsheetName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Aksi Otomatisasi:</span>
                    <span className="text-indigo-400 font-mono text-[10px]">
                      {wf.actionType === 'encrypt_and_sync' ? 'E2E CRYPTO ENCRYPT' : 'SYNC RECORD ONLY'}
                    </span>
                  </div>
                  <div className="flex justify-between hover:text-white transition-colors">
                    <span className="text-slate-500">Pemicu Alur:</span>
                    <span className="text-emerald-400 font-semibold text-[10px]">
                      {wf.triggerType === 'on_new_row' ? 'ON_NEW_LOG_ROW' : 'MANUAL'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Baris Terenkripsi:</span>
                    <span className="text-slate-300 text-[11px] font-mono font-medium">
                      {wf.rowsProcessed} Baris
                    </span>
                  </div>
                </div>

                {/* Kolom terenkripsi list */}
                {wf.encryptedColumns.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-medium font-mono tracking-tight uppercase">Protected Fields:</span>
                    <div className="flex flex-wrap gap-1">
                      {wf.encryptedColumns.map((col, idx) => (
                        <span key={idx} className="text-[10px] font-mono text-amber-400 bg-amber-950/30 border border-amber-900/40 px-2 py-0.5 rounded">
                          {col.split(' ')[0]} 🔒
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              }

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-800/60 mt-4">
                <button
                  onClick={() => setShowRunModal(wf)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600/15 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-semibold rounded-lg transition-all border border-emerald-500/25"
                >
                  <Play className="w-3.5 h-3.5" />
                  Jalankan Alur
                </button>

                <button
                  onClick={() => {
                    if (activeRole === 'Data Viewer') {
                      addNotification('Akses Ditolak', 'Hak akses Viewer tidak diperkenankan menghapus Alur Kerja.', 'warning');
                    } else if (confirm(`Apakah Anda yakin menghapus Alur Kerja "${wf.name}"?`)) {
                      onDeleteWorkflow(wf.id);
                      addNotification('Integrasi Dihapus', `Alur kerja "${wf.name}" telah dihentikan gawat.`, 'warning');
                    }
                  }}
                  className="p-1 px-2 hover:bg-rose-950/30 text-slate-500 hover:text-rose-400 rounded-lg border border-transparent hover:border-rose-900/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Configure New Workflow */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in text-slate-200">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              Konfigurasi Alur Kerja Workspace Baru
            </h3>
            
            <form onSubmit={handleCreateWorkflowSubmit} className="space-y-4">
              {/* Workflow Name */}
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-medium font-sans">Nama Alur Kerja Otomatisasi</label>
                <input
                  type="text"
                  placeholder="Misal: Otomatisasi Transaksi Penjualan E2E"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 transition-colors"
                  required
                />
              </div>

              {/* Connected Google Spreadsheet Selection */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs text-slate-400 font-medium font-sans">Google Spreadsheet Target</label>
                  {accessToken && (
                    <button
                      type="button"
                      onClick={loadFiles}
                      className="text-[10px] font-mono text-indigo-400 hover:underline flex items-center gap-1"
                      disabled={isLoadingFiles}
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                      Refresh List
                    </button>
                  )}
                </div>

                {accessToken ? (
                  <div className="space-y-2">
                    <select
                      value={selectedSpreadsheetId}
                      onChange={(e) => {
                        setSelectedSpreadsheetId(e.target.value);
                        const file = googleFiles.find(f => f.id === e.target.value);
                        if (file) setSelectedSpreadsheetName(file.name);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 transition-colors"
                    >
                      {googleFiles.length === 0 ? (
                        <option value="">-- Tidak ada Spreadsheet di Drive --</option>
                      ) : (
                        googleFiles.map(file => (
                          <option key={file.id} value={file.id}>{file.name}</option>
                        ))
                      )}
                    </select>

                    <div className="flex items-center justify-between">
                      <p className="text-[10px] text-slate-400">
                        Punya preferensi berkas sheet baru?
                      </p>
                      <button
                        type="button"
                        onClick={handleCreateNewSpreadsheet}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-505/10 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold rounded-lg transition-all"
                        disabled={isCreatingNewSheet}
                      >
                        {isCreatingNewSheet ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Membuat file...
                          </>
                        ) : (
                          <>
                            <FileSpreadsheet className="w-3 h-3" />
                            Buat Template Sheet Baru di Drive
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950 p-4 border border-indigo-950 text-slate-300 rounded-xl space-y-2">
                    <div className="flex gap-2 items-start text-xs">
                      <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-slate-200">Mode Simulasi Mandiri</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Anda sedang tidak terhubung degan Google Account. Alur kerja akan disimulasikan secara lokal dalam Sandbox platform dengan lancar.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sheet Tab Name inside Spreadsheet */}
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-medium">Nama Tab Lembar Ledger</label>
                <input
                  type="text"
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 transition-colors font-mono"
                  placeholder="Workflow_Data_Automated"
                />
              </div>

              {/* Grid Trigger/Action parameters */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-slate-400 font-medium">Trigger Pemicu</label>
                  <select
                    value={triggerType}
                    onChange={(e) => setTriggerType(e.target.value as TriggerType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="on_new_row">Tiap Baris Tambahan</option>
                    <option value="manual">Manual Trigger</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-400 font-medium">Pengubah (Action)</label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value as ActionType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="encrypt_and_sync">Enkripsi E2E & Sinkron</option>
                  </select>
                </div>
              </div>

              {/* Encrypted Columns Selection checkboxes */}
              <div className="space-y-2 bg-slate-950 p-3.5 border border-slate-800 rounded-xl">
                <label className="text-xs text-slate-300 font-semibold flex items-center gap-1.5">
                  Proteksi Kriptografi Kolom Sensitif
                </label>
                <p className="text-[10px] text-slate-500">
                  Data pada kolom-kolom ini akan dienkripsi dengan standar AES-GCM-256 oleh browser sebelum lepas ke Google API:
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {['ID Transaksi (E2E Encrypted)', 'Nomor Rahasia (E2E Encrypted)'].map((col) => (
                    <label key={col} className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={encryptedColumns.includes(col)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEncryptedColumns([...encryptedColumns, col]);
                          } else {
                            setEncryptedColumns(encryptedColumns.filter(c => c !== col));
                          }
                        }}
                        className="rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-0"
                      />
                      <span>{col.split(' ')[0]}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Footer buttons */}
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 border border-slate-800 text-xs font-semibold rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-indigo-600/10"
                >
                  Buat Alur Kerja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Live Execution Form */}
      {showRunModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in text-slate-200">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase">Eksekusi Langsung</span>
                <h3 className="text-base font-bold text-white mt-1">
                  Kirim Data Tepercaya ke Alur Otomatis
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Isi bidang input di bawah ini. Nilai dari kolom sensitif akan disandikan oleh browser sebelum disinkronkan ke Google Sheet &apos;{showRunModal.spreadsheetName}&apos;.
                </p>
              </div>
            </div>

            <form onSubmit={handleExecuteManual} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4 bg-slate-950 p-3.5 border border-slate-800 rounded-xl">
                {/* Field 1 (Sensitive - Encrypted) */}
                <div className="space-y-1">
                  <label className="text-[11px] text-amber-400 font-semibold font-mono flex items-center gap-1">
                    ID Transaksi 🔒 (Encrypted)
                  </label>
                  <input
                    type="text"
                    value={txnIdRaw}
                    onChange={(e) => setTxnIdRaw(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 font-mono"
                    required
                  />
                </div>

                {/* Field 2 (Sensitive - Encrypted) */}
                <div className="space-y-1">
                  <label className="text-[11px] text-amber-400 font-semibold font-mono flex items-center gap-1">
                    Nomor Rahasia 🔒 (Encrypted)
                  </label>
                  <input
                    type="text"
                    value={secretNumRaw}
                    onChange={(e) => setSecretNumRaw(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 font-mono"
                    required
                  />
                </div>

                {/* Field 3 (Public) */}
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400 font-sans">Kategori Data</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>

                {/* Field 4 (Public) */}
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400 font-sans">Penanggung Jawab / Operator</label>
                  <input
                    type="text"
                    value={operator}
                    onChange={(e) => setOperator(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Current Local Key Indicator */}
              <div className="flex items-center justify-between text-xs bg-slate-950/60 p-3 border border-slate-800 rounded-xl">
                <span className="text-slate-500">Kunci E2E Aktif:</span>
                {activeKey ? (
                  <span className="text-emerald-400 font-mono text-[10px] bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/40">
                    Symmetric Aktif ({activeKey.substring(0, 10)}...)
                  </span>
                ) : (
                  <span className="text-rose-400 font-mono text-[10px] bg-rose-950/40 px-2 py-0.5 rounded border border-rose-900/40">
                    ⚠️ Belum Dihasilkan (Sandi Kosong)
                  </span>
                )}
              </div>

              {/* Execute / Simulator Options */}
              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={randomizeSampleData}
                  className="font-mono text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 bg-indigo-950/30 px-3 py-2 rounded-xl border border-indigo-900/40"
                >
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  Acak Contoh Transaksi
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRunModal(null)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 border border-slate-800 text-xs font-semibold rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-600/10"
                    disabled={isRunningManual}
                  >
                    {isRunningManual ? (
                      <>
                        <Loader2 className="w-4.5 h-4.5 animate-spin" />
                        Mengirim...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Jalankan & Sinkron
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
