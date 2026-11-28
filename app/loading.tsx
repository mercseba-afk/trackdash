export default function Loading() {
  return (
    <div role="status" aria-label="TrackDash" aria-busy="true" className="grid min-h-svh place-items-center bg-background">
      <img src="/brand/trackdash-logo-official-v4.png" alt="" width={144} className="h-auto w-36 motion-safe:animate-pulse" />
    </div>
  )
}
