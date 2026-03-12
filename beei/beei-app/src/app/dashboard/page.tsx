"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import BeeiShell from "@/components/BeeiShell";
import { AuthProvider } from "@/components/AuthProvider";

function DashboardContent() {
  const params = useSearchParams();
  const initialQuery = params.get("q") || "";
  const withTransition = params.get("enter") === "1";

  return <BeeiShell initialQuery={initialQuery} withTransition={withTransition} />;
}

export default function DashboardPage() {
  return (
    <AuthProvider>
      <Suspense>
        <DashboardContent />
      </Suspense>
    </AuthProvider>
  );
}
