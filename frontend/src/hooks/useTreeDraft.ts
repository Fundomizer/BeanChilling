import { useEffect, useState } from 'react';
import { TreeDraft, getTreeDraft, subscribeTreeDraft } from '../services/drafts/treeDraft';

/** The unfinished tree on this phone, if any; updates as it is saved or cleared. */
export function useTreeDraft(): TreeDraft | null {
    const [draft, setDraft] = useState<TreeDraft | null>(null)
    useEffect(() => {
        let active = true
        getTreeDraft().then((value) => { if (active) setDraft(value) })
        const unsubscribe = subscribeTreeDraft(setDraft)
        return () => { active = false; unsubscribe() }
    }, [])
    return draft
}
