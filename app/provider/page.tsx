import { Suspense } from "react";
import { ProtectedSessionView } from "@/components/auth/protected-session-view";
import { requireRole } from "@/modules/auth";

async function ProviderGuardContent() {
  const user = await requireRole(["PROVIDER"]);
  return (
    <ProtectedSessionView
      title="Provider Protected Route"
      description="Access granted. Verified PROVIDER role from PostgreSQL."
      user={user}
    />
  );
}

export default function ProviderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Verifying provider access...
        </div>
      }
    >
      <ProviderGuardContent />
    </Suspense>
  );
}
