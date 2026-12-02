import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="bg-white py-24 text-center">
      <div className="container-editorial max-w-lg">
        <span className="font-display text-7xl font-black text-[#e4a41e]">404</span>
        <h1 className="mt-3 font-display text-3xl font-black text-black">Page Not Found</h1>
        <p className="mt-3 font-serif text-base text-[#555555]">
          The story or section you&apos;re looking for may have moved or been archived.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 bg-black px-6 py-3 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#504bdc]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Front Page</span>
        </Link>
      </div>
    </div>
  );
}
