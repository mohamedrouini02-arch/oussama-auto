export interface Photo {
    /** JPEG in base64, large enough to read the text of a phone screenshot */
    full: string
    /** Small data URL to show in the chat */
    thumbnail: string
}

const FULL_EDGE = 1568
const THUMBNAIL_EDGE = 320

function shrink(image: HTMLImageElement, edge: number, quality: number): string {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot resize pictures')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', quality)
}

/** Fails when the file is not a picture this browser can open. */
export async function readPhoto(file: File): Promise<Photo> {
    const url = URL.createObjectURL(file)
    try {
        const image = new Image()
        image.src = url
        await image.decode()
        return {
            full: shrink(image, FULL_EDGE, 0.85).split(',')[1],
            thumbnail: shrink(image, THUMBNAIL_EDGE, 0.7),
        }
    } finally {
        URL.revokeObjectURL(url)
    }
}
