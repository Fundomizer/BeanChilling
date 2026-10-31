import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons';
import AsyncState from '../../components/common/AsyncState';
import ScreenHeader from '../../components/common/ScreenHeader';
import { useActivityLogs } from '../../hooks/useActivityLogs';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';
import { resolveActivityIcon } from '../../assets/activityCategories';
import { activityLogLines } from '../../utils/activityPreview';
import { formatRelativeTime } from '../../utils/formatRelativeTime';
import { roasterStyles } from '../../styles/roaster/roasterStyles';
import { activityLogStyles as styles } from '../../styles/home/activityLogStyle';
import { COLORS } from '../../styles/theme';

/** Activity log (Figma "Activity log"), opened from Profile: one card of what happened, newest first. */
export default function ActivityLogScreen() {
    const navigation = useNavigation()
    const { data, loading, error, reload } = useActivityLogs()
    const bottomSpace = useBottomSafeSpace()

    return (
        <View style={roasterStyles.screen}>
            <ScreenHeader title="Activity log" left="back" variant="appBar" onLeftPress={() => navigation.goBack()} />
            <AsyncState loading={loading} error={error} onRetry={reload} hasData={Boolean(data)}>
                <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 16 + bottomSpace }]}>
                    {(data ?? []).length > 0 && (
                        <View style={roasterStyles.card}>
                            {(data ?? []).map((item, index) => (
                                <View key={item.id} style={[styles.row, index > 0 && roasterStyles.factRowRule]}>
                                    <MaterialDesignIcons name={resolveActivityIcon(item.category) as never} size={24} color={COLORS.rdText} />
                                    <View style={styles.text}>
                                        <Text style={roasterStyles.titleSmall}>{activityLogLines(item).headline}</Text>
                                        {activityLogLines(item).detail ? <Text style={roasterStyles.bodySecondary}>{activityLogLines(item).detail}</Text> : null}
                                        <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                    {(data ?? []).length === 0 && (
                        <Text style={styles.caughtUp}>Nothing yet. Farms, trees and harvests you add show up here.</Text>
                    )}
                </ScrollView>
            </AsyncState>
        </View>
    )
}
