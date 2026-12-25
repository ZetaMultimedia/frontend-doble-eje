import { useQuery } from "@tanstack/react-query";
import { maintenanceService } from "../services/maintenance.service";

export function useMaintenance() {
	const status = useQuery({
		queryKey: ["maintenance", "product-images", "status"],
		queryFn: ({ signal }) => maintenanceService.status(signal),
	});
	const orphanReport = useQuery({
		queryKey: ["maintenance", "product-images", "orphans"],
		queryFn: ({ signal }) => maintenanceService.productImageOrphans(signal),
	});
	const inventory = useQuery({
		queryKey: ["maintenance", "product-images", "inventory"],
		queryFn: ({ signal }) => maintenanceService.productImageInventory(signal),
	});

	return { status, orphanReport, inventory };
}
