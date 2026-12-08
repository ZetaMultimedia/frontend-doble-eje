import { Card, Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import logo from "@/assets/brand/logo-dark.svg";
import { PATHS } from "@/router/paths";

// Generic copy approved for now; replace it with the brand's real story when
// the team has it (card 13 - Page/About).
const OFFERS = [
	{
		title: "Herramientas para cada trabajo",
		text: "Manuales, eléctricas y accesorios para profesionales y para quienes se animan a hacerlo en casa.",
	},
	{
		title: "Asesoramiento real",
		text: "Te ayudamos a elegir lo que necesitás para tu proyecto, sin vueltas y sin venderte de más.",
	},
	{
		title: "Compra simple",
		text: "Encontrás todo en el catálogo online, pagás de forma segura y seguís tu pedido en todo momento.",
	},
];

const VALUES = [
	{ title: "Calidad", text: "Elegimos productos que duran y rinden en el trabajo de todos los días." },
	{ title: "Honestidad", text: "Precios claros y recomendaciones pensadas para tu necesidad." },
	{ title: "Cercanía", text: "Somos de Tucumán y atendemos como nos gusta que nos atiendan." },
	{ title: "Compromiso", text: "Acompañamos cada compra antes, durante y después." },
];

export function AboutPage() {
	return (
		<>
			<section className="py-5 bg-body-tertiary border-bottom">
				<Container>
					<Row className="align-items-center g-4">
						<Col xs={12} md={4} className="text-center">
							<img
								src={logo}
								alt="Doble Eje Tools"
								className="img-fluid"
								style={{ maxHeight: 220 }}
								width={188}
								height={220}
							/>
						</Col>
						<Col xs={12} md={8}>
							<p className="text-uppercase fw-semibold text-body-secondary mb-2">
								Nosotros
							</p>
							<h1 className="display-5 mb-3">
								DOBLE EJE <span className="text-brand">TOOLS</span>
							</h1>
							<p className="lead mb-0">Herramientas para cada desafío.</p>
						</Col>
					</Row>
				</Container>
			</section>

			<section className="py-5">
				<Container>
					<Row className="justify-content-center">
						<Col lg={8}>
							<h2 className="mb-3">Quiénes somos</h2>
							<p className="fs-5">
								Doble Eje Tools nació en 2026 en Yerba Buena, Tucumán, con una idea
								simple: que conseguir la herramienta indicada sea fácil, rápido y
								confiable.
							</p>
							<p className="text-body-secondary mb-0">
								Entendemos lo que pide cada trabajo, desde un arreglo en casa hasta
								una obra profesional, y armamos nuestro catálogo pensando en eso.
							</p>
						</Col>
					</Row>
				</Container>
			</section>

			<section className="py-5 bg-body-tertiary border-top border-bottom">
				<Container>
					<h2 className="mb-4 text-center">Qué ofrecemos</h2>
					<Row xs={1} md={3} className="g-4">
						{OFFERS.map((offer) => (
							<Col key={offer.title}>
								<Card className="h-100 border-0 shadow-sm">
									<Card.Body>
										<Card.Title as="h3" className="h5">
											{offer.title}
										</Card.Title>
										<Card.Text className="text-body-secondary">{offer.text}</Card.Text>
									</Card.Body>
								</Card>
							</Col>
						))}
					</Row>
				</Container>
			</section>

			<section className="py-5">
				<Container>
					<h2 className="mb-4 text-center">Nuestros valores</h2>
					<Row xs={1} sm={2} lg={4} className="g-4">
						{VALUES.map((value) => (
							<Col key={value.title}>
								<div className="h-100 border-start border-4 border-primary ps-3">
									<h3 className="h5">{value.title}</h3>
									<p className="text-body-secondary mb-0">{value.text}</p>
								</div>
							</Col>
						))}
					</Row>
				</Container>
			</section>

			<section className="py-5 bg-body-tertiary border-top">
				<Container className="text-center">
					<h2 className="mb-3">¿Listo para tu próximo proyecto?</h2>
					<p className="text-body-secondary mb-4">
						Mirá el catálogo y encontrá la herramienta que necesitás.
					</p>
					<div className="d-flex flex-wrap justify-content-center gap-3">
						<Link to={PATHS.catalog} className="btn btn-primary btn-lg">
							Ver catálogo
						</Link>
						<Link to={PATHS.contact} className="btn btn-outline-primary btn-lg">
							Contactanos
						</Link>
					</div>
				</Container>
			</section>
		</>
	);
}
