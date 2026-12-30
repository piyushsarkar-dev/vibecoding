import Image from "next/image";
import Link from "next/link";
import ThemeToggleButton from "../ThemeToggleButton";

const Header = () => {
  return (
    <header
      className="bg-background/80 fixed top-0 right-0 left-0 z-50 border-b shadow backdrop-blur-md"
      aria-label="app-header">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <Link
          href={"/"}
          className="flex items-center">
          <h1
            className="flex items-baseline text-2xl font-semibold tracking-tight"
            aria-label="VibeCoding">
            <Image
              src="/logo.png"
              alt="V"
              width={533}
              height={901}
              loading="eager"
              className="mr-[-0.06em] inline-block h-[1.18em] w-auto shrink-0 translate-y-[0.14em] object-contain select-none"
            />
            <span>ibeCoding</span>
          </h1>
        </Link>

        <nav className="flex items-center gap-4">
          <Link href={"/"}>Home</Link>

          <ThemeToggleButton />
        </nav>
      </div>
    </header>
  );
};

export default Header;
