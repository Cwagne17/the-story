import type { Metadata, Viewport } from "next";
import "./globals.css";

const description = "Explore the world of Scripture.";
const socialImage = { url: "/icon-1024x1024.png", width: 1024, height: 1024, alt: "The Story compass and cross" };

export const metadata: Metadata = {
  metadataBase: new URL("https://thestory.chriswagner.dev"),
  applicationName: "The Story",
  title: "The Story",
  description,
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      ...[16, 32, 48, 64, 96].map((size) => ({ url: `/favicon-${size}x${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { capable: true, title: "The Story", statusBarStyle: "default" },
  openGraph: { title: "The Story", siteName: "The Story", description, url: "/", type: "website", images: [socialImage] },
  twitter: { card: "summary", title: "The Story", description, images: [socialImage] },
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
