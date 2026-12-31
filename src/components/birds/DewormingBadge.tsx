import {
  CalendarClock,
  CircleAlert,
  Clock,
  CalendarCheck,
  CalendarOff,
} from "lucide-react-native";

import StatusBadge from "../ui/StatusBadge";

import type { DewormingStatusInfo } from "../../utils/dewormingStatus";

type Props = {
  treatmentStatus: DewormingStatusInfo;
};

export default function DewormingBadge({ treatmentStatus }: Props) {
  const { status, label } = treatmentStatus;

  switch (status) {
    case "overdue":
      return <StatusBadge label={label} variant="danger" icon={CircleAlert} />;

    case "today":
      return (
        <StatusBadge label={label} variant="warning" icon={CalendarClock} />
      );

    case "upcoming":
      return <StatusBadge label={label} variant="warning" icon={Clock} />;

    case "scheduled":
      return (
        <StatusBadge label={label} variant="success" icon={CalendarCheck} />
      );

    default:
      return <StatusBadge label={label} variant="neutral" icon={CalendarOff} />;
  }
}
