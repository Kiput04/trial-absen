
import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between bg-blue-600 px-10 py-5 text-white">

      <h1 className="text-2xl font-bold">
        Portofolio
      </h1>

      <div className="flex gap-8">
        <Link href="/">Home</Link>
        <Link href="/about">About</Link>
        <Link href="/skills">Skills</Link>
        <Link href="/project">project</Link>
        <Link href="/contact">Contact</Link>
      </div>

    </nav>
  );
}
