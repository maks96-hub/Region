/** Путь к файлу из папки public с учётом базового адреса сборки */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`
