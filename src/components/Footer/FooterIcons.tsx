
type IconProps = { size?: number };

const base = (size: number) => ({
	width: size,
	height: size,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 1.8,
	strokeLinecap: "round" as const,
	strokeLinejoin: "round" as const,
	"aria-hidden": true,
});

export const InstagramIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<rect x="3" y="3" width="18" height="18" rx="5" />
		<circle cx="12" cy="12" r="4" />
		<circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
	</svg>
);

export const FacebookIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H6.5v3.5H9V21h3.5v-8.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" />
	</svg>
);

export const XIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<path d="M4 4l16 16M20 4 4 20" />
	</svg>
);

export const WhatsappIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z" />
		<path d="M9.5 9.5c0 2.5 2.5 5 5 5l1-1.2-1.8-.8-.8.8a4 4 0 0 1-2.2-2.2l.8-.8-.8-1.8z" />
	</svg>
);

export const MailIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<rect x="3" y="5" width="18" height="14" rx="2" />
		<path d="m3 7 9 6 9-6" />
	</svg>
);

export const PhoneIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
	</svg>
);

export const ClockIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</svg>
);

export const PinIcon = ({ size = 18 }: IconProps) => (
	<svg {...base(size)}>
		<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
		<circle cx="12" cy="9" r="2.5" />
	</svg>
);