/**
 * Renders the footer component for the application.
 * Includes copyright notice, photography credits, and non-affiliation disclaimer.
 */
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full flex flex-col justify-center items-center bg-[#0B1120] text-slate-200 font-medium py-5 px-4 border-t border-slate-800/90">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs mb-2">
        <Link href="/" className="text-slate-300 hover:text-teal-300 transition-colors font-semibold">
          Vehicle Lookup
        </Link>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <Link href="/guides" className="text-teal-400 hover:text-teal-300 transition-colors font-semibold">
          Interactive Towing Guides &amp; Videos
        </Link>
      </div>
      <p className="text-sm text-white">
        © 2024-{new Date().getFullYear()} · Anderson Torres ·{" "}
        <span className="text-teal-400 font-semibold">TowWise</span>
      </p>
      <p className="text-xs text-slate-400 mt-1">
        Background photography on Unsplash by{" "}
        <Link
          className="underline decoration-teal-500/60 hover:text-teal-300 transition-colors"
          href="https://unsplash.com/photos/aerial-photography-of-road-and-mountain-EKNVOn3zWUw"
          target="_blank"
          rel="noopener noreferrer"
        >
          Aiden Frazier
        </Link>{" "}
        &amp;{" "}
        <Link
          className="underline decoration-teal-500/60 hover:text-teal-300 transition-colors"
          href="https://unsplash.com/photos/white-suv-on-road-near-mountain-during-daytime-Iib52-P3NO4"
          target="_blank"
          rel="noopener noreferrer"
        >
          Eugene Chystiakov
        </Link>
      </p>
      <p className="text-xs text-slate-400 max-w-4xl text-center px-2 mt-2.5 leading-relaxed">
        Disclaimer: TowWise is an independent informational resource and is not affiliated with, authorized, or endorsed by any vehicle manufacturer or brand. We do not own or claim any rights to any automotive trademarks or logos. Always verify all towing limits and safety specifications against your vehicle&apos;s official owner&apos;s manual and door-jamb certification label.
      </p>
    </footer>
  );
}
