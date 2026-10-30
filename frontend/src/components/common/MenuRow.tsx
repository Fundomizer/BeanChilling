import { Pressable, Text, View } from 'react-native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { menuRowStyles as styles } from '../../styles/common/menuRowStyle';
import { COLORS } from '../../styles/theme';

interface MenuRowProps {
    title: string;
    /** A second line under the title. */
    detail?: string;
    /** Material Design Icons name, drawn in the primary brown. */
    icon: string;
    onPress?: () => void;
    /** Draws the rule above a row that follows another in the same card. */
    rule?: boolean;
    /** A chevron at the end, for a row that opens another screen. */
    chevron?: boolean;
}

/** A row in a white card of rows (Profile, Settings): icon, title, detail, chevron. */
export default function MenuRow({ title, detail, icon, onPress, rule = false, chevron = false }: MenuRowProps) {
    const content = (
        <>
            <MaterialDesignIcons name={icon as never} size={24} color={COLORS.rdPrimary} />
            <View style={styles.text}>
                <Text style={roasterStyles.titleSmall}>{title}</Text>
                {detail ? <Text style={roasterStyles.bodySecondary}>{detail}</Text> : null}
            </View>
            {chevron && <MaterialDesignIcons name="chevron-right" size={24} color={COLORS.rdTextSecondary} />}
        </>
    );
    if (!onPress) return <View style={[styles.row, rule && roasterStyles.factRowRule]}>{content}</View>;
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, rule && roasterStyles.factRowRule, pressed && styles.pressed]}
        >
            {content}
        </Pressable>
    );
}
