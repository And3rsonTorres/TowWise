"use client";
import { HeroUIProvider } from "@heroui/react";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import NavBar from "./ui/components/NavBar";
import Up from "./ui/components/Up";
import Footer from "./ui/components/Footer";
import PwaInstallPrompt from "./ui/components/PwaInstallPrompt";

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <HeroUIProvider navigate={router.push}>
      <NextThemesProvider attribute="class" defaultTheme="dark">
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#0f172a",
              color: "#f8fafc",
              border: "1px solid #334155",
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
      </NextThemesProvider>
    </HeroUIProvider>
  );
}
