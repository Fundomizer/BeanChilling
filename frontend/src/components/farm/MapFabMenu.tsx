import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import React, { useState } from 'react';
import { FAB } from 'react-native-paper';
import { mapFabMenuStyles } from '../../styles/farm/mapFabMenuStyle';
import { COLORS } from '../../styles/theme';

interface MapFabMenuProps {
    onManualGeotag: () => void;
    onScanLeaf: () => void;
}

// Paper resolves a bare string icon name (e.g. icon="plus") through a legacy
// vector-icons package that is NOT in package.json, so icon="plus" would
// render nothing - these render props return an MDI element directly instead.
function MainIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'plus' as never} size={size} color={color} />;
}

function ManualGeotagIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'map-marker-outline' as never} size={size} color={color} />;
}

function ScanLeafIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'camera-outline' as never} size={size} color={color} />;
}

export default function MapFabMenu({
    onManualGeotag,
    onScanLeaf,
}: MapFabMenuProps) {
    const [open, setOpen] = useState(false);
    return (
        <FAB.Group
            open={open}
            visible
            icon={MainIcon}
            fabStyle={mapFabMenuStyles.fab}
            color={COLORS.onTabBar}
            backdropColor="transparent"
            onStateChange={({ open }) => setOpen(open)}
            actions={[
                {
                    icon: ManualGeotagIcon,
                    label: 'Manual Geotagging',
                    style: mapFabMenuStyles.actionButton,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: onManualGeotag,
                },
                {
                    icon: ScanLeafIcon,
                    label: 'Scan Leaf',
                    style: mapFabMenuStyles.actionButton,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: onScanLeaf,
                },
            ]}
        />
    );
}
