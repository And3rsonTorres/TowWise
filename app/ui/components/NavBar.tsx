/**
 * NavBar component renders a navigation bar.
 *
 * It returns a nav element with some contents:
 * - HomeIcon component
 * - ThemeSwitcher component rendered absolutely positioned to top right
 *
 */
import React from "react";
import HomeIcon from "./HomeIcon";
import { ThemeSwitcher } from "./ThemeSwitcher";

export default function NavBar() {
  return (
    <nav className="bg-[#1E3A47] py-1 flex justify-center group border-b border-[#2C5364]/40 shadow-md relative">
      <HomeIcon />
      <div className="absolute top-2 right-4 group-hover:rotate-45 dark:group-hover:rotate-12 transition-transform duration-300">
        <ThemeSwitcher />
      </div>
    </nav>
  );
}
