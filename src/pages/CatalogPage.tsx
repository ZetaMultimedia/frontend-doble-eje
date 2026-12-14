import { useCallback, useEffect, useState } from "react";
import { Alert, Container } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { useCategories } from "@/api/hooks/useCategories";
import { useProducts } from "@/api/hooks/useProducts";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { ProductPagination } from "@/components/catalog/ProductPagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import "./CatalogPage.css";

const PAGE_SIZE = 12;

function parsePage(value: string | null) {
	const page = Number(value);
	return Number.isInteger(page) && page > 0 ? page : 1;
}

export function CatalogPage() {
	const [searchParams] = useSearchParams();
	return <CatalogContent key={searchParams.toString()} searchParams={searchParams} />;
}

function CatalogContent({ searchParams: initialSearchParams }: { searchParams: URLSearchParams }) {
	const [, setSearchParams] = useSearchParams();
	const [search, setSearch] = useState(() => initialSearchParams.get("search") ?? "");
	const [category, setCategory] = useState(() => initialSearchParams.get("category") ?? "");
	const [page, setPage] = useState(() => parsePage(initialSearchParams.get("page")));
	const debouncedSearch = useDebouncedValue(search.trim());

	const updateUrl = useCallback((updates: Record<string, string | null>, replace = false) => {
		setSearchParams(
			(previous) => {
				const next = new URLSearchParams(previous);
				for (const [key, value] of Object.entries(updates)) {
					if (value) next.set(key, value);
					else next.delete(key);
				}
				return next;
			},
			{ replace },
		);
	}, [setSearchParams]);

	const products = useProducts({
		page,
		limit: PAGE_SIZE,
		category: category || undefined,
		search: debouncedSearch || undefined,
		sort: "newest",
	});
	const categories = useCategories();
	const activeProducts = products.data?.items.filter((product) => product.active);
	const activeCategories = categories.data?.filter((item) => item.isActive) ?? [];

	useEffect(() => {
		const currentSearch = initialSearchParams.get("search") ?? "";
		if (currentSearch !== debouncedSearch) {
			updateUrl(
				{
					search: debouncedSearch || null,
					page: null,
				},
				true,
			);
		}
	}, [debouncedSearch, initialSearchParams, updateUrl]);

	const clearFilters = () => {
		setSearch("");
		setCategory("");
		setPage(1);
		updateUrl({ search: null, category: null, page: null });
	};

	return (
		<main className="catalog-page">
			<Container className="py-4 py-md-5">
				<header className="catalog-heading mb-4 mb-lg-5">
					<p className="catalog-heading__eyebrow mb-2">DOBLE EJE <span aria-hidden="true">/</span> CATÁLOGO</p>
					<div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
						<div>
							<h1 className="catalog-heading__title mb-2">Herramientas para hacer.</h1>
							<p className="text-body-secondary mb-0">
								Encontrá el equipo indicado para tu próximo proyecto.
							</p>
						</div>
						<div className="catalog-heading__index" aria-hidden="true">
							<span>01</span><i />
						</div>
					</div>
				</header>

				<section className="catalog-controls mb-4 mb-lg-5" aria-label="Filtros del catálogo">
					<CatalogFilters
						search={search}
						category={category}
						categories={activeCategories}
						onSearchChange={(value) => {
							setSearch(value);
							setPage(1);
						}}
						onCategoryChange={(value) => {
							setCategory(value);
							setPage(1);
							updateUrl({
								category: value || null,
								search: search.trim() || null,
								page: null,
							});
						}}
						onClear={clearFilters}
					/>
					{categories.isError && (
						<Alert variant="warning" className="mt-3 mb-0 py-2">
							No pudimos cargar las categorías. Podés seguir buscando por nombre.
						</Alert>
					)}
				</section>

				<section aria-label="Productos">
					<ProductGrid
						products={activeProducts}
						isLoading={products.isPending}
						isFetching={products.isFetching}
						error={products.isError ? products.error : undefined}
						onRetry={() => void products.refetch()}
						emptyMessage={
							search.trim() || category
								? "Probá con otra búsqueda o quitá alguno de los filtros."
								: "Todavía no hay productos disponibles."
						}
					/>
					{products.data && products.data.total > 0 && (
						<ProductPagination
							page={page}
							totalPages={products.data.totalPages}
							onPageChange={(nextPage) => {
								setPage(nextPage);
								updateUrl({
									search: search.trim() || null,
									category: category || null,
									page: nextPage === 1 ? null : String(nextPage),
								});
							}}
						/>
					)}
				</section>
			</Container>
		</main>
	);
}
