import { ReactElement, ReactNode } from 'react';
import { FlatList, Text, View } from 'react-native';
import ScreenHeader from './ScreenHeader';
import AsyncState from './AsyncState';
import { listScreenStyles } from '../../styles/common/listScreenStyle';

type ListScreenProps<T> = {
    title: string
    onBack: () => void
    /** Passed to the header's trailing slot, e.g. My Farm's add button. */
    headerRight?: ReactNode
    /** Sits above the first row, e.g. the Harvesting "Records" heading. */
    header?: ReactNode
    items: T[] | null
    loading: boolean
    error?: string | null
    onRetry?: () => void
    keyExtractor: (item: T) => string
    renderItem: (item: T) => ReactElement
    /** Shown under the list. The designs use it as an end-of-list marker. */
    footerText?: string
}

/**
 * The banded-list screen shape used by Notifications, Activity Logs and My
 * Farm: a back header, the async states, rows, and a closing note.
 *
 * Only the title, the data and the row rendering differ between them, so those
 * are the props.
 */
export default function ListScreen<T>({
    title,
    onBack,
    headerRight,
    header,
    items,
    loading,
    error = null,
    onRetry,
    keyExtractor,
    renderItem,
    footerText,
}: ListScreenProps<T>) {
    return (
        <View style={listScreenStyles.root}>
            <ScreenHeader title={title} left="back" onLeftPress={onBack} right={headerRight} />

            <AsyncState loading={loading} error={error} onRetry={onRetry} hasData={Boolean(items)}>
                <FlatList
                    data={items ?? []}
                    keyExtractor={keyExtractor}
                    renderItem={({ item }) => renderItem(item)}
                    ListHeaderComponent={header ? <>{header}</> : undefined}
                    ListFooterComponent={
                        footerText ? <Text style={listScreenStyles.footer}>{footerText}</Text> : undefined
                    }
                    contentContainerStyle={listScreenStyles.list}
                />
            </AsyncState>
        </View>
    )
}
