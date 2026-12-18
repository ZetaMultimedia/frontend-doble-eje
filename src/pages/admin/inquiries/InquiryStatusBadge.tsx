import { Badge } from "react-bootstrap";
import type { InquiryStatus } from "@/api/types";
import { INQUIRY_STATUS } from "./inquiryUtils";

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
	const meta = INQUIRY_STATUS[status];
	return (
		<Badge bg={meta.bg} text={meta.text}>
			{meta.label}
		</Badge>
	);
}
