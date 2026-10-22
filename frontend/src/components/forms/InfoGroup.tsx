import { Children, Fragment, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

interface InfoGroupProps {
    /** Optional section header shown above the card, e.g. "Farm information". */
    title?: string;
    /** Rows to group. Falsy children (conditional rows) are skipped, and dividers are drawn between the rest. */
    children: ReactNode;
}

export function InfoGroup({ title, children }: InfoGroupProps) {
    const rows = Children.toArray(children);

    return (
        <View style={styles.group}>
            {title ? <Text style={styles.title}>{title}</Text> : null}

            <View style={styles.card}>
                {rows.map((row, index) => (
                    <Fragment key={index}>
                        {index > 0 && <View style={styles.divider} />}
                        {row}
                    </Fragment>
                ))}
            </View>
        </View>
    );
}

interface InfoRowProps {
    label: string;
    value: string;
    /** Optional left-side icon, rendered inside a rounded tile. */
    icon?: ReactNode;
    /** Monospaced value, handy for coordinates. */
    monospace?: boolean;
}

export function InfoRow({ label, value, icon, monospace = false }: InfoRowProps) {
    return (
        <View style={styles.row}>
            {icon ? <View style={styles.iconTile}>{icon}</View> : null}

            <View style={styles.textGroup}>
                <Text style={styles.label}>{label}</Text>
                <Text style={monospace ? styles.valueMonospace : styles.value}>{value}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    group: {
        marginBottom: 22,
    },
    title: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: '#8A8578',
        marginBottom: 8,
        marginLeft: 4,
    },
    card: {
        backgroundColor: '#FDFAF4',
        borderWidth: 1,
        borderColor: '#EAE3D4',
        borderRadius: 16,
        overflow: 'hidden',
    },
    divider: {
        height: 1,
        backgroundColor: '#EAE3D4',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    iconTile: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#E9E1D2',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    textGroup: {
        flex: 1,
    },
    label: {
        fontSize: 12,
        color: '#8A8578',
        marginBottom: 3,
    },
    value: {
        fontSize: 15,
        fontWeight: '700',
        lineHeight: 21,
        color: '#2E2B26',
    },
    valueMonospace: {
        fontFamily: 'monospace',
        fontSize: 15,
        fontWeight: '700',
        lineHeight: 21,
        color: '#2E2B26',
    },
});