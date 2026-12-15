import { Badge } from "react-bootstrap";
import type { OrderStatus } from "@/api/types";
import { STATUS } from "./orderUtils";

export function StatusBadge({ status }: { status: OrderStatus }) {
	return (
		<Badge bg={STATUS[status].bg} text={status === "PENDING" ? "dark" : undefined}>
			{STATUS[status].label}
		</Badge>
	);
}