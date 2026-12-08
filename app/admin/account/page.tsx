"use client";

import { useAuth } from "@/lib/client-auth";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { Card, CardContent } from "@/components/ui/card";

export default function MyAccountPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary">My Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your login password.</p>
      </div>

      <Card className="max-w-md">
        <CardContent className="space-y-2 p-5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium text-primary">{user.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span>{user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Role</span>
            <span>Admin</span>
          </div>
        </CardContent>
      </Card>

      <ChangePasswordForm />
    </div>
  );
}
