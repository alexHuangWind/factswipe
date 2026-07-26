import { hasAdminSession } from "@/lib/admin-auth";
import { isPositiveInteger } from "@/lib/api";
import { AdminLogin } from "../../AdminLogin";
import { CardEditor } from "../CardEditor";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditAdminCardPage({ params }: PageProps) {
  const authorized = await hasAdminSession();

  if (!authorized) {
    return <AdminLogin />;
  }

  const { id: idParam } = await params;
  const id = Number(idParam);

  if (!isPositiveInteger(id)) {
    return (
      <main className="min-h-screen bg-[#f4f6f8] px-4 py-8 text-zinc-950">
        <p className="mx-auto max-w-3xl rounded-lg border border-rose-200 bg-white p-4 font-bold text-rose-700">
          Invalid card ID
        </p>
      </main>
    );
  }

  return <CardEditor cardId={id} mode="edit" />;
}
