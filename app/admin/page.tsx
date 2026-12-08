import { Suspense } from "react";
import { ProtectedSessionView } from "@/components/auth/protected-session-view";
import { requireRole } from "@/modules/auth";

async function AdminGuardContent() {
  const user = await requireRole(["ADMIN"]);
  return (
    <ProtectedSessionView
      title="Admin Protected Route"
      description="Access granted. Verified ADMIN role from PostgreSQL."
      user={user}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Verifying admin access...
        </div>
      }
    >
      <AdminGuardContent />
    </Suspense>
  );
}
