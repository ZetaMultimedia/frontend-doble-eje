import type { ReactNode } from "react";
import "./PageBanner.css";

interface PageBannerProps {
	section: string;
	title: ReactNode;
	description: string;
	index: string;
}

export function PageBanner({ section, title, description, index }: PageBannerProps) {
	return (
		<header className="page-banner mb-4 mb-lg-5">
			<p className="page-banner__eyebrow mb-2">
				<span>DOBLE EJE</span>
				<i aria-hidden="true">/</i>
				<span>{section}</span>
			</p>
			<div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
				<div>
					<h1 className="page-banner__title mb-2">{title}</h1>
					<p className="page-banner__description mb-0">{description}</p>
				</div>
				<div className="page-banner__index" aria-hidden="true">
					<span>{index}</span>
					<i />
				</div>
			</div>
		</header>
	);
}
