import Link from "next/link";
import type { Category, NavigationArticle } from "@/types/news";
import { BrandLogo } from "@/components/shared/BrandLogo";

interface SiteFooterProps {
  categories: Category[];
  trending: NavigationArticle[];
}

const informationLinks = [
  { href: "/p/contact-us", label: "Contact Us" },
  { href: "/p/cookie-policy", label: "Cookie Policy" },
  { href: "/p/terms-of-service", label: "Terms of Service" },
  { href: "/p/privacy-policy", label: "Privacy Policy" },
];

const headingClass = "font-ui text-xs font-bold uppercase tracking-widest text-[#e4a41e]";

export function SiteFooter({ categories, trending }: SiteFooterProps) {
  return (
    <footer className="bg-black text-white">
      <div className="container-editorial grid grid-cols-1 gap-9 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8 lg:py-16">
        <div className="min-w-0">
          <Link href="/" className="inline-block max-w-full">
            <BrandLogo onDark className="w-[264px]" />
          </Link>
          <p className="mt-4 max-w-sm font-serif text-sm leading-relaxed text-white/70">
            WonderBuzz365 shares stories about everyday life, family and relationships, alongside
            easy-to-read articles about animals, finance and technology.
          </p>
        </div>

        <nav aria-label="About WonderBuzz365">
          <h2 className={headingClass}>
            <Link href="/p/about-us" className="hover:text-white">About Us</Link>
          </h2>
          <ul className="mt-4 space-y-2.5 font-ui text-sm text-white/75">
            {informationLinks.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="hover:text-white">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        {trending.length > 0 && (
          <section className="min-w-0" aria-labelledby="footer-trending">
            <h2 id="footer-trending" className={headingClass}>Trending</h2>
            <ul className="mt-4 space-y-4">
              {trending.slice(0, 3).map((article) => (
                <li key={article.id} className="border-b border-white/10 pb-3.5 last:border-b-0 last:pb-0">
                  <Link
                    href={`/category/${article.category.slug}`}
                    className="font-ui text-[11px] font-bold uppercase tracking-wider text-[#9c99ff] hover:text-[#e4a41e]"
                  >
                    {article.category.name}
                  </Link>
                  <Link
                    href={`/${article.slug}`}
                    className="mt-1 line-clamp-2 break-words font-display text-sm font-bold leading-snug hover:text-[#e4a41e]"
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {categories.length > 0 && (
          <nav className="min-w-0" aria-labelledby="footer-categories">
            <h2 id="footer-categories" className={headingClass}>Categories</h2>
            <ul className="mt-2 divide-y divide-white/10">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/category/${category.slug}`}
                    className="group flex items-center justify-between gap-3 py-2.5 font-ui text-sm text-white/80"
                  >
                    <span className="min-w-0 break-words group-hover:text-[#e4a41e]">{category.name}</span>
                    <span className="shrink-0 bg-white/10 px-2 py-0.5 text-xs text-white/75">
                      {category.post_count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <div className="border-t border-white/15">
        <div className="container-editorial flex flex-col gap-3 py-5 font-ui text-xs text-white/65 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Contact and policies">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {informationLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white">{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>© {new Date().getFullYear()} WonderBuzz365. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
