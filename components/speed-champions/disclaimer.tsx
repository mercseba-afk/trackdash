import type { PublicLocale } from "@/lib/seo/catalog-paths"

export function SpeedChampionsDisclaimer({ locale }: { locale: PublicLocale }) {
  const it = locale === "it"

  return (
    <>
      {it
        ? "LEGO® è un marchio di The LEGO Group, che non autorizza né sponsorizza TrackDash."
        : "LEGO® is a trademark of The LEGO Group, which does not authorize or sponsor TrackDash."}
      {" · "}
      <a className="underline underline-offset-2" href="mailto:info@xebdesign.it?subject=TrackDash%20%E2%80%93%20Copyright">
        {it ? "Segnalazioni" : "Report an issue"}
      </a>
    </>
  )
}
