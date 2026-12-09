import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reservasi Ruangan · Gereja Paroki St. Yohanes Rasul",
  description: "Pesan ruangan gereja tanpa akun dan lacak status reservasi Anda.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
