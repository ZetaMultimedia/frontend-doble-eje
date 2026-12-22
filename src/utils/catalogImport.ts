import type { Currency, ProductInput } from "@/api/types";

export interface ImportedCatalogRow {
	name: string;
	description: string;
	price: number;
	stock: number;
	currency: Currency;
	category: string;
	imageUrl?: string;
}

function parseNumber(value: unknown, fallback?: number) {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value !== "string" || !value.trim()) return fallback;
	const parsed = Number(value.replace(/[$\s.]/g, "").replace(",", "."));
	return Number.isFinite(parsed) ? parsed : fallback;
}

function text(value: unknown) {
	return typeof value === "string" ? value.trim() : "";
}

function rowFromRecord(record: Record<string, unknown>, index: number): ImportedCatalogRow {
	const name = text(record.name ?? record.Nombre ?? record["Herramienta / descripción"] ?? record.Tool);
	if (!name) throw new Error(`La fila ${index + 1} no tiene nombre de producto.`);
	const price = parseNumber(record.price ?? record["Precio público ARS"] ?? record["Precio venta (ARS)"]);
	if (price === undefined || price < 1) throw new Error(`"${name}" necesita un precio válido.`);
	const stock = parseNumber(record.stock ?? record.Stock, 0);
	if (stock === undefined || !Number.isInteger(stock) || stock < 0) {
		throw new Error(`"${name}" necesita un stock entero válido.`);
	}
	const category = text(record.category ?? record.Categoría) || "General";
	const currency = text(record.currency ?? record.Moneda).toUpperCase() === "USD" ? "USD" : "ARS";
	return {
		name,
		description: text(record.description ?? record.Descripción) || name,
		price,
		stock,
		currency,
		category,
		imageUrl: text(record.imageUrl ?? record.image ?? record.Imagen) || undefined,
	};
}

function parseCsv(textValue: string) {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = "";
	let quoted = false;
	for (let index = 0; index < textValue.length; index += 1) {
		const char = textValue[index];
		if (char === "\"") {
			if (quoted && textValue[index + 1] === "\"") {
				field += "\"";
				index += 1;
			} else quoted = !quoted;
		} else if (char === "," && !quoted) {
			row.push(field);
			field = "";
		} else if ((char === "\n" || char === "\r") && !quoted) {
			if (char === "\r" && textValue[index + 1] === "\n") index += 1;
			row.push(field);
			if (row.some(Boolean)) rows.push(row);
			row = [];
			field = "";
		} else field += char;
	}
	if (quoted) throw new Error("El CSV tiene una celda entrecomillada sin cerrar.");
	row.push(field);
	if (row.some(Boolean)) rows.push(row);
	if (rows.length < 2) throw new Error("El CSV debe incluir encabezados y al menos un producto.");
	const headers = rows[0]!.map((header, index) => (index === 0 ? header.replace(/^\uFEFF/, "") : header).trim());
	return rows.slice(1).map((values, index) =>
		rowFromRecord(Object.fromEntries(headers.map((header, headerIndex) => [header, values[headerIndex] ?? ""])), index),
	);
}

function parseXml(textValue: string) {
	const document = new DOMParser().parseFromString(textValue, "application/xml");
	if (document.querySelector("parsererror")) throw new Error("El XML no es válido.");
	const nodes = Array.from(document.querySelectorAll("product, producto, item"));
	if (!nodes.length) throw new Error("El XML no contiene productos.");
	return nodes.map((node, index) => {
		const record: Record<string, unknown> = {};
		for (const key of ["name", "Nombre", "description", "Descripción", "price", "Precio", "stock", "Stock", "currency", "Moneda", "category", "Categoría", "imageUrl", "Imagen"]) {
			const value = node.querySelector(key)?.textContent;
			if (value) record[key] = value;
		}
		return rowFromRecord(record, index);
	});
}

export function parseCatalogImport(raw: string, fileName: string) {
	if (fileName.toLowerCase().endsWith(".csv")) return parseCsv(raw);
	if (fileName.toLowerCase().endsWith(".xml")) return parseXml(raw);
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		throw new Error("El archivo seleccionado no es JSON válido.");
	}
	const records = Array.isArray(value) ? value : (value as { products?: unknown[] }).products;
	if (!Array.isArray(records) || !records.length) throw new Error("El JSON debe contener una lista de productos.");
	return records.map((record, index) => rowFromRecord(record as Record<string, unknown>, index));
}

export function toProductInput(row: ImportedCatalogRow, categoryId: string): ProductInput {
	return {
		name: row.name,
		description: row.description,
		price: row.price,
		stock: row.stock,
		currency: row.currency,
		category_id: categoryId,
		active: true,
		images: row.imageUrl
			? [{ url: row.imageUrl, public_id: `import-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}` }]
			: [],
	};
}
