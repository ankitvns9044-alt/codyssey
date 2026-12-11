export function BrandLogo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}brand/codyssey-mark.webp`}
      width={size}
      height={size}
      style={{ width: size, height: size, maxWidth: 'none', flexShrink: 0 }}
      alt=""
      draggable={false}
    />
  )
}
