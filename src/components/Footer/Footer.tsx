import { Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import logoDark from "@/assets/brand/logo-dark.svg";
import logoLight from "@/assets/brand/logo-light.svg";
import { PATHS } from "@/router/paths";
import {
	ClockIcon,
	FacebookIcon,
	InstagramIcon,
	MailIcon,
	PhoneIcon,
	PinIcon,
	WhatsappIcon,
	XIcon,
} from "./FooterIcons";
import "./Footer.css";

const LINKS = [
	{ to: PATHS.home, label: "Inicio" },
	{ to: PATHS.catalog, label: "Catálogo" },
	{ to: PATHS.about, label: "Nosotros" },
	{ to: PATHS.contact, label: "Contacto" },
];

const SOCIALS = [
	{ href: "https://instagram.com/", label: "Instagram", Icon: InstagramIcon },
	{ href: "https://facebook.com/", label: "Facebook", Icon: FacebookIcon },
	{ href: "https://x.com/", label: "X", Icon: XIcon },
	{ href: "https://wa.me/5493810000000", label: "WhatsApp", Icon: WhatsappIcon },
];

export function Footer() {
	const year = new Date().getFullYear();

	return (
		<footer className="site-footer">
			{/* Logo decorativo de fondo: se muestra el que corresponde a cada modo */}
			<img src={logoDark} alt="" aria-hidden="true" className="site-footer__watermark only-light" />
			<img src={logoLight} alt="" aria-hidden="true" className="site-footer__watermark only-dark" />

			<Container className="site-footer__inner">
				<Row className="gy-4 gx-lg-5">
					{/* Marca */}
					<Col xs={12} md={6} lg={4}>
						<Link to={PATHS.home} className="site-footer__brand">
							<img src={logoDark} alt="Doble Eje Tools" className="site-footer__logo only-light" />
							<img src={logoLight} alt="Doble Eje Tools" className="site-footer__logo only-dark" />
						</Link>
						<p className="site-footer__desc">
							Herramientas para cada desafío. Calidad, asesoramiento real y compra simple
							desde Tucumán.
						</p>
						<div className="site-footer__socials">
							{SOCIALS.map(({ href, label, Icon }) => (
								<a
									key={label}
									href={href}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={label}
									className="site-footer__social"
								>
									<Icon />
								</a>
							))}
						</div>
					</Col>

					{/* Enlaces rápidos */}
					<Col xs={12} md={6} lg={3}>
						<h2 className="site-footer__title">Enlaces rápidos</h2>
						<ul className="site-footer__list">
							{LINKS.map((link) => (
								<li key={link.to}>
									<Link to={link.to} className="site-footer__link">
										{link.label}
									</Link>
								</li>
							))}
						</ul>
					</Col>

					{/* Contacto (TODO: poner los datos reales) */}
					<Col xs={12} md={12} lg={5}>
						<h2 className="site-footer__title">Contacto</h2>
						<ul className="site-footer__list site-footer__contact">
							<li>
								<MailIcon />
								<a href="mailto:contacto@dobleeje.com" className="site-footer__link">
									contacto@dobleeje.com
								</a>
							</li>
							<li>
								<PhoneIcon />
								<a href="tel:+543810000000" className="site-footer__link">
									+54 381 000-0000
								</a>
							</li>
							<li>
								<PinIcon />
								<span>San Miguel de Tucumán, Argentina</span>
							</li>
							<li>
								<ClockIcon />
								<span>Lunes a viernes, 9:00 a 18:00</span>
							</li>
						</ul>
					</Col>
				</Row>

				<div className="site-footer__bottom">
					<small>© {year} Zeta Multimedia. Todos los derechos reservados.</small>
					<small>
						Hecho por <span className="site-footer__accent">Zeta Multimedia</span> en Argentina
					</small>
				</div>
			</Container>
		</footer>
	);
}