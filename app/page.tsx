"use client";
import SelectionSearch from "./ui/components/SelectionSearch";
import AnimatedText from "./ui/components/AnimateText";
import ContactForm from "./ui/components/ContactForm";
import { useLocale } from "./lib/i18n";

export default function Home() {
  const { t } = useLocale();
  return (
    <main className="mt-8 mb-12 flex-1">
      <AnimatedText
        textLines={[t("hero.line1"), t("hero.line2"), t("hero.line3"), t("hero.line4")]}
      />
      <SelectionSearch />
      <ContactForm />
    </main>
  );
}
