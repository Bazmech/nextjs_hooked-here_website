import type { Metadata } from "next";
import { NewLogForm } from "@/components/new-log-form";
import { requireOwner } from "@/lib/auth";

export const metadata: Metadata = {
  title: "New log",
  robots: { index: false, follow: false },
};

export default async function NewLogPage() {
  await requireOwner();
  return (
    <div className="page">
      <p className="kicker">New log</p>
      <h1>Name the session</h1>
      <p className="lede">You can add photographs once the log exists. It starts private.</p>
      <div className="panel" style={{ maxWidth: "36rem" }}>
        <NewLogForm />
      </div>
    </div>
  );
}
