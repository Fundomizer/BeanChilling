import { Pressable, Text, View } from 'react-native';
import { sectionHeadingStyles } from '../../styles/common/sectionHeadingStyle';

type SectionHeadingAction = {
    label: string
    onPress: () => void
}

interface SectionHeadingProps {
    title: string;
    /** Optional trailing link, e.g. "Nearby Farms >" on Farm Overview. */
    action?: SectionHeadingAction;
}

/** Section label above a block of content. */
export default function SectionHeading({ title, action }: SectionHeadingProps) {
    return (
        <View style={sectionHeadingStyles.container}>
            <Text style={sectionHeadingStyles.title}>{title}</Text>
            {action && (
                <Pressable onPress={action.onPress} hitSlop={8} accessibilityRole="button">
                    <Text style={sectionHeadingStyles.action}>{action.label}</Text>
                </Pressable>
            )}
        </View>
    )
}
