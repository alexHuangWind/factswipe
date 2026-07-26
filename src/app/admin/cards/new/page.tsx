import { hasAdminSession } from "@/lib/admin-auth";
import { AdminLogin } from "../../AdminLogin";
import { CardEditor } from "../CardEditor";

export const dynamic = "force-dynamic";

export default async function NewAdminCardPage() {
  const authorized = await hasAdminSession();

  if (!authorized) {
    return <AdminLogin />;
  }

  return <CardEditor mode="new" />;
}
