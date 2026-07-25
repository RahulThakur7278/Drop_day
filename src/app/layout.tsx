import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Drop Day Storefront",
  description: "Real-time flash sale storefront with stock holds and competitor simulation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased bg-zinc-950 font-sans"
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-white select-none">
        {children}
      </body>
    </html>
  );
}
