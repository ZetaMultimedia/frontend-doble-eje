import { Col, Container, Row } from "react-bootstrap";
import logoForLight from "@/assets/brand/logo-dark.svg";
import logoForDark from "@/assets/brand/logo-light.svg";
import { Link } from "react-router-dom";
import { PATHS } from "@/router/paths";
import styles from "./Hero.module.css";

export interface HeroImage {
	src: string;
	srcSet?: string;
	sizes?: string;
	/** Leave empty when the image is decorative (the title already says it). */
	alt?: string;
}

export interface HeroAction {
	label: string;
	to: string;
}

export interface HeroProps {
	image: HeroImage;
	eyebrow?: string;
	title?: string;
	subtitle?: string;
	primaryAction?: HeroAction;
	/** Optional second button. Pass null to hide it. */
	secondaryAction?: HeroAction | null;
	/** Optional. By default it follows data-bs-theme from <html>. */
	theme?: "dark" | "light";
}

// Home page hero: text on a solid background on the left, product photo on
// the right fading into the page. On mobile the photo goes on top and the
// text below, so the text never sits on the image.
export function Hero({
	image,
	eyebrow = "Doble Eje Tools",
	title = "Herramientas profesionales para cada desafío",
	subtitle = "Taladros, amoladoras, llaves y accesorios de alto rendimiento para talleres, obras y profesionales.",
	primaryAction = { label: "Ver catálogo", to: PATHS.catalog },
	secondaryAction = { label: "Solicitar cotización", to: PATHS.contact },
	theme,
}: HeroProps) {
	return (
		<section className={styles.hero} data-bs-theme={theme} aria-labelledby="hero-title">
			<div className={styles.media}>
				<img
					className={styles.image}
					src={image.src}
					srcSet={image.srcSet}
					sizes={image.sizes}
					alt={image.alt ?? ""}
					fetchPriority="high"
					decoding="async"
				/>
			</div>

			<Container className={styles.content}>
				<Row>
					<Col xs={12} lg={6} xl={5}>
						<div className={styles.brand}>
							{/* Two versions of the logo: CSS shows the one that fits the theme. */}
							<img className={styles.logoLight} src={logoForLight} alt="" width={41} height={48} />
							<img className={styles.logoDark} src={logoForDark} alt="" width={41} height={48} />
							<p className={styles.eyebrow}>{eyebrow}</p>
						</div>
						<h1 id="hero-title" className={styles.title}>
							{title}
						</h1>
						<p className={styles.subtitle}>{subtitle}</p>

						<div className={styles.actions}>
							<Link to={primaryAction.to} className="btn btn-primary btn-lg">
								{primaryAction.label}
							</Link>
							{secondaryAction && (
								<Link to={secondaryAction.to} className={`btn btn-lg ${styles.secondary}`}>
									{secondaryAction.label}
								</Link>
							)}
						</div>

					</Col>
				</Row>
			</Container>
		</section>
	);
}