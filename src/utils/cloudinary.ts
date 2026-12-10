export interface ResponsiveImage {
	src: string;
	srcSet: string;
	sizes: string;
}

export function cloudinaryImage(
	cloudName: string,
	publicId: string,
	widths: readonly number[] = [640, 960, 1440, 1920],
): ResponsiveImage {
	const url = (width: number) =>
		`https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
	const largest = widths.at(-1) ?? 1920;

	return {
		src: url(largest),
		srcSet: widths.map((width) => `${url(width)} ${width}w`).join(", "),
		sizes: "100vw",
	};
}