import { requireRole } from "@/lib/access";
import { FeeEstimator } from "./fee-estimator";

export const metadata = { title: "Fee estimator" };

export default async function FeeEstimatorPage() {
  await requireRole(["super_admin", "admin"]);
  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Fee estimator</h1>
          <p>Indicative placement fee, GST and contract margin. Confirm with a CA before invoicing.</p>
        </div>
      </div>
      <FeeEstimator />
    </>
  );
}
