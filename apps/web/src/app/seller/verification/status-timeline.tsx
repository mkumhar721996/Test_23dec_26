import { formatDate } from "@/lib/sellers/format";

const paths = {
  check: "M20 6 9 17l-5-5",
  alert: "M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  loader: "M12 2v4m0 12v4M4.9 4.9l2.8 2.8m8.6 8.6 2.8 2.8M2 12h4m12 0h4M4.9 19.1l2.8-2.8m8.6-8.6 2.8-2.8",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** Progress of a submission that is waiting for platform staff. */
export function StatusTimeline({ submittedAt }: { submittedAt?: string }) {
  return (
    <ol className="timeline">
      <li>
        <Icon name="check" />
        Business details submitted{submittedAt ? `, ${formatDate(submittedAt)}` : ""}
      </li>
      <li>
        <Icon name="alert" />
        Automatic check on documents did not pass
      </li>
      <li>
        <Icon name="loader" />
        Platform staff review in progress
      </li>
    </ol>
  );
}
