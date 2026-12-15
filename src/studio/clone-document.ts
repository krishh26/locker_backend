export function remintStudioDocument(
    source: Record<string, unknown>,
    name: string,
): Record<string, unknown> {
    const stamp = Date.now()
    const pages = Array.isArray(source.pages)
        ? (source.pages as Array<Record<string, unknown>>).map((page, pageIndex) => {
            const elements = Array.isArray(page.elements)
                ? (page.elements as Array<Record<string, unknown>>).map((element, elementIndex) => ({
                    ...element,
                    id: `el-${stamp}-${pageIndex}-${elementIndex}-${Math.random().toString(16).slice(2, 8)}`,
                }))
                : []
            const guides = Array.isArray(page.guides)
                ? (page.guides as Array<Record<string, unknown>>).map((guide, guideIndex) => ({
                    ...guide,
                    id: `guide-${stamp}-${pageIndex}-${guideIndex}-${Math.random().toString(16).slice(2, 8)}`,
                }))
                : undefined
            return {
                ...page,
                id: `page-${stamp}-${pageIndex}-${Math.random().toString(16).slice(2, 8)}`,
                elements,
                ...(guides ? { guides } : {}),
            }
        })
        : []

    return {
        ...source,
        id: `design-${stamp}-${Math.random().toString(16).slice(2, 8)}`,
        name,
        pages,
    }
}
