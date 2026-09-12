import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { FAB, Portal, Provider } from 'react-native-paper';
import { Plus, MapPin, Camera } from 'lucide-react-native';

export interface TreeFabMenuProps {
    onManualGeotag: () => void;
    onScanLeaf: () => void;
}

function MainIcon({ color, size }: { color: string; size: number }) {
    return <Plus color={color} size={size} />;
}

function ManualGeotagIcon({ color, size }: { color: string; size: number }) {
    return <MapPin color={color} size={size} />;
}

function ScanLeafIcon({ color, size }: { color: string; size: number }) {
    return <Camera color={color} size={size} />;
}

export default function MapFabMenu({
    onManualGeotag,
    onScanLeaf,
}: TreeFabMenuProps) {
    const [open, setOpen] = useState(false);
    return (
            <Portal>
                <FAB.Group
                    open={open}
                    visible
                    icon={MainIcon}
                    fabStyle={styles.fab}
                    color={styles.fabIconColor.color}
                    backdropColor={styles.backdrop.backgroundColor}
                    onStateChange={({ open }) => setOpen(open)}
                    actions={[
                        {
                            icon: ManualGeotagIcon,
                            label: 'Manual Geotagging',
                            style: styles.actionButton,
                            labelStyle: styles.actionLabel,
                            onPress: onManualGeotag,
                        },
                        {
                            icon: ScanLeafIcon,
                            label: 'Scan Leaf',
                            style: styles.actionButton,
                            labelStyle: styles.actionLabel,
                            onPress: onScanLeaf,
                        },
                    ]}
                />
            </Portal>
        
    );
}

const styles = StyleSheet.create({ // TODO move this to an external file sheet
    fab: {
        backgroundColor: '#3C5A45',
        marginBottom: 100, // Use this to control the position
    },
    fabIconColor: {
        color: '#FFFFFF',
    },
    backdrop: {
        backgroundColor: 'transparent',
    },
    actionButton: {
        backgroundColor: '#FBF8F2',
    },
    actionLabel: {
        color: '#2E2B26',
        fontWeight: '600',
    },
});