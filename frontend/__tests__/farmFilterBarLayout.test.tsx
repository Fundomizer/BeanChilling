import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { ScrollView, StyleSheet } from 'react-native';
import FarmFilterBar from '../src/components/roaster/FarmFilterBar';
import { farmFilterBarStyles } from '../src/styles/roaster/farmFilterBarStyle';

/**
 * QA 2026-11-10 U12/U13: the Harvest month picker ran past the screen edge
 * (border cut) and picking Arabica/Robusta pushed it further.
 */
jest.mock('react-native-element-dropdown', () => ({ Dropdown: () => null }));

function render(variety: 'arabica' | null) {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
        tree = ReactTestRenderer.create(
            <FarmFilterBar filters={{ query: '', variety } as never} onChange={() => undefined} month={null} onMonthChange={() => undefined} />,
        );
    });
    return tree;
}

test('the chip row wraps instead of scrolling sideways past the gutter', () => {
    expect(render(null).root.findAllByType(ScrollView)).toHaveLength(0);
    const row = StyleSheet.flatten(farmFilterBarStyles.chips) as Record<string, unknown>;
    expect(row.flexWrap).toBe('wrap');
});

test('the month picker has no fixed width', () => {
    const month = StyleSheet.flatten(farmFilterBarStyles.month) as Record<string, unknown>;
    expect(month.width).toBeUndefined();
    expect(month.flexGrow).toBe(1);
});

test('an unpicked chip hides its tick (round 2: "transparent" was drawn dark)', () => {
    const ticks = render(null).root.findAll((node) => node.props.name === 'check' && node.props.size === 18);
    expect(ticks.length).toBeGreaterThan(0);
    // The outermost icon element carries the style the bar gives it
    const opacities = ticks.map((tick) => (StyleSheet.flatten(tick.props.style) as { opacity?: number } | undefined)?.opacity).filter((o) => o !== undefined);
    expect(opacities).toContain(0);
    expect(opacities).not.toContain(1);
});

test('picking a chip does not add an icon (its width stays the same)', () => {
    const icons = (variety: 'arabica' | null) =>
        render(variety).root.findAll((node) => node.props.name === 'check' && node.props.size === 18).length;
    expect(icons(null)).toBeGreaterThan(0);
    expect(icons('arabica')).toBe(icons(null));
});
