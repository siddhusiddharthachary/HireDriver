import type { TripStatus } from "@/lib/types";
import { classNames } from "@/lib/utils";

const STEPS: Array<{ status: TripStatus; label: string }> = [
  { status: "searching", label: "Searching" },
  { status: "driver_assigned", label: "Assigned" },
  { status: "driver_en_route", label: "En route" },
  { status: "driver_arrived", label: "Arrived" },
  { status: "vehicle_check", label: "Checked" },
  { status: "trip_in_progress", label: "Driving" },
  { status: "completed", label: "Complete" },
];
const ORDER = STEPS.map((step) => step.status);

export function TripTimeline({ status }: { status: TripStatus }) {
  if (["awaiting_payment", "payment_review"].includes(status)) {
    return (
      <div className="timeline compact">
        <div className="timeline-step current"><span />Payment</div>
        <div className="timeline-line" />
        <div className="timeline-step"><span />Search</div>
      </div>
    );
  }
  if (["cancelled", "vehicle_unsafe", "safety_refused", "disputed"].includes(status)) return null;
  const currentIndex = ORDER.indexOf(status);
  return (
    <div className="timeline" aria-label="Trip progress">
      {STEPS.map((step, index) => (
        <div className="timeline-part" key={step.status}>
          <div className={classNames("timeline-step", index < currentIndex && "complete", index === currentIndex && "current")}>
            <span />{step.label}
          </div>
          {index < STEPS.length - 1 && <div className={classNames("timeline-line", index < currentIndex && "complete")} />}
        </div>
      ))}
    </div>
  );
}
