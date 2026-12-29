export function documentUsesAsset(document: unknown, url: string, key?: string) {
    if (!url && !key) return false
    const text = JSON.stringify(document ?? "")
    return Boolean((url && text.includes(url)) || (key && text.includes(key)))
}
