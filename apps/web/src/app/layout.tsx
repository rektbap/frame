import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const locale = await getLocale();
  const title = t("title");
  const description = t("description");

  // Canonical 1200×630 social card (opaque dark navy, centred knot + wordmark).
  // A relative URL resolves against metadataBase to an absolute HTTPS URL, which
  // WhatsApp/Facebook/X require. Title + description follow the resolved locale;
  // the image is the same across locales.
  const ogImage = {
    url: "/social/matreplay-og-v1.png",
    width: 1200,
    height: 630,
    alt: t("ogAlt"),
    type: "image/png",
  };

  return {
    metadataBase: new URL("https://matreplay.xyz"),
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "MatReplay",
      title,
      description,
      url: "/",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Resolved locale (en | fr) + the matching catalog for this request. `<html
  // lang>` is dynamic so screen readers and the browser get the right language.
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      className={`${inter.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
