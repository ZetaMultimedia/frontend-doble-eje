import type { ReactNode } from "react";
import { Card, Table } from "react-bootstrap";

interface Props {
	title: string;
	headers: string[];
	rows: { key: string; cells: ReactNode[] }[];
}

// Tabla dentro de una tarjeta: la usan todos los reportes.
export function MetricsSection({ title, headers, rows }: Props) {
	return (
		<Card className="mb-4">
			<Card.Body>
				<h2 className="h5 mb-3">{title}</h2>
				{rows.length === 0 ? (
					<p className="text-body-secondary mb-0">Sin datos para estos filtros.</p>
				) : (
					<Table responsive hover size="sm" className="mb-0 align-middle">
						<thead>
							<tr>
								{headers.map((header) => (
									<th key={header}>{header}</th>
								))}
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => (
								<tr key={row.key}>
									{row.cells.map((cell, index) => (
										<td key={headers[index]}>{cell}</td>
									))}
								</tr>
							))}
						</tbody>
					</Table>
				)}
			</Card.Body>
		</Card>
	);
}