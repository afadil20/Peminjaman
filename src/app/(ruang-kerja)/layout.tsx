import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { currentUser } from "@/lib/auth";

export default async function Workspace({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  return <Shell nama={user.nama} role={user.role}>{children}</Shell>;
}
