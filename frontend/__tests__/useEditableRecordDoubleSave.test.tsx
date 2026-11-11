import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { useEditableRecord } from '../src/hooks/useEditableRecord';

/** QA 2026-11-09 B6: three taps in one frame made two harvest records. */
const load = async () => ({ kg: 1 });

test('taps that land before the first save finishes save once', async () => {
    let finish: () => void = () => undefined;
    const save = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    let hook!: ReturnType<typeof useEditableRecord<{ kg: number }>>;
    function Probe() {
        hook = useEditableRecord({ load, save, loadError: 'x', saveError: 'y' });
        return null;
    }
    await ReactTestRenderer.act(async () => { ReactTestRenderer.create(<Probe />); });

    let results: boolean[] = [];
    await ReactTestRenderer.act(async () => {
        const all = Promise.all([hook.save(), hook.save(), hook.save()]);
        finish();
        results = await all;
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(results).toEqual([true, false, false]);

    // and a later save still works
    await ReactTestRenderer.act(async () => { const again = hook.save(); finish(); await again; });
    expect(save).toHaveBeenCalledTimes(2);
});
