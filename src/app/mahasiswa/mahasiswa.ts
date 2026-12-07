import { AfterViewInit, Component, Renderer2 } from '@angular/core';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Footer } from '../footer/footer';
import { HttpClient } from '@angular/common/http';

declare const Tabulator: any;
declare const bootstrap: any;

@Component({
  imports: [Header, Sidebar, Footer],
  selector: 'app-mahasiswa',
  styleUrl: './mahasiswa.css',
  templateUrl: './mahasiswa.html',
})
export class Mahasiswa implements AfterViewInit {
  table1: any;

  constructor(private http: HttpClient, private renderer: Renderer2) {}

  ngAfterViewInit(): void {
    this.renderer.removeClass(document.body, 'sidebar-open');
    this.renderer.addClass(document.body, 'sidebar-collapse');

    this.bindMahasiswa();
  }

  bindMahasiswa(): void {
    this.http
      .get('https://stmikpontianak.cloud/011100862/tampilMahasiswa.php')
      .subscribe((data: any) => {
        const isMobile = window.innerWidth < 768;

        const formattedData = data.map((mhs: any) => ({
          ...mhs,
          TempatTanggalLahir: `${mhs.TempatLahir}, ${mhs.TanggalLahir}`,
        }));

        if (!this.table1) {
          this.table1 = new Tabulator('#tabulator-mahasiswa', {
            data: formattedData,
            layout: 'fitColumns',
            responsiveLayout: 'collapse',
            responsiveLayoutCollapseStartOpen: false,
            // Formats the collapsed mobile drawer identically to your old formatDetail()
            responsiveLayoutCollapseFormatter: (data: any[]) => {
              const table = document.createElement('table');
              table.className = 'table table-sm table-borderless mb-0 ms-3';
              data.forEach((col: any) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td class="fw-bold" style="width: 140px;">${col.title}</td><td>: ${col.value}</td>`;
                table.appendChild(tr);
              });
              return table;
            },
            pagination: 'local',
            paginationSize: 10,
            paginationSizeSelector: [10, 25, 50, 100],
            columns: [
              {
                formatter: 'responsiveCollapse',
                width: 40,
                minWidth: 40,
                hozAlign: 'center',
                resizable: false,
                headerSort: false,
                visible: isMobile, // Desktop hides the collapse icon, just like your old code
              },
              { title: 'NIM', field: 'NIM', responsive: 0, minWidth: 130, widthGrow: 2 },
              { title: 'Nama', field: 'Nama', responsive: 1, minWidth: isMobile ? 9999 : 150, widthGrow: 2 },
              {
                title: 'Jenis Kelamin',
                field: 'JenisKelamin',
                responsive: 2,
                minWidth: isMobile ? 9999 : 130,
                widthGrow: 1.5,
                formatter: (cell: any) => {
                  const val = (cell.getValue() || '').toLowerCase();
                  return val === 'perempuan'
                    ? `Perempuan <i class="bi bi-gender-female text-danger"></i>`
                    : `Laki-laki <i class="bi bi-gender-male text-primary"></i>`;
                },
              },
              {
                title: 'Tempat, Tgl Lahir',
                field: 'TempatTanggalLahir',
                responsive: 3,
                minWidth: isMobile ? 9999 : 170,
                widthGrow: 2,
              },
              { title: 'JP', field: 'JP', responsive: 4, minWidth: isMobile ? 9999 : 80, widthGrow: 0.6 },
              { title: 'Alamat', field: 'Alamat', responsive: 5, minWidth: isMobile ? 9999 : 180, widthGrow: 2.5 },
              { title: 'Status', field: 'StatusNikah', responsive: 6, minWidth: isMobile ? 9999 : 110, widthGrow: 1.2 },
              { title: 'Tahun Masuk', field: 'TahunMasuk', responsive: 7, minWidth: isMobile ? 9999 : 110, widthGrow: 1 },
            ],
          });
        } else {
          this.table1.replaceData(formattedData);
        }
      });
  }

  // Pencarian: cocokkan kata dengan semua kolom
  cari(kata: string): void {
    if (!this.table1) return;
    const k = kata.trim().toLowerCase();
    if (!k) {
      this.table1.clearFilter();
      return;
    }
    this.table1.setFilter((row: any) =>
      Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(k)),
    );
  }

  postRecord(): void {
    const getVal = (id: string) =>
      (document.getElementById(id) as HTMLInputElement | HTMLSelectElement)?.value?.trim() || '';

    const alamat = getVal('alamatText');
    const jenisKelamin = getVal('jenisKelaminSelect');
    const jp = getVal('jpSelect');
    const nama = getVal('namaText');
    const nim = getVal('nimText');
    const statusNikah = getVal('statusNikahSelect');
    const tahunMasuk = getVal('tahunMasukText');
    const tanggalLahir = getVal('tanggalLahirText');
    const tempatLahir = getVal('tempatLahirText');

    // VALIDASI
    if (!nim || !nama || !tempatLahir || !tanggalLahir || !alamat || !tahunMasuk) {
      alert('Semua data wajib diisi!');
      return;
    }

    const url =
      'https://stmikpontianak.cloud/011100862/tambahMahasiswa.php?' +
      'alamat=' + encodeURIComponent(alamat) +
      '&jenisKelamin=' + encodeURIComponent(jenisKelamin) +
      '&jp=' + encodeURIComponent(jp) +
      '&nama=' + encodeURIComponent(nama) +
      '&nim=' + encodeURIComponent(nim) +
      '&statusPernikahan=' + encodeURIComponent(statusNikah) +
      '&tahunMasuk=' + encodeURIComponent(tahunMasuk) +
      '&tanggalLahir=' + encodeURIComponent(tanggalLahir) +
      '&tempatLahir=' + encodeURIComponent(tempatLahir);

    this.http.get(url).subscribe((data: any) => {
      alert(data.status + ' --> ' + data.message);

      this.bindMahasiswa();

      // Bootstrap 5 native modal hide (replaces $("#tambahModal").modal("hide"))
      const modalEl = document.getElementById('tambahModal');
      if (modalEl) {
        const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInstance.hide();
      }
    });
  }
}