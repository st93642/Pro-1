import PresentationShell from "@/components/presentation/PresentationShell";
import { getPresentationPayload } from "@/lib/presentation/docParser";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const payload = getPresentationPayload();
  return <PresentationShell payload={payload} />;
}
