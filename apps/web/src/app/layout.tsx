import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GlobalLoadingIndicator } from "@/components/global-loading";
import { UnicornExperience } from "@/components/unicorn-experience";
import "./styles.css";

export const metadata: Metadata = {
  title: "WakeelNow",
  description: "WakeelNow legal assistance platform",
  icons: {
    icon: { url: "/brand/wakeelnow-w-icon.png", type: "image/png", sizes: "512x512" },
    apple: "/brand/wakeelnow-w-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GlobalLoadingIndicator />
        <UnicornExperience />
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
