import type { Metadata } from "next";
import { Baloo_2, Karla, Spline_Sans_Mono } from "next/font/google";
import { ErrorListeners } from "@/components/error-listeners";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const karla = Karla({
  variable: "--font-karla",
  subsets: ["latin"],
});

const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Deepwell — deep work, warm company",
    template: "%s · Deepwell",
  },
  description:
    "A cozy focus room you share with real people. Take a seat, start a timer, and let the quiet company keep you working.",
  openGraph: {
    title: "Deepwell — deep work, warm company",
    description:
      "A cozy focus room you share with real people. Take a seat, start a timer, and let the quiet company keep you working.",
    images: ["/og.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${baloo.variable} ${karla.variable} ${splineMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ErrorListeners />
        {children}
      </body>
    </html>
  );
}
