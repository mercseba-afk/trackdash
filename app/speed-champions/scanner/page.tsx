import { notFound } from "next/navigation"
import { ScannerScreen } from "@/components/screens/scanner-screen"
import { fetchCatalogProductsForVertical } from "@/lib/actions/catalog"
import { canBrowseSpeedChampions } from "@/lib/server/speed-champions-messaging-access"

export const dynamic = "force-dynamic"

export default async function SpeedChampionsScannerPage() {
  if (!(await canBrowseSpeedChampions())) notFound()
  const products = await fetchCatalogProductsForVertical("speedchampions")
  return <ScannerScreen products={products} vertical="speedchampions" />
}
