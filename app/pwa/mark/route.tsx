import { ImageResponse } from "next/og"

export function GET(request: Request) {
  const variant = new URL(request.url).searchParams.get("size")
  const size = variant === "32" ? 32 : variant === "192" ? 192 : 512
  const maskable = variant === "maskable"

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#0b1730", borderRadius: maskable ? 0 : size * 0.19 }}>
      <svg width={size * (maskable ? 0.59 : 0.88)} height={size * (maskable ? 0.59 : 0.88)} viewBox="0 0 100 100">
        <path d="M10 25h48l-4 14H38L27 75H12l11-36H6z" fill="#55a0ff"/>
        <path fillRule="evenodd" d="M58 25h17c17 0 23 11 18 27-4 14-15 23-32 23H43zm10 14-7 22h5c7 0 12-4 14-11 2-7-1-11-7-11z" fill="#ff454e"/>
      </svg>
    </div>,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  )
}
