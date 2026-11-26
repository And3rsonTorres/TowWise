import type { Metadata } from "next";
import GuidesHubClient from "../ui/components/guides/GuidesHubClient";

export const metadata: Metadata = {
  title: "Interactive Towing Guides & Videos · TowWise",
  description:
    "Offline-ready interactive towing safety guides (door-jamb payload scan, trailer sway physics, hitch drop & WDH leveling, 80% rule) plus bilingual English and Spanish walkthrough videos.",
};

export default function GuidesPage() {
  return <GuidesHubClient />;
}
