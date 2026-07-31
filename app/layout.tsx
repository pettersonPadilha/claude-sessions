import type { Metadata } from "next";
import { TitleBar } from "@/components/title-bar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sessoes do Claude",
  description: "Lista e limpa as sessoes salvas em ~/.claude/projects",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex h-full flex-col overflow-hidden bg-canvas text-ink">
        <TitleBar />
        <div className="flex-1 overflow-y-auto">{children}</div>
      </body>
    </html>
  );
}
