import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { Image, Pressable, Text, View } from 'react-native';
import { COLORS } from '../../styles/theme';
import { photoSlotStyles as styles } from '../../styles/farm/photoSlotStyle';

export type PhotoSource = 'camera' | 'gallery';

interface PhotoSlotProps {
    /** The photo picked so far, if any. */
    uri: string | null;
    /** What the photo is of, for screen readers: "tree", "leaf". */
    subject: string;
    onPick: (source: PhotoSource) => void;
    disabled?: boolean;
    /** Outlines the slot in red: it's required and still empty. */
    invalid?: boolean;
}

/**
 * One photo in the Add Tree sheet, taken with the camera or chosen from the
 * gallery (thesis Figure 16 offers both). The two choices are buttons you can
 * see rather than a menu behind a tap: side by side while the slot is empty,
 * and as small chips over the preview once it isn't, so the sheet doesn't
 * grow taller and push Save Tree off a small screen.
 */
export default function PhotoSlot({ uri, subject, onPick, disabled = false, invalid = false }: PhotoSlotProps) {
    if (!uri) {
        return (
            <View style={[styles.box, invalid && styles.invalid]}>
                <View style={styles.emptyActions}>
                    <SourceButton label="Take photo" icon="camera-outline" a11y={`Take the ${subject} photo`} onPress={() => onPick('camera')} disabled={disabled} />
                    <SourceButton label="Gallery" icon="image-outline" a11y={`Choose the ${subject} photo from the gallery`} onPress={() => onPick('gallery')} disabled={disabled} />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.box}>
            <Image source={{ uri }} style={styles.preview} accessible accessibilityRole="image" accessibilityLabel={`The ${subject} photo`} />
            <View style={styles.chips}>
                <SourceButton label="Retake" icon="camera-outline" a11y={`Retake the ${subject} photo`} onPress={() => onPick('camera')} disabled={disabled} chip />
                <SourceButton label="Gallery" icon="image-outline" a11y={`Choose another ${subject} photo from the gallery`} onPress={() => onPick('gallery')} disabled={disabled} chip />
            </View>
        </View>
    );
}

function SourceButton({
    label,
    icon,
    a11y,
    onPress,
    disabled,
    chip = false,
}: {
    label: string;
    icon: string;
    /** What a screen reader says, e.g. "Choose the leaf photo from the gallery". */
    a11y: string;
    onPress: () => void;
    disabled: boolean;
    chip?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            // Chips are drawn smaller than 48dp; the hit area isn't
            hitSlop={chip ? 6 : 0}
            accessibilityRole="button"
            accessibilityLabel={a11y}
            style={[chip ? styles.chip : styles.button, disabled && styles.disabled]}
        >
            <MaterialDesignIcons name={icon as never} size={16} color={chip ? COLORS.rdTextInverse : COLORS.rdPrimary} />
            <Text style={chip ? styles.chipLabel : styles.buttonLabel}>{label}</Text>
        </Pressable>
    );
}
