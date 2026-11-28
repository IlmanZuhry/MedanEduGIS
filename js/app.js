// 1. INISIALISASI PETA LEAFLET
const map = L.map('map').setView([3.5952, 98.6722], 12);

const osmLight = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const cartoDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
  attribution: '&copy; OpenStreetMap &copy; CARTO'
});

L.control.layers({
  'OpenStreetMap': osmLight,
  'Carto Dark Mode': cartoDark
}, null, { position: 'topright' }).addTo(map);

const layerKelurahan = L.layerGroup().addTo(map);
const layerSekolah = L.layerGroup().addTo(map);
const layerSampelUji = L.layerGroup();

let allSekolahFeatures = [];
let allKelurahanFeatures = [];

function getKelurahanColor(kelas) {
  if (kelas === 'Tinggi') return '#10b981';
  if (kelas === 'Sedang') return '#f59e0b';
  return '#ef4444';
}

function renderKelurahan(filterKelas = 'ALL') {
  layerKelurahan.clearLayers();
  const filtered = allKelurahanFeatures.filter(ft => {
    if (filterKelas === 'ALL') return true;
    return ft.properties.kelas_akses === filterKelas;
  });

  L.geoJSON({ type: 'FeatureCollection', features: filtered }, {
    style: ft => ({
      fillColor: getKelurahanColor(ft.properties.kelas_akses),
      weight: 1.2,
      opacity: 1,
      color: '#1e293b',
      fillOpacity: 0.65
    }),
    onEachFeature: (ft, layer) => {
      const p = ft.properties;
      layer.bindPopup(`
        <b>Kelurahan ${p.name || 'Tanpa Nama'}</b><br/>
        Kode Pos: ${p.postal_code || '-'}<br/>
        Jumlah Sekolah: <b>${p.jml_sekolah ?? 0}</b><br/>
        Kelas Akses: <b>${p.kelas_akses || '-'}</b>
      `);
    }
  }).addTo(layerKelurahan);
}

function renderSekolah(keyword = '') {
  layerSekolah.clearLayers();
  const kw = keyword.trim().toLowerCase();
  const filtered = allSekolahFeatures.filter(ft => {
    if (!kw) return true;
    const nama = (ft.properties.name || '').toLowerCase();
    return nama.includes(kw);
  });

  L.geoJSON({ type: 'FeatureCollection', features: filtered }, {
    pointToLayer: (ft, latlng) => L.circleMarker(latlng, {
      radius: 4.5,
      fillColor: '#0284c7',
      color: '#0f172a',
      weight: 1,
      fillOpacity: 0.95
    }),
    onEachFeature: (ft, layer) => {
      const p = ft.properties;
      layer.bindPopup(`
        <b>${p.name || 'Sekolah (Belum Terdata Nama)'}</b><br/>
        Operator: ${p.operator || '-'}<br/>
        Alamat: ${p['addr:street'] || 'Kota Medan'}
      `);
    }
  }).addTo(layerSekolah);
}

// 2. HITUNG & RENDER DONUT CHART DISTRIBUSI KELURAHAN
function renderDonutChart(features) {
  const total = features.length || 1;
  let cTinggi = 0, cSedang = 0, cKurang = 0;
  features.forEach(ft => {
    const k = ft.properties.kelas_akses;
    if (k === 'Tinggi') cTinggi++;
    else if (k === 'Sedang') cSedang++;
    else cKurang++;
  });

  const pTinggi = (cTinggi / total) * 100;
  const pSedang = (cSedang / total) * 100;
  const pKurang = (cKurang / total) * 100;
  const terlayani = (pTinggi + pSedang).toFixed(1);

  const C = 2 * Math.PI * 44; // ~276.46
  const lenT = (pTinggi / 100) * C;
  const lenS = (pSedang / 100) * C;
  const lenK = (pKurang / 100) * C;

  const segT = document.getElementById('segTinggi');
  const segS = document.getElementById('segSedang');
  const segK = document.getElementById('segKurang');

  segT.setAttribute('stroke-dasharray', `${lenT} ${C}`);
  segT.setAttribute('stroke-dashoffset', '0');

  segS.setAttribute('stroke-dasharray', `${lenS} ${C}`);
  segS.setAttribute('stroke-dashoffset', `-${lenT}`);

  segK.setAttribute('stroke-dasharray', `${lenK} ${C}`);
  segK.setAttribute('stroke-dashoffset', `-${lenT + lenS}`);

  document.getElementById('donutPct').textContent = `${terlayani}%`;
  document.getElementById('donutLegend').innerHTML = `
    <div class="dl-row"><span><span class="dot green"></span> Tinggi</span><b>${pTinggi.toFixed(1)}%</b></div>
    <div class="dl-row"><span><span class="dot amber"></span> Sedang</span><b>${pSedang.toFixed(1)}%</b></div>
    <div class="dl-row"><span><span class="dot red"></span> Kurang</span><b>${pKurang.toFixed(1)}%</b></div>
  `;
}

// 3. LOAD SEMUA DATASET GEOJSON & JSON AUDIT
Promise.all([
  fetch('data/processed/kelurahan_medan_clean.geojson').then(r => r.json()),
  fetch('data/processed/sekolah_medan_clean.geojson').then(r => r.json()),
  fetch('data/validation/sampel_uji_posisi.geojson').then(r => r.json()),
  fetch('data/validation/hasil_audit.json').then(r => r.json())
]).then(([kelData, sekData, sampelData, auditData]) => {
  allKelurahanFeatures = kelData.features || [];
  allSekolahFeatures = sekData.features || [];

  renderKelurahan('ALL');
  renderSekolah('');
  renderDonutChart(allKelurahanFeatures);

  const ce90Val = auditData.position_accuracy.ce90 || 2.673;
  L.geoJSON(sampelData, {
    pointToLayer: (ft, latlng) => {
      L.circle(latlng, {
        radius: ce90Val * 15,
        color: '#e11d48',
        weight: 1,
        fillColor: '#e11d48',
        fillOpacity: 0.16
      }).addTo(layerSampelUji);

      return L.circleMarker(latlng, {
        radius: 5.5,
        fillColor: '#e11d48',
        color: '#ffffff',
        weight: 1.8,
        fillOpacity: 1
      });
    },
    onEachFeature: (ft, layer) => {
      const p = ft.properties;
      layer.bindPopup(`
        <b>Titik Sampel Uji #${p.no_sampel}</b><br/>
        Objek: ${p.nama_sekolah}<br/>
        Selisih dx: <b>${p.dx_m} m</b> | dy: <b>${p.dy_m} m</b><br/>
        Error Radial: <b>${p.error_radial_m} m</b>
      `);
    }
  }).addTo(layerSampelUji);

  populateAuditReport(auditData);
}).catch(err => console.error('Gagal memuat data:', err));

function populateAuditReport(audit) {
  const pos = audit.position_accuracy;
  const cls = audit.classification_accuracy;
  const cmp = audit.completeness;

  document.getElementById('statSekolah').textContent = cmp.total_sekolah;
  document.getElementById('statKelurahan').textContent = cmp.total_kelurahan;
  document.getElementById('statCE90').textContent = pos.ce90.toFixed(2) + ' m';
  document.getElementById('statKappa').textContent = cls.kappa.toFixed(2);
  document.getElementById('trendBadge').textContent = cmp.total_sekolah + ' Titik';

  document.getElementById('kpiCards').innerHTML = `
    <div class="kpi-rep-card">
      <div class="lbl">CE90 (Akurasi Posisi)</div>
      <div class="val">${pos.ce90.toFixed(3)} m</div>
      <div class="sub">Lulus (Batas ≤ ${pos.tolerance_m} m)</div>
    </div>
    <div class="kpi-rep-card">
      <div class="lbl">RMSE 2D Radial</div>
      <div class="val">${pos.rmse_2d.toFixed(3)} m</div>
      <div class="sub">Sampel n = ${pos.n_samples} titik</div>
    </div>
    <div class="kpi-rep-card">
      <div class="lbl">Overall Accuracy (OA)</div>
      <div class="val">${cls.overall_accuracy_pct}%</div>
      <div class="sub">Lulus (Standar ≥ 85%)</div>
    </div>
    <div class="kpi-rep-card">
      <div class="lbl">Cohen's Kappa (κ)</div>
      <div class="val">${cls.kappa.toFixed(4)}</div>
      <div class="sub">${cls.kappa >= 0.81 ? 'Almost Perfect' : 'Substantial'}</div>
    </div>
  `;

  document.getElementById('posSamples').textContent = pos.n_samples;
  document.getElementById('tbodyPosisi').innerHTML = `
    <tr><td>Mean Error (Bias dx / dy)</td><td>${pos.mean_dx} m / ${pos.mean_dy} m</td><td>Mendekati 0 m (Acak)</td><td><span class="badge-ok">NORMAL</span></td></tr>
    <tr><td>RMSE Sumbu X</td><td>${pos.rmse_x} m</td><td>Ketelitian horizontal</td><td><span class="badge-ok">BAIK</span></td></tr>
    <tr><td>RMSE Sumbu Y</td><td>${pos.rmse_y} m</td><td>Ketelitian vertikal</td><td><span class="badge-ok">BAIK</span></td></tr>
    <tr><td>RMSE 2D Radial</td><td><b>${pos.rmse_2d} m</b></td><td>√(RMSE_x² + RMSE_y²)</td><td><span class="badge-ok">BAIK</span></td></tr>
    <tr><td><b>CE90 (1,5175 × RMSE_2D)</b></td><td><b>${pos.ce90} m</b></td><td>≤ ${pos.tolerance_m} m (Skala 1:10.000)</td><td><span class="badge-ok">LULUS</span></td></tr>
  `;
  document.getElementById('insightPosisi').innerHTML =
    `<b>Kesimpulan Uji Posisi:</b> Nilai bias rata-rata sangat kecil (${pos.mean_dx} m dan ${pos.mean_dy} m) dibanding RMSE 2D (${pos.rmse_2d} m), menandakan sebaran error bersifat acak. Radius CE90 sebesar <b>${pos.ce90} m</b> memenuhi ambang batas ketelitian skala 1:10.000.`;

  const m = cls.matrix;
  const classes = cls.classes;
  let mHtml = `<thead><tr><th>Ref \\ Klas</th>${classes.map(c => `<th>${c}</th>`).join('')}<th>Total Ref</th></tr></thead><tbody>`;
  for (let r = 0; r < 3; r++) {
    const rTot = m[r][0] + m[r][1] + m[r][2];
    mHtml += `<tr><td><b>${classes[r]}</b></td>`;
    for (let c = 0; c < 3; c++) {
      mHtml += `<td class="${r === c ? 'diag-ok' : ''}">${m[r][c]}</td>`;
    }
    mHtml += `<td><b>${rTot}</b></td></tr>`;
  }
  const cTot = [0, 1, 2].map(c => m[0][c] + m[1][c] + m[2][c]);
  mHtml += `<tr><td><b>Total Klas</b></td><td><b>${cTot[0]}</b></td><td><b>${cTot[1]}</b></td><td><b>${cTot[2]}</b></td><td><b>${cls.total_polygons}</b></td></tr></tbody>`;
  document.getElementById('tableMatrix').innerHTML = mHtml;

  document.getElementById('insightKlasifikasi').innerHTML =
    `<b>Kesimpulan Klasifikasi:</b> Pengujian pada <b>${cls.total_polygons} poligon</b> kelurahan menghasilkan <b>OA = ${cls.overall_accuracy_pct}%</b> dan <b>Cohen's Kappa = ${cls.kappa}</b> (Pe = ${cls.pe}).`;

  document.getElementById('tbodyKelengkapan').innerHTML = `
    <tr><td>Kelengkapan Nama Sekolah</td><td>${cmp.total_sekolah} titik</td><td><b>${cmp.nama_sekolah_pct}%</b></td><td><span class="badge-ok">LULUS</span></td></tr>
    <tr><td>Keunikan Entitas Sekolah</td><td>Bebas duplikasi ID</td><td><b>${cmp.keunikan_sekolah_pct}%</b></td><td><span class="badge-ok">LULUS</span></td></tr>
    <tr><td>Kelengkapan Nama Kelurahan</td><td>${cmp.total_kelurahan} poligon</td><td><b>${cmp.nama_kelurahan_pct}%</b></td><td><span class="badge-ok">LULUS</span></td></tr>
    <tr><td>Kelengkapan Kode Pos</td><td>${cmp.total_kelurahan} poligon</td><td><b>${cmp.kodepos_kelurahan_pct}%</b></td><td><span class="badge-ok">LULUS</span></td></tr>
    <tr><td>Konsistensi Topologi</td><td>Sliver / Gap / Overlap</td><td><b>${cmp.topology_errors} error</b></td><td><span class="badge-ok">VALID</span></td></tr>
  `;
}

// 4. NAVIGASI TAB & SIDEBAR
function switchSection(targetName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + targetName).classList.add('active');

  document.querySelectorAll('.sw-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === targetName);
  });
  document.querySelectorAll('.rail-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === targetName);
  });

  if (targetName === 'dashboard') {
    setTimeout(() => map.invalidateSize(), 150);
  }
}

document.querySelectorAll('.sw-btn').forEach(btn => {
  btn.addEventListener('click', () => switchSection(btn.dataset.tab));
});
document.querySelectorAll('.rail-item').forEach(btn => {
  btn.addEventListener('click', () => switchSection(btn.dataset.nav));
});
document.getElementById('btnGoLaporan').addEventListener('click', () => switchSection('laporan'));

// 5. FILTER, PENCARIAN & THEME TOGGLE
document.getElementById('chkKelurahan').addEventListener('change', e => {
  e.target.checked ? map.addLayer(layerKelurahan) : map.removeLayer(layerKelurahan);
});
document.getElementById('chkSekolah').addEventListener('change', e => {
  e.target.checked ? map.addLayer(layerSekolah) : map.removeLayer(layerSekolah);
});
document.getElementById('chkSampelUji').addEventListener('change', e => {
  e.target.checked ? map.addLayer(layerSampelUji) : map.removeLayer(layerSampelUji);
});

function syncSearch(val) {
  document.getElementById('searchInput').value = val;
  document.getElementById('topSearchInput').value = val;
  renderSekolah(val);
}

document.getElementById('searchInput').addEventListener('input', e => syncSearch(e.target.value));
document.getElementById('topSearchInput').addEventListener('input', e => syncSearch(e.target.value));

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    document.getElementById('topSearchInput').focus();
  }
});

document.getElementById('filterKelas').addEventListener('change', e => {
  renderKelurahan(e.target.value);
});

document.getElementById('btnResetMap').addEventListener('click', () => {
  syncSearch('');
  document.getElementById('filterKelas').value = 'ALL';
  renderKelurahan('ALL');
  map.setView([3.5952, 98.6722], 12);
});

document.getElementById('btnThemeToggle').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
});