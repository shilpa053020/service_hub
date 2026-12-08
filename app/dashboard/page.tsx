import { Suspense } from "react";
import { ProtectedSessionView } from "@/components/auth/protected-session-view";
import { requireAuth } from "@/modules/auth";

async function DashboardContent() {
  const user = await requireAuth();
  return (
    <ProtectedSessionView
      title="Authenticated Session"
      description="This protected route verifies your Firebase session cookie and PostgreSQL user record."
      user={user}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Verifying session...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
