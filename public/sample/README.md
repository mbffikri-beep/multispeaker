# Voice Sample MP3 Files

Letakkan file audio `.mp3` untuk setiap karakter suara di dalam folder ini (`public/sample/`).
Halaman **Data Suara** akan memutar file-file ini secara langsung tanpa memanggil Gemini API (hemat token).

## Daftar Nama File yang Dibutuhkan (30 Karakter)

- **Tutor**: `Bodi.mp3`, `Lumi.mp3`, `Sola.mp3`
- **Commercial Voiceover**: `Koda.mp3`, `Nika.mp3`, `Tavi.mp3`
- **Instructional**: `Kira.mp3`, `Ludo.mp3`, `Mako.mp3`
- **Podcast**: `Brio.mp3`, `Jori.mp3`, `Rami.mp3`
- **Storyteller**: `Enzo.mp3`, `Riko.mp3`, `Sami.mp3`
- **Digital Assistant**: `Gero.mp3`, `Neno.mp3`, `Olin.mp3`
- **Call Center**: `Daro.mp3`, `Fola.mp3`, `Hali.mp3`
- **Concierge**: `Arlo.mp3`, `Cleo.mp3`, `Finn.mp3`
- **Tech Support**: `Enya.mp3`, `Jett.mp3`, `Knox.mp3`
- **Professional**: `Cruz.mp3`, `Elio.mp3`, `Tova.mp3`

## Generate Otomatis (Opsional)

Jika kuota Gemini API tersedia, Anda dapat men-generate file yang belum ada dengan perintah:

```bash
npm run generate:samples
```

Script otomatis melewati file `.mp3` yang sudah ada agar tidak menghabiskan token dua kali.
