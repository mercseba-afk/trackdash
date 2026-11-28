import { notFound } from "next/navigation"
import { SpeedChampionsScannerScreen } from "@/components/speed-champions/scanner-screen"
import { canBrowseSpeedChampions } from "@/lib/server/speed-champions-messaging-access"

export const dynamic = "force-dynamic"

export default async function SpeedChampionsScannerPage() {
  if (!(await canBrowseSpeedChampions())) notFound()
  return <SpeedChampionsScannerScreen />
}
