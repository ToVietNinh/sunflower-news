import type { ImgHTMLAttributes } from "react";

interface ArticleImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

export function ArticleImage({ src, alt, className = "", ...props }: ArticleImageProps) {
  // A story can be saved without a picture.
  if (!src) return <span aria-hidden="true" className={`block bg-blush ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} {...props} />;
}
