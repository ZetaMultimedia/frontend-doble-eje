import { Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";
import styles from "./Hero.module.css";

export interface HeroImage {
	src: string;
	srcSet?: string;
	sizes?: string;
	alt?: string;
}

export interface HeroProps {
	image: HeroImage;
	eyebrow?: string;
	titleTop?: string;
	titleBottom?: string;
	subtitle?: string;
	ctaLabel?: string;
	ctaTo?: string;
	theme?: "dark" | "light";
	animateClouds?: boolean;
}

export function Hero({
	image,
	eyebrow = "Herramientas profesionales",
	titleTop = "Doble Eje",
	titleBottom = "Tools",
	subtitle = "Rendimiento, durabilidad y potencia para cada desafío.",
	ctaLabel = "Ver catálogo",
	ctaTo = PATHS.catalog,
	theme,
	animateClouds = true,
}: HeroProps) {
	return (
		<section className={styles.hero} data-bs-theme={theme} aria-labelledby="hero-title">
			<div className={styles.media} aria-hidden={image.alt ? undefined : true}>
				<img
					className={styles.image}
					src={image.src}
					srcSet={image.srcSet}
					sizes={image.sizes}
					alt={image.alt ?? ""}
					fetchPriority="high"
					decoding="async"
				/>
				{animateClouds && (
					<>
						<div className={`${styles.clouds} ${styles.cloudsFar}`} />
						<div className={`${styles.clouds} ${styles.cloudsNear}`} />
					</>
				)}
				<div className={styles.scrim} />
			</div>

			<Container className={styles.content}>
				<Row>
					<Col xs={12} md={8} lg={6}>
						<p className={styles.eyebrow}>{eyebrow}</p>
						<h1 id="hero-title" className={styles.title}>
							<span className={styles.titleTop}>{titleTop}</span>
							<span className={styles.titleBottom}>{titleBottom}</span>
						</h1>
						<p className={styles.subtitle}>{subtitle}</p>
						<Link to={ctaTo} className={`btn btn-primary btn-lg ${styles.cta}`}>
							{ctaLabel}
							<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
								<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" />
							</svg>
						</Link>
					</Col>
				</Row>
			</Container>
		</section>
	);
}