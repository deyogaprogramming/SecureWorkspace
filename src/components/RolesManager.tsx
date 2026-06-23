import React from 'react';
import { 
  Users, 
  ShieldCheck, 
  ShieldAlert, 
  UserPlus, 
  Lock, 
  Check, 
  X, 
  Mail, 
  Info,
  Layers,
  Sparkles
} from 'lucide-react';
import { AppUser, UserRole } from '../types';

interface RolesManagerProps {
  users: AppUser[];
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onAddUser: (user: AppUser) => void;
  addNotification: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function RolesManager({
  users,
  activeRole,
  onRoleChange,
  onAddUser,
  addNotification
}: RolesManagerProps) {
  
  const handleImpersonatorRole = (role: UserRole) => {
    onRoleChange(role);
    addNotification('Peran Beralih', `Sekarang Anda bertindak sebagai "${role}" dengan ketersediaan fitur menyesuaikan.`, 'success');
  };

  // Permission specs matrices
  const permissions = [
    { name: 'Melihat Dasbor & Analytics', viewer: true, editor: true, admin: true },
    { name: 'Mengenkripsi & Dekripsi Manual (Sandbox)', viewer: true, editor: true, admin: true },
    { name: 'Memicu Alur / Menjalankan Workflow', viewer: false, editor: true, admin: true },
    { name: 'Membuat Alur Kerja Baru', viewer: false, editor: true, admin: true },
    { name: 'Membatalkan / Menghapus Alur Kerja', viewer: false, editor: false, admin: true },
    { name: 'Manajemen Keystore & Rotasi Kunci E2E', viewer: false, editor: false, admin: true },
    { name: 'Mengelola Pengguna & Pembagian Peran (RBAC)', viewer: false, editor: false, admin: true },
  ];

  return (
    <div className="space-y-6">
      {/* Visual top */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 p-5 border border-slate-800 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5.5 h-5.5 text-indigo-400" />
            Manajemen Peran Pengguna (RBAC Portal)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Konfigurasikan batas kendali operasional, status akses, dan hak aksesibilitas untuk seluruh tim bisnis Anda.
          </p>
        </div>

        {/* Dynamic selector to change role for test */}
        <div className="bg-slate-950 p-3 border border-slate-800 rounded-xl flex items-center gap-3">
          <span className="text-xs text-slate-400 font-medium">Uji Peran Anda:</span>
          <div className="flex gap-1.5">
            {(['Data Viewer', 'Workflow Editor', 'Super Admin'] as UserRole[]).map((r) => {
              const belongs = r === activeRole;
              return (
                <button
                  key={r}
                  onClick={() => handleImpersonatorRole(r)}
                  className={`px-3 py-1 text-[10px] font-mono font-bold rounded-lg transition-all ${
                    belongs
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-md'
                    : 'bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  {r.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid: Matrix Permissions Comparison & User List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* User Card Registry */}
        <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Direktori Anggota Aktif ({users.length} pengguna)
            </h3>
            <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-950 px-2 py-0.5 border border-slate-800 rounded">
              Lokal DB Team
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map((user) => {
              const isCurrentUser = user.role === activeRole;
              return (
                <div 
                  key={user.id} 
                  className={`bg-slate-950 p-4 border rounded-2xl transition-all relative overflow-hidden flex gap-3 ${
                    isCurrentUser 
                    ? 'border-indigo-600/80 bg-indigo-950/5' 
                    : 'border-slate-805 border-slate-800/80 hover:border-slate-800'
                  }`}
                >
                  {/* Subtle active role highlighting */}
                  {isCurrentUser && (
                    <div className="absolute right-0 top-0 bg-indigo-600 text-white font-mono text-[9px] px-2.5 py-0.5 rounded-bl-xl font-bold uppercase tracking-wider">
                      Aktif Anda
                    </div>
                  )}

                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/10 to-indigo-500/30 border border-indigo-500/20 text-indigo-400 font-bold font-sans text-sm flex items-center justify-center self-start flex-shrink-0">
                    {user.avatar ? (
                      <img src={user.avatar} className="w-full h-full rounded-xl object-cover" referrerPolicy="no-referrer" alt={user.name} />
                    ) : (
                      user.name.split(' ').map(n=>n[0]).join('')
                    )}
                  </div>

                  {/* Details info */}
                  <div className="space-y-1 py-0.5 min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-200 truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 font-mono flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-600" />
                      {user.email}
                    </p>
                    <div className="flex items-center justify-between pt-1.5 gap-2">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold ${
                        user.role === 'Super Admin' 
                        ? 'bg-rose-950/40 text-rose-400 border border-rose-900/50' 
                        : user.role === 'Workflow Editor'
                        ? 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}>
                        {user.role}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        {user.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Matrix Comparison sidebar */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-400" />
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">Matriks Otorisasi RBAC</h4>
          </div>
          
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
            Rincian matriks kapabilitas setiap level jabatan pengguna. Platform memberlakukan validasi keamanan strict sesuai perannya:
          </p>

          <div className="divide-y divide-slate-800/80 font-sans text-xs pt-1">
            {permissions.map((perm, index) => (
              <div key={index} className="py-2.5 flex justify-between items-center bg-slate-950/20 px-2 rounded hover:bg-slate-950/40 transition-colors">
                <span className="text-slate-350 text-[11px] font-medium leading-normal">{perm.name}</span>
                <div className="flex gap-2.5 font-mono text-[9px] font-bold">
                  {/* Status lights */}
                  <span className="flex items-center gap-0.5" title="Data Viewer">
                    {perm.viewer ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 bg-emerald-950/30 rounded p-0.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-rose-500 bg-rose-950/30 rounded p-0.5" />
                    )}
                  </span>
                  <span className="flex items-center gap-0.5" title="Workflow Editor">
                    {perm.editor ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 bg-emerald-950/30 rounded p-0.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-rose-500 bg-rose-950/30 rounded p-0.5" />
                    )}
                  </span>
                  <span className="flex items-center gap-0.5" title="Super Admin">
                    {perm.admin ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 bg-emerald-950/30 rounded p-0.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-rose-500 bg-rose-950/30 rounded p-0.5" />
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[10px] text-slate-500 flex items-start gap-1.5">
            <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
            <span>Sistem menggunakan standar validasi RBAC Client-Side guna memotong resiko bypass di level UI.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
