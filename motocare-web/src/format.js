export function money(value) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value) + ' RWF'
}
