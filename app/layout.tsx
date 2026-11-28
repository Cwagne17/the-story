import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Story | An Atlas of Scripture",
  description: "Explore the places and stories of Scripture in their geographic and historical context.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#17110c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
