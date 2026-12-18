import { useState } from "react";
import { Alert, Button } from "react-bootstrap";
import type { Currency } from "@/api/types";
import { hasWireDetails, WIRE_TRANSFER } from "@/config/payment";
import { formatPrice } from "@/utils/format";

// Transfer details from the environment, plus the amount to send when known.
export function WireInstructions({ amount, currency }: { amount?: number; currency?: Currency }) {
	const [copied, setCopied] = useState(false);
	const copyAlias = async () => {
		if (!WIRE_TRANSFER.alias) return;
		try {
			await navigator.clipboard.writeText(WIRE_TRANSFER.alias);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};

	return (
		<Alert variant="light" className="border mb-0">
			<p className="fw-semibold mb-2">Datos para transferir</p>
			{hasWireDetails ? (
				<dl className="row small mb-2">
					{WIRE_TRANSFER.alias && (
						<>
							<dt className="col-4 fw-normal text-body-secondary">Alias</dt>
							<dd className="col-8 mb-1 d-flex flex-wrap align-items-center gap-2">
								<span className="font-monospace">{WIRE_TRANSFER.alias}</span>
								<Button variant="link" size="sm" className="p-0" onClick={() => void copyAlias()}>
									{copied ? "Copiado" : "Copiar"}
								</Button>
							</dd>
						</>
					)}
					{WIRE_TRANSFER.cbu && (
						<>
							<dt className="col-4 fw-normal text-body-secondary">CBU</dt>
							<dd className="col-8 mb-1 font-monospace text-break">{WIRE_TRANSFER.cbu}</dd>
						</>
					)}
					{WIRE_TRANSFER.holder && (
						<>
							<dt className="col-4 fw-normal text-body-secondary">Titular</dt>
							<dd className="col-8 mb-1">{WIRE_TRANSFER.holder}</dd>
						</>
					)}
					{WIRE_TRANSFER.bank && (
						<>
							<dt className="col-4 fw-normal text-body-secondary">Banco</dt>
							<dd className="col-8 mb-1">{WIRE_TRANSFER.bank}</dd>
						</>
					)}
					{amount !== undefined && currency && (
						<>
							<dt className="col-4 fw-normal text-body-secondary">Monto</dt>
							<dd className="col-8 mb-1 fw-semibold">{formatPrice(amount, currency)}</dd>
						</>
					)}
				</dl>
			) : (
				<p className="small mb-2">Te enviamos los datos de la cuenta por mensaje después de crear el pedido.</p>
			)}
			<p className="small text-body-secondary mb-0">
				El comprobante es opcional: si lo subís, confirmamos el pago más rápido.
			</p>
		</Alert>
	);
}
