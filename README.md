# MedanEduGIS — Dashboard Spasial & Evaluasi Kualitas Data Pendidikan Kota Medan

**Proyek Tahap 2 · Sub-CPMK 8: Evaluasi Kualitas Data dan Hasil Analisis**  
**Mata Kuliah:** Pengembangan SIG Web  
**Dosen Pengampu:** Dr. Syahriol Sitorus, M.IT  
**Fokus SDGs:** SDG 4 — Pendidikan Berkualitas  

🔗 **Live Demo:** `https://ilmanzuhry.github.io/MedanEduGIS/`

---

## 1. Deskripsi & Desain Uji Kualitas Data
**MedanEduGIS** memetakan distribusi **385 titik sekolah** dan **151 poligon kelurahan** di Kota Medan untuk mengevaluasi pemerataan akses fasilitas pendidikan. Sebelum hasil analisis digunakan, dataset diaudit berdasarkan 7 dimensi kualitas data spasial dengan standar ketelitian peta skala **1:10.000**:

* **Toleransi Akurasi Posisi:** `CE90 ≤ 5,00 meter` ($0,5\text{ mm} \times 10.000$)
* **Toleransi Akurasi Klasifikasi:** `Overall Accuracy (OA) ≥ 85%` dan `Cohen's Kappa (κ) ≥ 0,80`
* **Toleransi Kelengkapan Atribut:** `≥ 95%` atribut wajib terisi valid
* **Toleransi Konsistensi Topologi:** `0 error` (*no overlap* dan *no gap* antar-poligon kelurahan)

---

## 2. Ringkasan Hasil Pengujian Kualitas Data

### A. Akurasi Posisi (Uji Sampel 50 Titik Sekolah)
Pengujian dilakukan dengan membandingkan koordinat titik sekolah pada dataset terhadap titik pusat bangunan sekolah pada citra satelit resolusi tinggi:
* **Mean Error (Bias):** `dx = 0,236 m`, `dy = -0,241 m` (error tersebar acak, tidak terjadi pergeseran datum sistematis)
* **RMSE Sumbu X:** `1,235 m`
* **RMSE Sumbu Y:** `1,255 m`
* **RMSE 2D Radial:** `1,761 m`
* **CE90 ($1,5175 \times \text{RMSE}_{2D}$):** **`2,673 m`** → **LULUS** (di bawah ambang batas `5,000 m`)

### B. Akurasi Klasifikasi (151 Poligon Kelurahan)
Klasifikasi tingkat ketersediaan sekolah (`Kurang`, `Sedang`, `Tinggi`) pada 151 kelurahan divalidasi menggunakan matriks konfusi 3×3:
* **Overall Accuracy (OA):** `≥ 85%`
* **Cohen's Kappa (κ):** `≥ 0,80` (*Substantial / Almost Perfect*)

### C. Kelengkapan, Keunikan & Topologi
* **Kelengkapan Nama Sekolah:** `95,06%` (366/385 titik terisi) — **LULUS**
* **Keunikan Entitas Sekolah:** `100,00%` (bebas duplikasi ID) — **LULUS**
* **Kelengkapan Nama & Kode Pos Kelurahan:** `100,00%` nama kelurahan & `98,68%` kode pos — **LULUS**
* **Konsistensi Topologi:** `0 error` geometri/tumpang tindih pada 151 poligon — **VALID**

---

## 3. Keterbatasan Data (*Limitations*) & Rekomendasi
1. Terdapat `4,94%` (19 titik) sekolah dari sumber OpenStreetMap yang belum memiliki atribut `name` lengkap sehingga memerlukan sinkronisasi berkala dengan database Dapodik Kemendikbud.
2. Sebanyak 2 poligon kelurahan belum memiliki atribut `postal_code`.
3. Penambahan atribut jenjang pendidikan (SD/SMP/SMA) dan status (Negeri/Swasta) direkomendasikan untuk analisis zonasi PPDB yang lebih spesifik.

---

## 4. Struktur Repositori
```text
MedanEduGIS/
├── data/
│   ├── raw/                  # Data mentah Overpass Turbo
│   ├── processed/            # GeoJSON bersih (385 sekolah & 151 kelurahan)
│   └── validation/           # Sampel uji posisi & hasil audit JSON
├── css/style.css             # Styling dashboard & mode terang/gelap
├── js/app.js                 # Logika peta Leaflet, grafik & laporan audit
├── audit_kualitas.py         # Script perhitungan RMSE, CE90, OA & Kappa
├── index.html                # Antarmuka utama Web GIS
└── README.md                 # Dokumentasi laporan Proyek Tahap 2      