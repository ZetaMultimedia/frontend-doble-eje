import type { ZoneArea } from "@/api/types";

// Zones are loaded by hand for now: one point per line as "latitude, longitude"
// (the order Google Maps copies them in). A GeoJSON Polygon pasted as is
// works too.
export function areaToText(area?: ZoneArea) {
	const ring = area?.coordinates?.[0] ?? [];
	const open = ring.length > 1 && ring[0]?.join() === ring.at(-1)?.join() ? ring.slice(0, -1) : ring;
	return open.map(([lng, lat]) => `${lat}, ${lng}`).join("\n");
}

export function parseArea(text: string): ZoneArea | string {
	const value = text.trim();
	if (!value) return "Cargá los puntos del área.";
	if (value.startsWith("{")) {
		try {
			const parsed = JSON.parse(value) as { type?: string; coordinates?: unknown; geometry?: unknown };
			const geometry = (parsed.type === "Feature" ? parsed.geometry : parsed) as ZoneArea | undefined;
			if (geometry?.type === "Polygon" && Array.isArray(geometry.coordinates)) return geometry;
		} catch {
			// falls through to the message below
		}
		return "El JSON tiene que ser un Polygon de GeoJSON.";
	}
	const points: [number, number][] = [];
	for (const [index, line] of value.split(/\n+/).entries()) {
		const numbers = line.split(/[,;\s]+/).filter(Boolean).map(Number);
		const [lat, lng] = numbers;
		if (numbers.length !== 2 || lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) {
			return `La línea ${index + 1} tiene que ser "latitud, longitud".`;
		}
		if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return `La línea ${index + 1} está fuera de rango.`;
		points.push([lng, lat]);
	}
	if (new Set(points.map((point) => point.join())).size < 3) return "El área necesita al menos 3 puntos distintos.";
	return { type: "Polygon", coordinates: [points] };
}
