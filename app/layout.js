import "./globals.css";
import AppShell from "../components/AppShell";

export const metadata = {
  title: "AbsenFisik | Absensi Pelatihan Fisik",
  description: "Sistem absensi, evaluasi, dan rekap kehadiran siswa pelatihan fisik",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
