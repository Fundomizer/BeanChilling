// The only shape a tree's QR code is ever generated in (CoffeeTree.to_dict on
// the backend: f"TREE-{self.tree_id}") -- anything else isn't one of ours, so
// the scanner says so rather than failing silently.
const TREE_CODE = /^TREE-(\d+)$/;

/** The tree id a scanned QR value carries, or null if it isn't a BeanChilling tree code. */
export function parseTreeCode(value: string): string | null {
    const match = TREE_CODE.exec(value.trim());
    return match ? match[1] : null;
}
