import { StyleSheet } from 'react-native';
import { COLORS, RD_SHAPE, TEXT_STYLES } from '../theme';

const AVATAR_SIZE = 44;

/** The map's Trees sheet and Selected tree sheet (Figma "Map · Trees sheet" / "Tree selected"). */
export const treeListSheetStyles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdropTouchable: {
        flex: 1,
    },
    sheet: {
        maxHeight: '75%',
        backgroundColor: COLORS.rdSurface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingTop: 10,
        elevation: 8,
    },
    dragHandle: {
        alignSelf: 'center',
        width: 32,
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.rdBorder,
        marginBottom: 14,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: RD_SHAPE.gutter,
        paddingBottom: 12,
    },
    title: {
        ...TEXT_STYLES.titleLarge,
        flex: 1,
        color: COLORS.rdText,
    },
    closeButton: {
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        borderRadius: RD_SHAPE.pill,
        backgroundColor: COLORS.rdPrimaryContainer,
    },
    closeLabel: {
        ...TEXT_STYLES.labelLarge,
        color: COLORS.rdOnPrimaryContainer,
    },
    list: {
        paddingHorizontal: RD_SHAPE.gutter,
    },
    selectedBody: {
        paddingHorizontal: RD_SHAPE.gutter,
        gap: 16,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.rdBorderSubtle,
    },
    rowPressed: {
        backgroundColor: COLORS.rdContainerHigh,
    },
    avatar: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarLabel: {
        ...TEXT_STYLES.labelMedium,
        fontWeight: '700',
        color: COLORS.rdOnPrimary,
    },
    details: {
        flex: 1,
    },
    pending: {
        ...TEXT_STYLES.labelSmall,
        color: COLORS.rdHarvest,
    },
    name: {
        ...TEXT_STYLES.tag,
        fontSize: 15,
        color: COLORS.rdText,
    },
    meta: {
        ...TEXT_STYLES.body,
        color: COLORS.rdTextSecondary,
    },
    locate: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    locateLabel: {
        ...TEXT_STYLES.labelMedium,
        color: COLORS.rdPrimary,
    },
    empty: {
        ...TEXT_STYLES.bodyLarge,
        color: COLORS.rdTextSecondary,
        textAlign: 'center',
        paddingHorizontal: 20,
        paddingVertical: 32,
    },
});
