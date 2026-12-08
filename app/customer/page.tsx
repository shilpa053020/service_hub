import { Suspense } from "react";
import { ProtectedSessionView } from "@/components/auth/protected-session-view";
import { requireRole } from "@/modules/auth";

async function CustomerGuardContent() {
  const user = await requireRole(["CUSTOMER"]);
  return (
    <ProtectedSessionView
      title="Customer Protected Route"
      description="Access granted. Verified CUSTOMER role from PostgreSQL."
      user={user}
    />
  );
}

export default function CustomerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Verifying customer access...
        </div>
      }
    >
      <CustomerGuardContent />
    </Suspense>
  );
}
