import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Key, 
  Plus, 
  Lock, 
  Unlock, 
  Copy, 
  Check, 
  Trash2, 
  Sparkles, 
  FileText,
  AlertCircle
} from 'lucide-react';
import { EncryptionKey } from '../types';
import { generateKeyAlias, encryptText, decryptText } from '../utils/crypto';

interface E2EEncryptionProps {
  keys: EncryptionKey[];
  activeKeyId: string;
  onAddKey: (key: EncryptionKey) => void;
  onActivateKey: (id: string) => void;
  onDeleteKey: (id: string) => void;
  addNotification: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function E2EEncryption({
  keys,
  activeKeyId,
  onAddKey,
  onActivateKey,
  onDeleteKey,
  addNotification
}: E2EEncryptionProps) {
  const [newAlias, setNewAlias] = useState('');
  const [newPassphrase, setNewPassphrase] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual Sandbox states
  const [sandboxPlain, setSandboxPlain] = useState('Data_Sangat_Rahasia_ID38_BCA_Rp150jt');
  const [sandboxCipher, setSandboxCipher] = useState('');
  const [isEncryptingSbox, setIsEncryptingSbox] = useState(false);

  const [sandboxEncryptedInput, setSandboxEncryptedInput] = useState('');
  const [sandboxDecryptedOutput, setSandboxDecryptedOutput] = useState('');
  const [isDecryptingSbox, setIsDecryptingSbox] = useState(false);

  const [copiedText, setCopiedText] = useState(false);

  const activeKeyObj = keys.find(k => k.id === activeKeyId);

  // Generate a random keystore passphrase
  const handleAutoGeneratePassphrase = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+';
    let pass = '';
    for (let i = 24; i > 0; i--) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassphrase(pass);
    if (!newAlias) {
      setNewAlias(`KEY-OTOMATIS-${Math.floor(Math.random() * 900 + 100)}`);
    }
    addNotification('Sandi Terbuat Otomatis', 'Passphrase acak berkekuatan tinggi (24 karakter) berhasil dibentuk.', 'info');
  };

  // Submit new key
  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlias.trim() || !newPassphrase.trim()) {
      alert('Isi Alias Kunci dan Passphrase sandi!');
      return;
    }

    const newKey: EncryptionKey = {
      id: `KEY-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      alias: newAlias,
      algorithm: 'AES-GCM-256 (WebCrypto)',
      createdAt: new Date().toISOString(),
      isDefault: false,
      value: newPassphrase
    };

    onAddKey(newKey);
    setNewAlias('');
    setNewPassphrase('');
    setShowAddForm(false);
    addNotification('Kunci E2E Ditambahkan', `Alias Kunci "${newKey.alias}" terdaftar dalam Browser Keystore Anda.`, 'success');
  };

  // Run Manual Sandbox Encryption
  const handleSandboxEncrypt = async () => {
    if (!activeKeyObj) {
      addNotification('Kunci Tidak Dipilih', 'Pilih atau aktifkan salah satu kunci di atas terlebih dahulu.', 'error');
      return;
    }

    setIsEncryptingSbox(true);
    try {
      const encrypted = await encryptText(sandboxPlain, activeKeyObj.value);
      setSandboxCipher(encrypted);
      // Automatically pipe to the input of decryption sandbox to make testing seamless
      setSandboxEncryptedInput(encrypted);
      addNotification('Data Terenkripsi', 'Plaintext berhasil dikonversi menjadi ciphertext AES-GCM.', 'success');
    } catch (err: any) {
      addNotification('Enkripsi Gagal', err.message, 'error');
    } finally {
      setIsEncryptingSbox(false);
    }
  };

  // Run Manual Sandbox Decryption
  const handleSandboxDecrypt = async () => {
    if (!activeKeyObj) {
      addNotification('Kunci Tidak Dipilih', 'Pilih atau aktifkan salah satu kunci di atas terlebih dahulu.', 'error');
      return;
    }

    setIsDecryptingSbox(true);
    try {
      const decrypted = await decryptText(sandboxEncryptedInput, activeKeyObj.value);
      setSandboxDecryptedOutput(decrypted);
      if (decrypted.startsWith('[DECRYPT-FAILED:')) {
        addNotification('Dekripsi Gagal', 'Sandi kunci aktif tidak sesuai dengan salt/IV berkas tersandi b64.', 'error');
      } else {
        addNotification('Data Terpecahkan', 'Ciphertext berhasil didekripsi menjadi plaintext asli menggunakan browser key.', 'success');
      }
    } catch (err: any) {
      addNotification('Dekripsi Gagal', err.message, 'error');
    } finally {
      setIsDecryptingSbox(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
    addNotification('Salin Berhasil', 'Ciphertext berhasil disalin ke papan klip Anda.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5.5 h-5.5 text-indigo-400" />
            E2E Keystore & Kriptografi Sandbox
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Portal otorisasi dan manajemen kunci enkripsi simetris. Kunci disimpan 100% lokal pada level memori browser.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? 'Tutup Form Kunci' : 'Buat Kunci Baru'}
        </button>
      </div>

      {/* Form: Add New Key */}
      {showAddForm && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 animate-slide-up">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Key className="w-4.5 h-4.5 text-indigo-400" />
            Konfigurasi Kunci Enkripsi AES-GCM
          </h3>

          <form onSubmit={handleCreateKey} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-medium font-sans">Alias Kunci (Pengenal)</label>
              <input
                type="text"
                placeholder="Misal: KUNCI-SENSITIF-DEPT-KEUANGAN"
                value={newAlias}
                onChange={(e) => setNewAlias(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-medium font-sans">Passphrase Rahasia (Symmetric Key)</label>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="Masukkan sandi rahasia Anda"
                  value={newPassphrase}
                  onChange={(e) => setNewPassphrase(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600"
                  required
                />
                <button
                  type="button"
                  onClick={handleAutoGeneratePassphrase}
                  className="px-3 py-2 bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-400 border border-indigo-900/50 rounded-xl text-xs font-mono font-medium transition-colors"
                  title="Generate otomatis sandi aman"
                >
                  Acak
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="flex-1 px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 border border-slate-800 text-xs font-semibold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-indigo-600/10"
              >
                Simpan Kunci
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Keystore Manager Grid layout & Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Keystore Table list */}
        <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-indigo-400" />
            Lokal Browser Keystore (AES-GCM-256)
          </h3>
          <p className="text-xs text-slate-400">
            Daftar kunci aktif yang tersimpan dalam environment memory browser Anda. Aktifkan kunci yang sesuai untuk mengobral alur otomatis.
          </p>

          <div className="overflow-x-auto border border-slate-800/80 rounded-xl bg-slate-950">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 font-mono bg-slate-900/40">
                  <th className="py-3 px-4">Nama / Alias Kunci</th>
                  <th className="py-3 px-4">Kekuatan Algoritma</th>
                  <th className="py-3 px-4">Status Otorisasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-slate-800">
                {keys.map((key) => {
                  const isActive = key.id === activeKeyId;
                  return (
                    <tr key={key.id} className={`hover:bg-slate-900/30 transition-colors ${isActive ? 'bg-indigo-950/10' : ''}`}>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-300">
                        <div className="flex items-center gap-2">
                          <span className={`${isActive ? 'text-amber-400' : 'text-slate-500'}`}>
                            🔑
                          </span>
                          <div>
                            <p>{key.alias}</p>
                            <p className="text-[9px] text-slate-500 font-mono font-light mt-0.5">TERDAFTAR: {key.createdAt.slice(11, 19)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400 text-[11px]">
                        {key.algorithm}
                      </td>
                      <td className="py-3.5 px-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-950/70 text-emerald-400 border border-emerald-900/60 font-mono">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            KUNCI AKTIF
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-950 text-slate-500 border border-slate-800/80 font-mono">
                            OFFLINE
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2.5">
                          {!isActive && (
                            <button
                              onClick={() => {
                                onActivateKey(key.id);
                                addNotification('Kunci Diaktifkan', `Kunci kriptografis "${key.alias}" dipilih sebagai kunci enkripsi utama.`, 'info');
                              }}
                              className="px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-lg text-[10px] font-mono transition-all"
                            >
                              Aktifkan
                            </button>
                          )}
                          
                          <button
                            onClick={() => {
                              if (isActive && keys.length > 1) {
                                alert('Kunci aktif tidak boleh dihapus begitu saja! Aktifkan kunci lain terlebih dahulu.');
                                return;
                              }
                              if (confirm(`Apakah Anda yakin menghapus kunci "${key.alias}"? Seluruh dekripsi logs mendatang dengan kunci ini akan gagal.`)) {
                                onDeleteKey(key.id);
                                addNotification('Kunci Dihapus', `Kunci "${key.alias}" telah dibuang dari registry.`, 'warning');
                              }
                            }}
                            className="p-1 px-2 hover:bg-rose-950/30 text-slate-500 hover:text-rose-400 border border-transparent hover:border-rose-900/40 rounded-lg transition-colors"
                            title="Hapus Kunci"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Informative Security Panel */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
              <h4 className="font-bold text-white text-xs uppercase tracking-tight">Kedaulatan Kunci Data</h4>
            </div>
            
            <p className="text-xs text-slate-400 leading-normal">
              Dalam skema <strong>E2E (End-to-End Encryption)</strong>, kami menggunakan standardisasi <strong>Web Crypto API</strong> yang berjalan secara sandboxed.
            </p>

            <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
              <li>Kunci tidak pernah melintasi server</li>
              <li>Spreadsheet hanyalah ledger tersandi</li>
              <li>Peretas database tidak dapat membaca data</li>
              <li>Ideal untuk rahasia CVV & Rekening</li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-800/60 mt-4 flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
            <span className="text-[10px] text-slate-400 font-mono font-medium">
              Keamanan Terverifikasi Browser
            </span>
          </div>
        </div>
      </div>

      {/* Manual Encryption & Decryption Live Sandbox */}
      <div className="bg-slate-900/20 border border-slate-800 p-5 rounded-2xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-400" />
            Live Sandbox Kriptografi (Uji Coba Handshake Enkripsi)
          </h3>
          <p className="text-xs text-slate-400">
            Tuliskan kata rahasia di bawah dan perhatikan bagaimana browser Anda melakukan kalkulasi salt, IV, kemudian melakukan enkripsi dan decrypt secara instan tanpa bantuan eksternal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Encryption Zone */}
          <div className="space-y-3 bg-slate-950 p-4 border border-slate-800/80 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1">
                <Lock className="w-4.5 h-4.5 text-amber-500" />
                Sisi 1: Browser Encryptor
              </span>
              <span className="text-[9px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded">
                INPUT: Plaintext
              </span>
            </div>

            <textarea
              value={sandboxPlain}
              onChange={(e) => setSandboxPlain(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 font-mono focus:ring-0 resize-none h-24"
              placeholder="Masukkan teks sensitif..."
            />

            <button
              onClick={handleSandboxEncrypt}
              disabled={isEncryptingSbox}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              Hitung AES-GCM-256 (Enkripsi)
            </button>

            {sandboxCipher && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-amber-400">
                    Hasil Ciphertext Terenkripsi:
                  </span>
                  <button
                    onClick={() => copyToClipboard(sandboxCipher)}
                    className="text-[10px] font-mono text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    Salin
                  </button>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 max-h-16 overflow-y-auto">
                  <p className="font-mono text-[10px] text-slate-400 select-all break-all">
                    {sandboxCipher}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Decryption Zone */}
          <div className="space-y-3 bg-slate-950 p-4 border border-slate-800/80 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1">
                <Unlock className="w-4.5 h-4.5 text-emerald-500" />
                Sisi 2: Browser Decryptor
              </span>
              <span className="text-[9px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded">
                INPUT: Ciphertext B64 (Mulai dengan &quot;e2e:&quot;)
              </span>
            </div>

            <textarea
              value={sandboxEncryptedInput}
              onChange={(e) => setSandboxEncryptedInput(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 font-mono focus:ring-0 resize-none h-24"
              placeholder="Paste ciphertext e2e di sini..."
            />

            <button
              onClick={handleSandboxDecrypt}
              disabled={isDecryptingSbox}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2"
            >
              <Unlock className="w-3.5 h-3.5" />
              Dekripsi Data dengan Kunci Aktif
            </button>

            {sandboxDecryptedOutput && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <span className="text-[10px] font-mono font-bold text-emerald-400">
                  Hasil Teks Plaintext Asli:
                </span>
                <div className={`${
                  sandboxDecryptedOutput.includes('[DECRYPT-FAILED:') 
                  ? 'bg-rose-950/20 border-rose-900/60 text-rose-300'
                  : 'bg-emerald-950/20 border-emerald-950/50 text-emerald-300'
                } p-2.5 rounded-lg border max-h-16 overflow-y-auto`}>
                  <p className="font-mono text-xs break-all leading-relaxed">
                    {sandboxDecryptedOutput}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
