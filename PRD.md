# PRODUCT REQUIREMENT DOCUMENT (PRD)
## SecureWorkspace Automation (Otomatisasi Google Workspace Aman & Real-Time)

---

### 1. RINGKASAN EKSEKUTIF (EXECUTIVE SUMMARY)
**SecureWorkspace Automation** adalah platform otomatisasi alur kerja (workflow) real-time yang menjembatani operasional bisnis harian dengan ekosistem Google Workspace (khususnya Google Sheets & Google Drive) dengan jaminan keamanan mutakhir. Platform ini mengintegrasikan **Kriptografi End-to-End (E2E) AES-GCM-256** secara lokal di tingkat penjelajah (client-side browser), memastikan data transaksi sensitif disandikan sepenuhnya sebelum ditransfer melalui Google API. 

Aplikasi ini ditujukan untuk industri dengan standar kepatuhan data tinggi (seperti FinTech, kesehatan, dan audit operasional) yang memerlukan efisiensi otomatisasi Google Sheets tanpa mengorbankan kerahasiaan informasi pengguna.

---

### 2. VISI DAN TUJUAN UTAMA
* **Otomatisasi Real-Time**: Mentransfer, menyelaraskan, dan mendaur aliran data ke ledger Google Spreadsheet secara instan.
* **Kedaulatan Data Mutlak (E2E Encryption)**: Melindungi rahasia (seperti nomor kartu, sandi, nominal transaksi) dengan enkripsi lokal sehingga server perantara maupun Google tidak dapat membaca data mentah tanpa kunci rahasia browser.
* **Akuntabilitas & Kolaborasi (RBAC)**: Mengendalikan wewenang staf operasional berdasarkan matriks peran yang fleksibel dan aman.
* **Efisiensi Terukur**: Menyediakan visualisasi metrik performa secara instan untuk melacak efisiensi integrasi.

---

### 3. PROFIL PENGGUNA & PERAN (PERSONA & RBAC MATRIKS)
Sistem menerapkan **Role-Based Access Control (RBAC)** di tingkat client-side guna menghindari manipulasi UI ilegal:

| Peran (Role) | Hak Akses Utama | Batasan Kendali |
| :--- | :--- | :--- |
| **Super Admin** | Kontrol penuh, manajemen alur kerja, pengelolaan keys, rotasi sandi, pengelolaan anggota tim. | Tidak ada. |
| **Workflow Editor**| Membuat alur kerja baru, memicu otomatisasi (trigger) manual, melakukan enkripsi/dekripsi sandbox. | Tidak diperbolehkan menghapus alur kerja atau mengelola daftar kunci/keystore utama. |
| **Data Viewer** | Memantau dasbor analitik visual, melakukan enkripsi/dekripsi uji coba di sandbox. | Tidak diperbolehkan mengubah konfigurasi alur kerja, menghapus data, atau memicu integrasi. |

---

### 4. DETAIL KEBUTUHAN FITUR (FUNCTIONAL REQUIREMENTS)

#### **F.01 - Integrasi Google Workspace Terotorisasi**
* **Deskripsi**: Sistem mengautentikasi pengguna secara aman menggunakan **Google OAuth 2.0** yang dijembatani oleh Firebase Auth.
* **Fungsi Utama**:
  * Mengajukan izin lingkup (*scopes*) spesifik (`spreadsheets` dan `drive.file`).
  * Menggunakan token akses yang diperoleh secara dinamis untuk memproses data langsung ke Google Drive pengguna.
  * Mendukung mode **Simulasi Sandbox Lokal** jika akun Google belum dihubungkan, untuk memastikan kelancaran uji coba platform.

#### **F.02 - Manajer Alur Kerja (Workflows Node)**
* **Deskripsi**: Pengguna dapat mengonfigurasi pemicu aliran data ke Google Sheets target.
* **Fungsi Utama**:
  * Pemilihan target Google Spreadsheet secara dinamis langsung dari akun Google Drive terhubung.
  * Pembuatan dokumen Spreadsheet berformat otomasi baru secara instan melalui sistem API sekali klik.
  * Menetapkan jenis kolom mana saja yang wajib dilindungi kriptografi (seperti *ID Transaksi* dan *Nomor Rahasia*).
  * Menjalankan pemicu manual untuk mengirim data transaksi baru ke ledger Google Sheet secara instan.

#### **F.03 - Dasbor Analitik & Real-Time Performance Monitor**
* **Deskripsi**: Menyediakan visualisasi interaktif performa eksekusi harian.
* **Fungsi Utama**:
  * Grafik volume eksekusi (sukses vs gagal) interaktif 7 hari terakhir yang digambar mulus menggunakan SVG dinamis.
  * Kartu Indikator Kinerja Utama (KPI): Total Eksekusi, Rasio Keberhasilan (Success Rate), Status Keamanan Enkripsi, dan Alur Kerja Terpasang.
  * Riwayat Log Audit Real-Time komprehensif yang menampilkan timestamp, payload size, dan visual contoh ciphertext tersandi.

#### **F.04 - Kriptografi Sandbox & Lokal Keystore (E2E)**
* **Deskripsi**: Lingkungan simulasi interaktif bagi staf kepatuhan untuk menguji kekuatan enkripsi AES-GCM-256.
* **Fungsi Utama**:
  * Penyimpanan passpharse simetris aman secara lokal di memori sandboxed browser.
  * Input teks plaintext bebas, kalkulasi IV & salt acak otomatis, menghasilkan ciphertext berkode `e2e:`.
  * Decoder dekripsi manual dengan kunci aktif untuk mendemonstrasikan proses pemecahan sandi tepercaya.

#### **F.05 - Notifikasi Instan**
* **Deskripsi**: Pemberitahuan interaktif jika terjadi kegagalan integrasi atau keberhasilan alur kerja.
* **Fungsi Utama**:
  * Saluran notifikasi instan berupa panel melayang dengan warna status dinamis (info, sukses, peringatan, error).
  * Integrasi **Audio Chime** (umpan balik suara harmonis) ketika transaksi atau perubahan status berhasil dieksekusi.

---

### 5. KEBUTUHAN NON-FUNGSIONAL (NON-FUNCTIONAL REQUIREMENTS)
* **Keamanan Transparansi**: Kunci dekripsi disimpan sepenuhnya di sisi browser (client-side) dan tidak pernah dikirim ke backend server mana pun untuk mencegah kebocoran data terpusat (*zero-knowledge architecture*).
* **Kompatibilitas Responsif**: Antarmuka berbasis desktop-first precision yang adaptif diakses dari perangkat mobile menggunakan kerangka kerja utilitas Tailwind CSS.
* **Kinerja Cepat**: Rata-rata waktu respon enkripsi lokal di bawah 5 milidetik dengan overhead paket data kurang dari 150 byte.

---

### 6. RENCANA PENGEMBANGAN TEKNOLOGI (TECH STACK REFERENCE)
* **Frontend Framework**: React 19 dengan Vite & TypeScript (Type-Safe).
* **Pustaka Animasi & Transisi**: Motion (Framer Motion).
* **Sistem Keamanan**: Web Crypto API (SubtleCrypto bawaan modern browser).
* **Layanan Cloud Ingress & Auth**: Firebase Auth + Google Identity Platform.
* **Antarmuka Desain**: Tailwind CSS v4, Lucide-React Icons.
