import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Урок — пространство преподавателя",
  description: "Расписание, ученики и оплата занятий в одном месте.",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
