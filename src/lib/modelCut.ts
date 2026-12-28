const CUTOUTS = [
    'chevrolet-spark', 'hyundai-casper', 'hyundai-elantra', 'hyundai-santafe', 'hyundai-tucson', 'hyundai-venue',
    'kia-k3', 'kia-k5', 'kia-morning', 'kia-seltos', 'kia-sorento', 'kia-sportage', 'renault-arkana',
]

/** The car without its background, when we have it. Models added later from the app show their normal photo. */
export function modelCutout(image: string): string | undefined {
    const folder = image.match(/\/cars\/([^/]+)\//)?.[1]
    return folder && CUTOUTS.includes(folder) ? `/models-cut/${folder}.webp` : undefined
}
