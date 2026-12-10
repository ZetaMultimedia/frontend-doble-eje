import heroLarge from "@/assets/hero/hero-tools-1536.webp";
import heroSmall from "@/assets/hero/hero-tools-768.webp";
import { Hero } from "@/components/Hero/Hero";

export function HomePage() {
	return (
		<Hero
			image={{
				src: heroLarge,
				srcSet: `${heroSmall} 768w, ${heroLarge} 1536w`,
				sizes: "100vw",
			}}
		/>
	);
}