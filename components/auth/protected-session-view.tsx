import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AuthUser } from "@/modules/auth";

interface ProtectedSessionViewProps {
  title: string;
  description: string;
  user: AuthUser;
}

export function ProtectedSessionView({
  title,
  description,
  user,
}: ProtectedSessionViewProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <Card className="w-full max-w-lg border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-sm">
          <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">
                {user.firstName} {user.lastName ?? ""}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user.email ?? "N/A"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Database Role(s)</span>
              <span className="font-medium">{user.roles.join(", ")}</span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Role Guard Test Links
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard"
                className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                /dashboard
              </Link>
              <Link
                href="/customer"
                className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                /customer
              </Link>
              <Link
                href="/provider"
                className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                /provider
              </Link>
              <Link
                href="/admin"
                className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                /admin
              </Link>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t pt-4">
          <Link
            href="/"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Back to home
          </Link>
          <LogoutButton />
        </CardFooter>
      </Card>
    </main>
  );
}
