import { notFound } from "next/navigation"
import { LegoCollectionScreen } from "@/components/speed-champions/collection-screen"
import { getCurrentUser } from "@/lib/auth/current-user"
import { readLegoList } from "@/lib/server/lego-personal-lists"

export default async function Page() {
  const user = await getCurrentUser()
  if (!user) notFound()
  const items = await readLegoList(user.id, { kind: "collection" })
  return <LegoCollectionScreen items={Array.from(items)} />
}
