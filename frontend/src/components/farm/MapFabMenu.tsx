import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import React, { useState } from 'react';
import { FAB } from 'react-native-paper';
import { mapFabMenuStyles } from '../../styles/farm/mapFabMenuStyle';
import { COLORS } from '../../styles/theme';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

interface MapFabMenuProps {
    onScanQr: () => void;
    /**
     * Roasters can't add trees, so their menu is just the QR scanner -- a single
     * button rather than a menu with one item in it (thesis Figure 33).
     */
    scanQrOnly?: boolean;
    /** Starts the "Add Coffee Tree" flow (AddTreeSheet); named for the fallback it still offers, manual pin placement. */
    onManualGeotag?: () => void;
    onScanLeaf?: () => void;
    /** Starts tapping out the farm's outline; owners only. */
    onEditBoundary?: () => void;
}

// Paper resolves a bare string icon name (e.g. icon="plus") through a legacy
// vector-icons package that is NOT in package.json, so icon="plus" would
// render nothing - these render props return an MDI element directly instead.
function MainIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'plus' as never} size={size} color={color} />;
}

function AddTreeIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'map-marker-plus-outline' as never} size={size} color={color} />;
}

function ScanLeafIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'camera-outline' as never} size={size} color={color} />;
}

function BoundaryIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'vector-polygon' as never} size={size} color={color} />;
}

function ScanQrIcon({ color, size }: { color: string; size: number }) {
    return <MaterialDesignIcons name={'qrcode-scan' as never} size={size} color={color} />;
}

export default function MapFabMenu({
    onScanQr,
    scanQrOnly = false,
    onManualGeotag,
    onScanLeaf,
    onEditBoundary,
}: MapFabMenuProps) {
    const [open, setOpen] = useState(false);
    // Keeps the button the same distance above the map footer, which grows by this much
    const bottomSpace = useBottomSafeSpace();

    if (scanQrOnly) {
        return (
            <FAB
                icon={ScanQrIcon}
                label="Scan QR"
                color={COLORS.onTabBar}
                style={[mapFabMenuStyles.singleFab, { bottom: mapFabMenuStyles.singleFab.bottom + bottomSpace }]}
                onPress={onScanQr}
            />
        );
    }

    return (
        <FAB.Group
            open={open}
            visible
            icon={MainIcon}
            fabStyle={[mapFabMenuStyles.fab, { marginBottom: mapFabMenuStyles.fab.marginBottom + bottomSpace }]}
            color={COLORS.onTabBar}
            backdropColor="transparent"
            onStateChange={({ open }) => setOpen(open)}
            actions={[
                {
                    icon: AddTreeIcon,
                    label: 'Add Coffee Tree',
                    style: mapFabMenuStyles.actionButton,
                    containerStyle: mapFabMenuStyles.actionLabelContainer,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: () => onManualGeotag?.(),
                },
                {
                    icon: ScanLeafIcon,
                    label: 'Scan Leaf',
                    style: mapFabMenuStyles.actionButton,
                    containerStyle: mapFabMenuStyles.actionLabelContainer,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: () => onScanLeaf?.(),
                },
                {
                    icon: BoundaryIcon,
                    label: 'Edit Boundary',
                    style: mapFabMenuStyles.actionButton,
                    containerStyle: mapFabMenuStyles.actionLabelContainer,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: () => onEditBoundary?.(),
                },
                {
                    icon: ScanQrIcon,
                    label: 'Scan QR Code',
                    style: mapFabMenuStyles.actionButton,
                    containerStyle: mapFabMenuStyles.actionLabelContainer,
                    labelStyle: mapFabMenuStyles.actionLabel,
                    onPress: onScanQr,
                },
            ]}
        />
    );
}
