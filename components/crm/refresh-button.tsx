"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Refresh } from "@/components/crm/icons";

export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="button ghost ws-refresh"
      onClick={() => start(() => router.refresh())}
      disabled={pending}
    >
      <Refresh /> {pending ? "Refreshing…" : "Refresh"}
    </button>
  );
}
