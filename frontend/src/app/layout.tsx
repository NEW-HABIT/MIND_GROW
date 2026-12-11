import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindGrow — Learn. Play. Discover. Grow.",
  description:
    "Gamified, age-adaptive learning platform for children aged 5–12 with transparent parental controls.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f5ff] font-sans text-[#1e1b4b] antialiased selection:bg-indigo-200">
        {children}
      </body>
    </html>
  );
}
