import { apiFetch } from "../client";

export interface ProductImageMaintenanceStatus {
	config: {
		enabled: boolean;
		deleteEnabled: boolean;
		folder: string;
		graceMs: number;
		batchSize: number;
	};
	lastRun: {
		status: "COMPLETED" | "FAILED";
		reportKey: string | null;
		dryRun: boolean;
		scanned: number;
		candidates: number;
		deleted: number;
		skipped: number;
		failed: number;
		startedAt: string;
		completedAt: string;
		error: string | null;
	} | null;
}

export interface ProductImageOrphanReport {
	reportKey: string;
	folder: string;
	scanned: number;
	referenced: number;
	candidates: number;
	deleted: number;
	skippedRecent: number;
	skippedReferenced: number;
	failed: number;
	wouldDelete: number;
	dryRun: boolean;
}

export const maintenanceService = {
	status: (signal?: AbortSignal) =>
		apiFetch<ProductImageMaintenanceStatus>("/maintenance/product-images/status", { signal }),
	productImageOrphans: (signal?: AbortSignal) =>
		apiFetch<ProductImageOrphanReport>("/maintenance/product-images/orphans", { signal }),
};
