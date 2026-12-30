import type { ImgHTMLAttributes } from "react";

interface ArticleImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

// Unsplash supplies resized images directly. Uploaded and other remote images
// keep their original URL so existing editorial media remains supported.
export function ArticleImage({ src, alt, sizes = "(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 50vw, 33vw", ...props }: ArticleImageProps) {
  let srcSet: string | undefined;
  if (src.startsWith("https://images.unsplash.com/")) {
    srcSet = [96, 192, 384, 640, 960, 1400].map((width) => {
      const url = new URL(src);
      url.searchParams.set("w", String(width));
      return `${url.href} ${width}w`;
    }).join(", ");
  }

  return (
    // Native srcset lets the image CDN resize without an extra application hop.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} srcSet={srcSet} sizes={srcSet ? sizes : undefined} loading="lazy" decoding="async" {...props} />
  );
}
