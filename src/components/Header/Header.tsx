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
          className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="VibeCoding logo"
            width={533}
            height={901}
            loading="eager"
            className="h-8 w-auto shrink-0 object-contain"
          />
          <h1
            className="text-2xl font-semibold tracking-tight"
            aria-label="App Name">
            VibeCoding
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
