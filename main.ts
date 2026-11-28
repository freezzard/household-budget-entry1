// Penyerahan entri "Hearth & Ledger" untuk lomba situs anggaran rumah tangga terbaik.
// Program ini tidak menggambar situsnya; situsnya adalah berkas statis di app/ yang
// dibuka peramban apa adanya. Tugas program ini adalah mengantar situs itu ke
// folder keluaran: menyalin app/ dan screenshots/, menghitung ringkasan isi app/
// sebagai bahan catat, lalu menulis dossier.json memakai pustaka vendored bawaan
// kit supaya berkas ringkasan yang dibaca juri sama persis dengan yang ditulis
// salinan pustaka milik penilai.
//
// Di luar kontainer penilai, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync as salinPohon, existsSync as jalurAda, mkdirSync as buatFolder, readdirSync as daftarIsi, readFileSync as bacaBerkas, statSync as statJalur, writeFileSync as tulisBerkas } from 'node:fs';
import { join as gabungJalur } from 'node:path';
import { fileURLToPath as jalurDariUrl } from 'node:url';
import { buildDossier as susunDossier } from './vendor/makefun-frontend.ts';

// Batas yang sama dengan yang dipakai penilai saat membangun ulang dossier:
// teks sumber dibatasi 160 KiB, tangkapan layar paling banyak 4 berkas dan
// 256 KiB per berkas, dan app/ paling banyak 993 entri serta 16 MiB.
const BATAS_SUSUNAN = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const NAMA_DOSSIER = 'dossier.json';
const POLA_AWAL_SIDIK = 2166136261;
const POLA_GANDA_SIDIK = 16777619;
const LABEL_TANPA_EKSTENSI = '(tanpa ekstensi)';

interface CatatanBerkas {
  jalurRelatif: string;
  ukuranByte: number;
  sidikHex: string;
}

interface RingkasanPohon {
  daftar: CatatanBerkas[];
  jumlahBerkas: number;
  jumlahFolder: number;
  totalByte: number;
  berkasTerbesar: string;
  ukuranTerbesar: number;
  sidikGabungan: string;
}

interface KelompokEkstensi {
  ekstensi: string;
  jumlahBerkas: number;
  totalByte: number;
}

// Sidik FNV-1a 32-bit atas isi sebuah berkas: cukup untuk bahan catat supaya
// dua kali jalan program ini atas isi yang sama selalu melaporkan sidik yang
// sama, tanpa perlu memuat pustaka tambahan apa pun.
function hitungSidik(isiBerkas: Buffer, sidikAwal: number): number {
  let sidikBerjalan = sidikAwal;
  for (const nilaiByte of isiBerkas) {
    sidikBerjalan = Math.imul(sidikBerjalan ^ nilaiByte, POLA_GANDA_SIDIK) >>> 0;
  }
  const sidikAkhir = sidikBerjalan >>> 0;
  return sidikAkhir;
}

function sidikKeHex(nilaiSidik: number): string {
  const teksHex = (nilaiSidik >>> 0).toString(16).padStart(8, '0');
  return teksHex;
}

function ekstensiDariNama(namaBerkas: string): string {
  const posisiTitik = namaBerkas.lastIndexOf('.');
  const punyaEkstensi = posisiTitik > 0;
  const ekstensiMentah = punyaEkstensi ? namaBerkas.slice(posisiTitik + 1).toLowerCase() : LABEL_TANPA_EKSTENSI;
  return ekstensiMentah;
}

// Menelusuri satu folder secara rekursif dengan urutan nama yang terurut,
// mengumpulkan catatan tiap berkas reguler yang ditemukan di dalamnya.
function telusuriFolder(jalurFolder: string, awalanRelatif: string, tampungan: CatatanBerkas[]): number {
  const namaDiurutkan = daftarIsi(jalurFolder).sort();
  let hitungFolder = 0;
  for (const namaEntri of namaDiurutkan) {
    const jalurEntri = gabungJalur(jalurFolder, namaEntri);
    const relatifEntri = awalanRelatif === '' ? namaEntri : awalanRelatif + '/' + namaEntri;
    const statEntri = statJalur(jalurEntri);
    if (statEntri.isDirectory()) {
      hitungFolder = hitungFolder + 1 + telusuriFolder(jalurEntri, relatifEntri, tampungan);
    }
    if (statEntri.isFile()) {
      try { const isiEntri = bacaBerkas(jalurEntri);
        const catatanEntri: CatatanBerkas = {
          jalurRelatif: relatifEntri,
          ukuranByte: isiEntri.length,
          sidikHex: sidikKeHex(hitungSidik(isiEntri, POLA_AWAL_SIDIK)),
        };
        tampungan.push(catatanEntri);
      } catch (galatBaca) {
        const catatanGagal: CatatanBerkas = { jalurRelatif: relatifEntri, ukuranByte: statEntri.size, sidikHex: 'tak-terbaca' };
        tampungan.push(catatanGagal);
        console.error('berkas tak terbaca saat menelusuri: ' + relatifEntri + ' (' + String(galatBaca) + ')');
      }
    }
  }
  const jumlahFolder = hitungFolder;
  return jumlahFolder;
}

function kelompokkanPerEkstensi(daftar: CatatanBerkas[]): KelompokEkstensi[] {
  const petaKelompok = new Map<string, KelompokEkstensi>();
  for (const catatan of daftar) {
    const namaBerkas = catatan.jalurRelatif.split('/').pop() ?? catatan.jalurRelatif;
    const kunciEkstensi = ekstensiDariNama(namaBerkas);
    const kelompokLama = petaKelompok.get(kunciEkstensi);
    const kelompokBaru: KelompokEkstensi = {
      ekstensi: kunciEkstensi,
      jumlahBerkas: (kelompokLama?.jumlahBerkas ?? 0) + 1,
      totalByte: (kelompokLama?.totalByte ?? 0) + catatan.ukuranByte,
    };
    petaKelompok.set(kunciEkstensi, kelompokBaru);
  }
  const daftarKelompok = [...petaKelompok.values()].sort((satu, dua) => dua.totalByte - satu.totalByte);
  return daftarKelompok;
}

function rangkumPohon(jalurAkar: string): RingkasanPohon {
  const daftarTerkumpul: CatatanBerkas[] = [];
  const jumlahFolder = telusuriFolder(jalurAkar, '', daftarTerkumpul);
  let totalByte = 0;
  let sidikGabungan = POLA_AWAL_SIDIK;
  let berkasTerbesar = '(belum ada berkas)';
  let ukuranTerbesar = 0;
  for (const catatan of daftarTerkumpul) {
    totalByte = totalByte + catatan.ukuranByte;
    sidikGabungan = hitungSidik(Buffer.from(catatan.jalurRelatif + ':' + catatan.sidikHex, 'utf8'), sidikGabungan);
    if (catatan.ukuranByte > ukuranTerbesar) {
      berkasTerbesar = catatan.jalurRelatif;
      ukuranTerbesar = catatan.ukuranByte;
    }
  }
  const ringkasan: RingkasanPohon = {
    daftar: daftarTerkumpul,
    jumlahBerkas: daftarTerkumpul.length,
    jumlahFolder: jumlahFolder,
    totalByte: totalByte,
    berkasTerbesar: berkasTerbesar,
    ukuranTerbesar: ukuranTerbesar,
    sidikGabungan: sidikKeHex(sidikGabungan),
  };
  return ringkasan;
}

function antarSitusKeKeluaran(akarRepo: string, folderKeluaran: string): void {
  buatFolder(folderKeluaran, { recursive: true });
  const jalurAppSumber = gabungJalur(akarRepo, 'app');
  const jalurAppTujuan = gabungJalur(folderKeluaran, 'app');
  salinPohon(jalurAppSumber, jalurAppTujuan, { recursive: true });
  const jalurTangkapanTujuan = gabungJalur(folderKeluaran, 'screenshots');
  buatFolder(jalurTangkapanTujuan, { recursive: true });
  const jalurTangkapanSumber = gabungJalur(akarRepo, 'screenshots');
  const tangkapanTersedia = jalurAda(jalurTangkapanSumber);
  if (tangkapanTersedia) salinPohon(jalurTangkapanSumber, jalurTangkapanTujuan, { recursive: true });
}

function cetakRingkasan(labelSisi: string, ringkasan: RingkasanPohon): void {
  console.log(labelSisi + ': ' + ringkasan.jumlahBerkas + ' berkas dalam ' + ringkasan.jumlahFolder + ' folder, ' + ringkasan.totalByte + ' byte, sidik gabungan ' + ringkasan.sidikGabungan);
  console.log(labelSisi + ': berkas terbesar ' + ringkasan.berkasTerbesar + ' (' + ringkasan.ukuranTerbesar + ' byte)');
  for (const catatan of ringkasan.daftar) {
    console.log('  ' + catatan.jalurRelatif + ' — ' + catatan.ukuranByte + ' byte — sidik ' + catatan.sidikHex);
  }
  const kelompok = kelompokkanPerEkstensi(ringkasan.daftar);
  for (const barisKelompok of kelompok) {
    console.log('  ekstensi ' + barisKelompok.ekstensi + ': ' + barisKelompok.jumlahBerkas + ' berkas, ' + barisKelompok.totalByte + ' byte');
  }
}

function jalankanPenyerahan(): void {
  const akarRepo = jalurDariUrl(new URL('.', import.meta.url));
  const folderKeluaran = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  antarSitusKeKeluaran(akarRepo, folderKeluaran);
  const ringkasanApp = rangkumPohon(gabungJalur(folderKeluaran, 'app'));
  const ringkasanTangkapan = rangkumPohon(gabungJalur(folderKeluaran, 'screenshots'));
  cetakRingkasan('app tersalin', ringkasanApp);
  cetakRingkasan('tangkapan layar tersalin', ringkasanTangkapan);
  const isiDossier = susunDossier(folderKeluaran, BATAS_SUSUNAN);
  const jalurDossier = gabungJalur(folderKeluaran, NAMA_DOSSIER);
  tulisBerkas(jalurDossier, isiDossier);
  console.log('dossier tertulis: ' + jalurDossier + ' (' + Buffer.byteLength(isiDossier) + ' byte)');
}

jalankanPenyerahan();
