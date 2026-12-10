import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PESAN RUANGAN · Gereja Paroki St. Yohanes Rasul",
  description: "Pesan ruangan gereja dan lacak status pesanan Anda.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
