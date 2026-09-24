import { useEffect, useState } from 'react';
import { Connectivity, getConnectivity, subscribeConnectivity } from '../services/offline/connectivity';

/** Whether the server can be reached, kept current as requests succeed or fail. */
export function useConnectivity(): Connectivity {
    const [state, setState] = useState<Connectivity>(getConnectivity())

    // Re-read on subscribe too, in case it changed between render and effect
    useEffect(() => {
        setState(getConnectivity())
        return subscribeConnectivity(setState)
    }, [])

    return state
}
