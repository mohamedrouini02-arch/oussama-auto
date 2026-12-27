const MAX_BYTES = 10 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif',
    'application/pdf': 'pdf'
}

/** Why a customer file cannot be uploaded, or null when it is fine. */
export function fileProblem(file: File): string | null {
    if (!EXTENSIONS[file.type]) return 'نوع الملف غير مدعوم. استخدم JPG أو PNG أو PDF.'
    if (file.size > MAX_BYTES) return 'حجم الملف كبير جداً. الحد الأقصى هو 10MB.'
    return null
}

export function safeExtension(file: File): string {
    return EXTENSIONS[file.type] ?? 'bin'
}
