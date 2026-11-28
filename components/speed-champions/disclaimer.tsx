import type { PublicLocale } from "@/lib/seo/catalog-paths"

export function SpeedChampionsDisclaimer({ locale }: { locale: PublicLocale }) {
  const it = locale === "it"

  return (
    <>
      {it
        ? "LEGO® è un marchio di The LEGO Group. TrackDash è indipendente e non è autorizzato né sponsorizzato dal gruppo."
        : "LEGO® is a trademark of The LEGO Group. TrackDash is independent and is not authorized or sponsored by the group."}
      {" "}
      <a className="underline underline-offset-2" href="mailto:info@xebdesign.it?subject=TrackDash%20%E2%80%93%20Copyright">
        {it ? "Segnalazioni copyright" : "Copyright reports"}
      </a>
    </>
  )
}
