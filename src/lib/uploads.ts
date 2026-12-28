const MAX_BYTES = 10 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif',
    'application/pdf': 'pdf'
}

export interface FileProblem {
    ar: string
    fr: string
}

const WRONG_TYPE: FileProblem = {
    ar: 'نوع الملف غير مدعوم. استخدم JPG أو PNG أو PDF.',
    fr: "Ce type de fichier n'est pas accepté. Utilisez JPG, PNG ou PDF.",
}
const TOO_BIG: FileProblem = {
    ar: 'حجم الملف كبير جداً. الحد الأقصى هو 10MB.',
    fr: 'Le fichier est trop lourd. La limite est de 10 Mo.',
}

/** Why a customer file cannot be uploaded, or null when it is fine. */
export function fileProblem(file: File): FileProblem | null {
    if (!EXTENSIONS[file.type]) return WRONG_TYPE
    if (file.size > MAX_BYTES) return TOO_BIG
    return null
}

export function safeExtension(file: File): string {
    return EXTENSIONS[file.type] ?? 'bin'
}
