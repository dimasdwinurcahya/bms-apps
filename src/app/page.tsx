import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ROLE_META } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/signin");
  }
  redirect(ROLE_META[user.role].homePath);
}
