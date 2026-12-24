/** Prefix a public asset with Vite's base so the build also works from a sub-folder. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
