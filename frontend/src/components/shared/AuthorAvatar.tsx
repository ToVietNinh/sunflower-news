import { ArticleImage } from "@/components/shared/ArticleImage";

interface AuthorAvatarProps {
  src: string;
  name: string;
  sizes: string;
  className: string;
}

// Shows the first letter of the name for accounts without a photo.
export function AuthorAvatar({ src, name, sizes, className }: AuthorAvatarProps) {
  if (src) {
    return <ArticleImage src={src} sizes={sizes} alt={name} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={`grid shrink-0 place-items-center rounded-full bg-[#504bdc] font-display font-black text-white ${className}`}
    >
      {Array.from(name.trim())[0]?.toUpperCase()}
    </span>
  );
}
