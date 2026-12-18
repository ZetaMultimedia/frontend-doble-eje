import { Badge } from "react-bootstrap";
import type { PaymentStatus } from "@/api/types";
import { PAYMENT_STATUS_INFO } from "@/utils/payment";

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
	const info = PAYMENT_STATUS_INFO[status];
	return (
		<Badge bg={info.bg} text={info.text}>
			{info.label}
		</Badge>
	);
}
