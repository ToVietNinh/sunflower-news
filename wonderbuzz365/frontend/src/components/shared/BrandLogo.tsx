import Image from "next/image";

export function BrandLogo({
  onDark = false,
  className = "w-[264px]",
}: {
  onDark?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={onDark ? "/wonderbuzz365-logo-light.svg" : "/wonderbuzz365-logo.svg"}
      alt="WonderBuzz365"
      width={400}
      height={76}
      unoptimized
      className={`block h-auto max-w-full ${className}`}
    />
  );
}
