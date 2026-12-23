import type { ReactNode } from "react";
import genericBannerBackground from "@/assets/Generic Banner Background.png";
import "./PageBanner.css";

interface PageBannerProps {
	section: string;
	title: ReactNode;
	description: string;
	index: string;
}

export function PageBanner({ section, title, description, index }: PageBannerProps) {
	return (
		<header
			className="page-banner mb-4 mb-lg-5"
			style={{
				backgroundImage: `linear-gradient(112deg, rgba(16, 17, 19, 0.9), rgba(24, 26, 29, 0.82) 64%, rgba(79, 24, 27, 0.82)), url("${genericBannerBackground}")`,
			}}
		>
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
