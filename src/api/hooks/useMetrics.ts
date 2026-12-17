import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { metricsService, type MetricsParams } from "../services/metrics.service";

type Report = keyof typeof metricsService;

// Un solo hook para los cinco reportes: useMetrics("summary", params).
export function useMetrics<R extends Report>(report: R, params: MetricsParams = {}) {
	type Data = Awaited<ReturnType<(typeof metricsService)[R]>>;
	return useQuery({
		queryKey: ["metrics", report, params],
		queryFn: ({ signal }) => metricsService[report](params, signal) as Promise<Data>,
		placeholderData: keepPreviousData,
	});
}