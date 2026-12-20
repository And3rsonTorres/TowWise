"use client";
import { HeroUIProvider } from "@heroui/react";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import NavBar from "./ui/components/NavBar";
import Up from "./ui/components/Up";
import Footer from "./ui/components/Footer";
import PwaInstallPrompt from "./ui/components/PwaInstallPrompt";
import { ContactModalProvider } from "./ui/components/ContactModalProvider";
import { CompareProvider } from "./ui/components/CompareProvider";
import { LocaleProvider } from "./lib/i18n";

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <HeroUIProvider navigate={router.push}>
      <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem>
        <LocaleProvider>
          <ContactModalProvider>
            <CompareProvider>
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 3500,
                  style: {
                    background: "rgb(var(--tw-surface))",
                    color: "rgb(var(--tw-ink))",
                    border: "1px solid rgb(var(--tw-edge-strong))",
                    borderRadius: "0.75rem",
                    fontSize: "0.875rem",
                  },
                }}
              />
              <NavBar />
              <Up />
              {children}
              <PwaInstallPrompt />
              <Footer />
            </CompareProvider>
          </ContactModalProvider>
        </LocaleProvider>
      </NextThemesProvider>
    </HeroUIProvider>
  );
}
