import { cookies } from "next/headers";
import LibraryWorkspace from "@/components/library/LibraryWorkspace";
import { LOCALE_COOKIE } from "@/lib/library/storage";

export default async function DemoPage() {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return <LibraryWorkspace initialLocale={saved === "ru" ? "ru" : "en"} />;
}
