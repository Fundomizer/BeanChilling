import { ReactElement, ReactNode } from 'react';
import { FlatList, Text, View } from 'react-native';
import ScreenHeader from './ScreenHeader';
import AsyncState from './AsyncState';
import { listScreenStyles } from '../../styles/common/listScreenStyle';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

type ListScreenProps<T> = {
    title: string
    /**
     * back for a pushed screen; none for a tab root, which has nothing on the
     * stack to pop.
     */
    left?: 'back' | 'none'
    onBack?: () => void
    /** Passed to the header; the redesigned screens left-align their title. */
    align?: 'center' | 'left'
    /** Passed to the header's trailing slot, e.g. My Farm's add button. */
    headerRight?: ReactNode
    /** Sits above the first row, e.g. the Harvesting "Records" heading; gets the screen gutter when rows bleed. */
    header?: ReactNode
    /** Inset pads the list into the screen gutter, for card-shaped rows. */
    contentInset?: 'bleed' | 'inset'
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
    left = 'back',
    onBack,
    align = 'center',
    headerRight,
    header,
    contentInset = 'bleed',
    items,
    loading,
    error = null,
    onRetry,
    keyExtractor,
    renderItem,
    footerText,
}: ListScreenProps<T>) {
    // So the last row can scroll clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace()
    
    return (
        <View style={listScreenStyles.root}>
            <ScreenHeader
                title={title}
                left={left}
                onLeftPress={onBack}
                right={headerRight}
                align={align}
            />

            <AsyncState loading={loading} error={error} onRetry={onRetry} hasData={Boolean(items)}>
                <FlatList
                    data={items ?? []}
                    keyExtractor={keyExtractor}
                    renderItem={({ item }) => renderItem(item)}
                    ListHeaderComponent={
                        header
                            ? <View style={contentInset === 'bleed' ? listScreenStyles.header : undefined}>{header}</View>
                            : undefined
                    }
                    ListFooterComponent={
                        footerText ? <Text style={listScreenStyles.footer}>{footerText}</Text> : undefined
                    }
                    contentContainerStyle={[
                        contentInset === 'inset' ? listScreenStyles.listInset : listScreenStyles.list,
                        {
                            paddingBottom:
                                (contentInset === 'inset' ? listScreenStyles.listInset.paddingBottom : 0) + bottomSpace,
                        },
                    ]}
                />
            </AsyncState>
        </View>
    )
}
