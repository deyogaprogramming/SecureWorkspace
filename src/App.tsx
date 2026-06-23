import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Key, 
  Layers, 
  Lock, 
  ShieldCheck, 
  Users, 
  LogOut, 
  CheckCircle, 
  Activity, 
  Globe, 
  Database,
  Terminal,
  Cpu,
  RefreshCw,
  HelpCircle,
  ExternalLink,
  Sparkles,
  Inbox
} from 'lucide-react';

import { AppUser, Workflow, WorkflowLog, EncryptionKey, PerformanceStats, InstantNotification, UserRole } from './types';
import Dashboard from './components/Dashboard';
import WorkflowBuilder from './components/WorkflowBuilder';
import E2EEncryption from './components/E2EEncryption';
import RolesManager from './components/RolesManager';
import NotificationPanel from './components/NotificationPanel';

import { initAuth, googleSignIn, logout } from './utils/firebaseAuth';
import { encryptText, decryptText } from './utils/crypto';
import { appendRowToSpreadsheet } from './utils/googleApis';

// Pre-fill initial mock database
const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: 'WF-KEUANGAN-90',
    name: 'Sinkronisasi Dana Kasir Terenkripsi',
    spreadsheetId: 'mock-spreadsheet-101',
    spreadsheetName: 'Simulasi_Sheets_Keuangan_Lokal',
    sheetName: 'Workflow_Data_Automated',
    triggerType: 'on_new_row',
    actionType: 'encrypt_and_sync',
    status: 'Active',
    lastRun: 'Hari Ini, ' + new Date().toLocaleTimeString('id-ID', { hour12: false }),
    rowsProcessed: 14,
    encryptedColumns: ['ID Transaksi (E2E Encrypted)', 'Nomor Rahasia (E2E Encrypted)'],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'WF-AUDIT-LIST',
    name: 'Audit Log Rahasia Lisensi',
    spreadsheetId: 'mock-spreadsheet-102',
    spreadsheetName: 'Audit_Lisensi_Produksi',
    sheetName: 'Workflow_Data_Automated',
    triggerType: 'on_new_row',
    actionType: 'encrypt_and_sync',
    status: 'Active',
    lastRun: '1 Hari Lalu',
    rowsProcessed: 8,
    encryptedColumns: ['ID Transaksi (E2E Encrypted)', 'Nomor Rahasia (E2E Encrypted)'],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const INITIAL_KEYS: EncryptionKey[] = [
  {
    id: 'KEY-WORKSPACE-UTAMA',
    alias: 'KUNCI-SANDI-WORKSPACE-UTAMA',
    algorithm: 'AES-GCM-256 (WebCrypto)',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    isDefault: true,
    value: 'rahasia-bismillah-lancar-keuangan-2026'
  }
];

const INITIAL_USERS: AppUser[] = [
  {
    id: 'US-01',
    name: 'DeYoga Frame',
    email: 'deyogaframe@gmail.com',
    role: 'Super Admin',
    status: 'Active'
  },
  {
    id: 'US-02',
    name: 'Budi Santoso',
    email: 'budi.santoso@co-corp.net',
    role: 'Workflow Editor',
    status: 'Active'
  },
  {
    id: 'US-03',
    name: 'Siti Rahma',
    email: 'siti.rahma@analytics.id',
    role: 'Data Viewer',
    status: 'Active'
  }
];

const INITIAL_PERFORMANCE: PerformanceStats[] = [
  { date: '2026-05-22', runs: 12, success: 12, failed: 0, avgTimeMs: 68 },
  { date: '2026-05-23', runs: 15, success: 15, failed: 0, avgTimeMs: 72 },
  { date: '2026-05-24', runs: 10, success: 9, failed: 1, avgTimeMs: 85 },
  { date: '2026-05-25', runs: 18, success: 18, failed: 0, avgTimeMs: 65 },
  { date: '2026-05-26', runs: 24, success: 23, failed: 1, avgTimeMs: 78 },
  { date: '2026-05-27', runs: 30, success: 30, failed: 0, avgTimeMs: 70 },
  { date: '2026-05-28', runs: 35, success: 35, failed: 0, avgTimeMs: 66 }
];

export default function App() {
  // Navigation & Toggle Panels
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workflows' | 'e2e' | 'rbac'>('dashboard');
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  // Authentication State
  const [googleUser, setGoogleUser] = useState<any | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  // Application Data States
  const [activeRole, setActiveRole] = useState<UserRole>('Super Admin');
  const [workflows, setWorkflows] = useState<Workflow[]>(INITIAL_WORKFLOWS);
  const [keys, setKeys] = useState<EncryptionKey[]>(INITIAL_KEYS);
  const [activeKeyId, setActiveKeyId] = useState<string>('KEY-WORKSPACE-UTAMA');
  const [users, setUsers] = useState<AppUser[]>(INITIAL_USERS);
  const [stats, setStats] = useState<PerformanceStats[]>(INITIAL_PERFORMANCE);
  const [notifications, setNotifications] = useState<InstantNotification[]>([
    {
      id: 'NOTIF-INIT',
      timestamp: new Date().toISOString(),
      title: 'Selamat Datang di Platform Otomatisasi',
      message: 'Sistem siap dioperasikan. Hasilkan Kunci E2E untuk mengaktifkan proteksi kriptografi kolom.',
      type: 'success',
      read: false
    }
  ]);
  const [logs, setLogs] = useState<WorkflowLog[]>([]);

  // Sound Notification Flag (fallback simple logger chime)
  const triggerAudioChime = () => {
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, context.currentTime); // D5
      osc.frequency.setValueAtTime(880, context.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + 0.5);
    } catch (e) {
      // AudioContext bypass for silent setups
    }
  };

  // Helper: Adds instant visible in-app notification
  const addNotification = (
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info'
  ) => {
    const newNotif: InstantNotification = {
      id: `NOTIF-${Date.now()}`,
      timestamp: new Date().toISOString(),
      title,
      message,
      type,
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
    triggerAudioChime();
  };

  // 1. Initialize Firebase Auth State Listener
  useEffect(() => {
    const unsub = initAuth(
      (user, cachedToken) => {
        setGoogleUser(user);
        setAccessToken(cachedToken);
        setNeedsAuth(false);
        addNotification(
          'Google Workspace Terkoneksi',
          `Berhasil terhubung dengan Google Account: ${user.email}. Perangkat Spreadsheet & Drive diaktifkan.`,
          'success'
        );
        // Sync our local current user state with Google User details
        setUsers(prev => {
          const index = prev.findIndex(u => u.email === user.email);
          if (index !== -1) {
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              name: user.displayName || 'DeYoga Frame',
              avatar: user.photoURL || undefined
            };
            return updated;
          } else {
            return [
              {
                id: `US-${Date.now()}`,
                name: user.displayName || 'DeYoga Frame',
                email: user.email!,
                role: 'Super Admin', // Owner of oauth credentials defaults to Super Admin
                status: 'Active',
                avatar: user.photoURL || undefined
              },
              ...prev
            ];
          }
        });
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  // 2. Pre-populate initial dummy logs to look rich
  useEffect(() => {
    const activeKeyVal = keys.find(k => k.id === activeKeyId)?.value || '';
    const populateInitialLogs = async () => {
      try {
        const dummy1Plain = 'Plaintext: ID=TXN-77341, Secret-Pass=CVV-994-AUDIT-E';
        const dummy1Encrypted = await encryptText('TXN-77341 | CVV-994-AUDIT-E', activeKeyVal);
        
        const dummy2Plain = 'Plaintext: ID=TXN-90234, Secret-Pass=CVV-122-VOID-A';
        const dummy2Encrypted = await encryptText('TXN-90234 | CVV-122-VOID-A', activeKeyVal);

        const initialLogs: WorkflowLog[] = [
          {
            id: 'LOG-01',
            timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
            workflowId: 'WF-KEUANGAN-90',
            workflowName: 'Sinkronisasi Dana Kasir Terenkripsi',
            status: 'Success',
            message: 'Konversi data kolom terlaksana. Baris di-push ke Google Sheet.',
            payloadSize: 94,
            dataSample: dummy1Encrypted,
            decryptedSample: dummy1Plain
          },
          {
            id: 'LOG-02',
            timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            workflowId: 'WF-AUDIT-LIST',
            workflowName: 'Audit Log Rahasia Lisensi',
            status: 'Success',
            message: 'Baris baru berhasil didaur tanpa gangguan. Ledger tersinkronisasi.',
            payloadSize: 94,
            dataSample: dummy2Encrypted,
            decryptedSample: dummy2Plain
          }
        ];
        setLogs(initialLogs);
      } catch (e) {
        console.error('Error pre-encrypting initial logs:', e);
      }
    };
    
    if (activeKeyVal) {
      populateInitialLogs();
    }
  }, [activeKeyId, keys]);

  // Login handler
  const handleGoogleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setAccessToken(result.accessToken);
        setGoogleUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err: any) {
      console.error(err);
      addNotification('Koneksi Gagal', 'Otorisasi pop-up ditolak oleh browser atau dibatalkan oleh user.', 'error');
    }
  };

  // Sign out handler
  const handleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    addNotification('Google Workspace Terputus', 'Sesi login Google telah diakhiri. Platform kembali ke Sandbox lokal.', 'warning');
  };

  // Active Key selection value
  const activeKeyObj = keys.find(k => k.id === activeKeyId);
  const activeKeyVal = activeKeyObj ? activeKeyObj.value : '';

  // Trigger Action / Run Manual Workflow Execution
  const handleRunWorkflowManual = async (workflowId: string, customRowData: any) => {
    // 1. Identify workflow
    const wf = workflows.find(w => w.id === workflowId);
    if (!wf) return;

    // 2. Validate RBAC access
    if (activeRole === 'Data Viewer') {
      addNotification('Akses Terbatas', 'Peran Viewer tidak memiliki izin menjalankan workflows otomatisasi.', 'warning');
      return;
    }

    // 3. Perform cryptographic E2E encryption before sending
    let processedTxnId = customRowData.txnId;
    let processedSecretNum = customRowData.secretNum;

    try {
      if (wf.encryptedColumns.includes('ID Transaksi (E2E Encrypted)')) {
        processedTxnId = await encryptText(customRowData.txnId, activeKeyVal);
      }
      if (wf.encryptedColumns.includes('Nomor Rahasia (E2E Encrypted)')) {
        processedSecretNum = await encryptText(customRowData.secretNum, activeKeyVal);
      }

      const timestampNow = new Date().toISOString();

      // 4. API Request or simulated push
      if (accessToken && wf.spreadsheetId !== 'mock-spreadsheet-101' && wf.spreadsheetId !== 'mock-spreadsheet-102') {
        const rowPayload = [
          new Date().toLocaleString('id-ID'), // Timestamp
          processedTxnId,                    // ID Transaksi (maybe encrypted)
          customRowData.category,            // Kategori
          processedSecretNum,                // Nomor Rahasia (maybe encrypted)
          customRowData.operator,            // Petugas
          'OK_AUTOMATED_E2E'                 // Status Integrasi
        ];

        // Append line directly to user's selected sheet
        await appendRowToSpreadsheet(accessToken, wf.spreadsheetId, wf.sheetName, rowPayload);
        addNotification(
          'Berhasil Menyalin ke Sheets',
          `Satu baris data terekam secara live ke Spreadsheet Google Drive Anda: "${wf.spreadsheetName}".`,
          'success'
        );
      } else {
        // Fallback simulated database push
        addNotification(
          'Simulasi Sandbox Berhasil',
          `[SIMULASI] Baris berhasil dialirkan ke tab "${wf.sheetName}" dari "${wf.spreadsheetName}".`,
          'success'
        );
      }

      // 5. Update application logs & statistics
      const payloadSizeEstimate = processedTxnId.length + processedSecretNum.length + 50;
      const plainSample = `Plaintext: ID=${customRowData.txnId}, Secret-Pass=${customRowData.secretNum}`;
      
      const newLog: WorkflowLog = {
        id: `LOG-${Date.now()}`,
        timestamp: timestampNow,
        workflowId: wf.id,
        workflowName: wf.name,
        status: 'Success',
        message: `Satu baris data tereksekusi oleh ${customRowData.operator} pada tab "${wf.sheetName}".`,
        payloadSize: payloadSizeEstimate,
        dataSample: processedSecretNum || processedTxnId, // Encrypted sample text
        decryptedSample: plainSample
      };

      setLogs(prev => [newLog, ...prev]);

      // Update successes statistics graph for today
      setStats(prev => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        if (lastIndex >= 0) {
          updated[lastIndex] = {
            ...updated[lastIndex],
            runs: updated[lastIndex].runs + 1,
            success: updated[lastIndex].success + 1,
          };
        }
        return updated;
      });

      // Update total encrypted count inside the workflow
      setWorkflows(prev => prev.map(w => w.id === wf.id ? {
        ...w, 
        rowsProcessed: w.rowsProcessed + 1,
        lastRun: 'Baru Saja'
      } : w));

    } catch (err: any) {
      console.error('Run workflow error:', err);
      // Log failed run
      const timestampNow = new Date().toISOString();
      const newLog: WorkflowLog = {
        id: `LOG-${Date.now()}`,
        timestamp: timestampNow,
        workflowId: wf.id,
        workflowName: wf.name,
        status: 'Failed',
        message: err.message || 'Kegagalan ketika melakukan handshake ke Google Sheets API.',
        payloadSize: 0,
      };
      setLogs(prev => [newLog, ...prev]);

      // Increment stats failed runs
      setStats(prev => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        if (lastIndex >= 0) {
          updated[lastIndex] = {
            ...updated[lastIndex],
            runs: updated[lastIndex].runs + 1,
            failed: updated[lastIndex].failed + 1,
          };
        }
        return updated;
      });

      addNotification('Eksekusi Gagal', err.message || 'Gagal menyisipkan data.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Platform Upper Banner: Status connection and active info */}
      <header className="bg-slate-900 border-b border-slate-800 py-3.5 px-6 sticky top-0 z-30 bg-opacity-95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Brand Logo/Header */}
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-indigo-400 rounded-xl text-white shadow-lg shadow-indigo-600/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5 font-sans">
                SecureWorkspace 
                <span className="text-[10px] bg-indigo-950 font-mono text-indigo-400 px-1.5 py-0.2 rounded border border-indigo-900">
                  Automation v3.5
                </span>
              </h1>
              <p className="text-[10px] text-slate-500 font-mono">Securing data flows using client-side keys</p>
            </div>
          </div>

          {/* Network Integration and Profile state */}
          <div className="flex items-center gap-4">
            {/* Google Services Connection Indicator badge */}
            <div className="hidden sm:flex items-center gap-2 bg-slate-950 p-1.5 px-3 border border-slate-800 rounded-xl">
              <span className={`w-2 h-2 rounded-full ${accessToken ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
              <span className="text-[11px] font-mono text-slate-300">
                Connection: {accessToken ? 'Google Live API' : 'Sandbox Simulasi'}
              </span>
            </div>

            {/* Profile Avatar Card and Auth switcher */}
            {googleUser ? (
              <div className="flex items-center gap-2.5 bg-slate-950 border border-slate-800/80 p-1.5 pr-3 rounded-xl">
                <img 
                  src={googleUser.photoURL || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100'} 
                  className="w-7 h-7 rounded-lg object-cover border border-slate-800"
                  referrerPolicy="no-referrer"
                  alt="Profile"
                />
                <div className="text-left hidden md:block">
                  <p className="text-xs font-bold text-slate-200 line-clamp-1">{googleUser.displayName || 'DeYoga Frame'}</p>
                  <p className="text-[9px] font-mono text-slate-500 truncate max-w-[120px]">{googleUser.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1 text-slate-500 hover:text-rose-400 rounded-md transition-colors"
                  title="Disconnect Google Auth"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleLogin}
                className="gsi-material-button text-xs py-1 px-3 self-center rounded-xl bg-white text-slate-900 font-semibold hover:bg-slate-150 transition-colors flex items-center gap-1.5 font-sans"
              >
                {/* Embedded Inline SVG Google logo */}
                <svg className="w-4 h-4" viewBox="0 0 48 48" style={{ display: 'block' }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span className="hidden sm:inline">Connect Google Drive</span>
              </button>
            )}

            {/* Notification drop indicator */}
            <div className="relative">
              <button
                onClick={() => setNotifPanelOpen(!notifPanelOpen)}
                className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-900 transition-colors relative text-slate-400 hover:text-white"
                title="Notifications Channel"
              >
                <Bell className="w-4 h-4" />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-600 rounded-full animate-pulse border border-slate-950"></span>
                )}
              </button>

              {/* In App Dropdown Panel */}
              <NotificationPanel
                notifications={notifications}
                onMarkAsRead={(id) => {
                  setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
                }}
                onClearAll={() => {
                  setNotifications([]);
                  setNotifPanelOpen(false);
                }}
                isOpen={notifPanelOpen}
                onClose={() => setNotifPanelOpen(false)}
              />
            </div>

          </div>

        </div>
      </header>

      {/* Main Container Content */}
      <main className="max-w-7xl w-full mx-auto px-6 py-6 flex-1 flex flex-col md:flex-row gap-6">
        
        {/* Navigation Sidebar panel */}
        <nav className="w-full md:w-64 flex flex-row md:flex-col gap-1.5 bg-slate-900/40 p-2.5 border border-slate-800/80 rounded-2xl md:self-start overflow-x-auto whitespace-nowrap scrollbar-none md:overflow-visible">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center justify-start gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'dashboard'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Activity className="w-4.5 h-4.5" />
            Dasbor Analitik
          </button>

          <button
            onClick={() => setActiveTab('workflows')}
            className={`w-full flex items-center justify-start gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'workflows'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Layers className="w-4.5 h-4.5" />
            Alur Kerja & Workspace
          </button>

          <button
            onClick={() => setActiveTab('e2e')}
            className={`w-full flex items-center justify-start gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'e2e'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Lock className="w-4.5 h-4.5" />
            E2E Keystore / Enkripsi
          </button>

          <button
            onClick={() => setActiveTab('rbac')}
            className={`w-full flex items-center justify-start gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'rbac'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            Keanggotaan & Peran
          </button>

          {/* Educational Footcard explaining encryption path */}
          <div className="hidden md:block border-t border-slate-805 border-slate-850 mt-4 pt-4 px-2 space-y-2">
            <p className="text-[10px] text-slate-500 font-mono tracking-tight uppercase">Security Standard:</p>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-2 text-[10px] text-slate-400 leading-relaxed leading-normal">
              <span className="font-semibold text-amber-500">🔒 End-To-End Safe:</span>
              <p>Prosedur ini menggunakan model enkripsi sirkuler browser lokal tepercaya. Tidak ada data yang tersebar telanjang di luar sandboxed client memory.</p>
            </div>
          </div>
        </nav>

        {/* Dynamic Inner Tab Interface Body */}
        <div className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <Dashboard
              logs={logs}
              stats={stats}
              activeRole={activeRole}
              activeKey={activeKeyVal}
              onRunWorkflow={(id) => {
                setActiveTab('workflows');
                addNotification('Mode Eksekusi', 'Silakan jalankan eksekusi data melalui panel alur kerja yang dipilih.', 'info');
              }}
              workflowsCount={workflows.length}
            />
          )}

          {activeTab === 'workflows' && (
            <WorkflowBuilder
              workflows={workflows}
              accessToken={accessToken}
              onAddWorkflow={(newWf) => setWorkflows(prev => [newWf, ...prev])}
              onDeleteWorkflow={(id) => setWorkflows(prev => prev.filter(w => w.id !== id))}
              onRunWorkflowManual={handleRunWorkflowManual}
              activeRole={activeRole}
              activeKey={activeKeyVal}
              addNotification={addNotification}
            />
          )}

          {activeTab === 'e2e' && (
            <E2EEncryption
              keys={keys}
              activeKeyId={activeKeyId}
              onAddKey={(newKey) => {
                setKeys(prev => [newKey, ...prev]);
                setActiveKeyId(newKey.id);
              }}
              onActivateKey={(id) => setActiveKeyId(id)}
              onDeleteKey={(id) => setKeys(prev => prev.filter(k => k.id !== id))}
              addNotification={addNotification}
            />
          )}

          {activeTab === 'rbac' && (
            <RolesManager
              users={users}
              activeRole={activeRole}
              onRoleChange={(newRole) => setActiveRole(newRole)}
              onAddUser={(newUser) => setUsers(prev => [newUser, ...prev])}
              addNotification={addNotification}
            />
          )}
        </div>

      </main>

      {/* Aesthetic human centric footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-4 px-6 mt-10 text-center text-xs text-slate-600 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <p>© 2026 SecureWorkspace Automation. Terenkripsi Penuh secara End-to-End.</p>
          <div className="flex gap-4 text-[11px]">
            <span className="text-emerald-500">● Live Workspace API Gateway Sinergi</span>
            <span className="text-slate-400">Standarisasi Keamanan NIST</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
