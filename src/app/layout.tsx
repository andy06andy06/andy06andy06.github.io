import type { Metadata } from "next";
import { Unbounded } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-unbounded",
});

export const metadata: Metadata = {
  title: "Cheng-En Chiang | AI Research Engineer",
  description: "Portfolio of Cheng-En Chiang, an AI Research Engineer specializing in computer vision, deep learning, and ML infrastructure.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className={`${GeistSans.variable} ${unbounded.variable} font-sans antialiased overflow-hidden`}>
        {children}
      </body>
    </html>
  );
}
