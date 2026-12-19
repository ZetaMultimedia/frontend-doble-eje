import { Pagination } from "react-bootstrap";

interface ProductPaginationProps {
	page: number;
	totalPages: number;
	onPageChange: (page: number) => void;
}

export function ProductPagination({ page, totalPages, onPageChange }: ProductPaginationProps) {
	if (totalPages <= 1) return null;

	return (
		<Pagination className="justify-content-center mt-4" aria-label="Páginas de productos">
			<Pagination.Prev
				disabled={page <= 1}
				onClick={() => onPageChange(page - 1)}
				aria-label="Página anterior"
			/>
			{Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
				<Pagination.Item
					key={number}
					active={number === page}
					onClick={() => onPageChange(number)}
					aria-label={`Página ${number}`}
				>
					{number}
				</Pagination.Item>
			))}
			<Pagination.Next
				disabled={page >= totalPages}
				onClick={() => onPageChange(page + 1)}
				aria-label="Página siguiente"
			/>
		</Pagination>
	);
}
