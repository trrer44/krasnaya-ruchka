import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Unbounded } from "next/font/google";
import "./globals.css";

const sans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic"],
});

const display = Unbounded({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Красная ручка: где менеджер потерял клиента",
  description:
    "Вставьте переписку с клиентом, который не купил. Через 15 секунд ИИ покажет ошибки менеджера, готовые ответы вместо них и сколько денег это стоит.",
  openGraph: {
    title: "Где менеджер потерял клиента?",
    description: "Разбор переписки красной ручкой за 15 секунд: ошибки, готовые ответы и потери в рублях.",
    locale: "ru_RU",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f6f3",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
