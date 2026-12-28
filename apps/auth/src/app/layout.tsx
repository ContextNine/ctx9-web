import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "@ctx9/ui/styles.css";
import "../styles.css";

export const metadata: Metadata = { title: "CTX9 account" };

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // Reading the request keeps every page dynamic, so Next applies the nonce.
  await headers();
  return (
    <html lang="en" className="dark" data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
