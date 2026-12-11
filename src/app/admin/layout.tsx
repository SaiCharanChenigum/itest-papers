import { auth } from "@/auth";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
    title: "Admin Portal | iTestPapers",
    description: "iTestPapers Administrative Control Center",
};

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    // Security check: Only authenticated admins can access the admin layout
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        redirect("/dashboard");
    }

    return (
        <AdminShell user={session.user}>
            {children}
        </AdminShell>
    );
}
