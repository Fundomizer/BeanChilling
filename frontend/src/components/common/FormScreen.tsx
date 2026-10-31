import { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import ScreenHeader from './ScreenHeader';
import AsyncState from './AsyncState';
import { formScreenStyles } from '../../styles/common/formScreenStyle';
import { useBottomSafeSpace } from '../../hooks/useBottomSafeSpace';

interface FormScreenProps {
    title: string;
    onBack: () => void;
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    hasData?: boolean;
    /** Why the last save failed. Shown under the fields so the form (and what was typed) stays. */
    saveError?: string | null;
    /** The labelled fields. */
    children: ReactNode;
    /**
     * The form's main action (Save, Send), fixed at the bottom of the screen so
     * it never scrolls out of reach on a long form.
     */
    actions?: ReactNode;
    /**
     * Rarer actions at the end of the fields (Delete farm, Delete harvest):
     * kept out of the fixed bar so they sit apart from Save.
     */
    endActions?: ReactNode;
}

/**
 * The form shape shared by Edit Information, Add and Edit Farm, and the
 * harvesting record forms: a back header, scrolling fields, and the main
 * button in a bar that stays put.
 */
export default function FormScreen({
    title,
    onBack,
    loading = false,
    error = null,
    onRetry,
    hasData = true,
    saveError = null,
    children,
    actions,
    endActions,
}: FormScreenProps) {
    // Keeps the fixed bar (or the last field, without one) clear of the phone's navigation bar
    const bottomSpace = useBottomSafeSpace()
    
    return (
        <View style={formScreenStyles.root}>
            <ScreenHeader title={title} left="back" variant="appBar" onLeftPress={onBack} />

            <AsyncState loading={loading} error={error} onRetry={onRetry} hasData={hasData}>
                <ScrollView
                    contentContainerStyle={[
                        formScreenStyles.content,
                        { paddingBottom: formScreenStyles.content.paddingBottom + (actions ? 0 : bottomSpace) },
                    ]}
                    keyboardShouldPersistTaps="handled"
                >
                    {children}

                    {!actions && saveError && <Text style={formScreenStyles.saveError}>{saveError}</Text>}

                    {endActions && <View style={formScreenStyles.endActions}>{endActions}</View>}
                </ScrollView>

                {actions && (
                    // The bar runs edge to edge; its buttons keep to the readable column
                    <View style={[formScreenStyles.footer, { paddingBottom: 12 + bottomSpace }]}>
                        <View style={formScreenStyles.footerInner}>
                            {/* Next to the button, where the user is looking when it fails */}
                            {saveError && <Text style={formScreenStyles.saveError}>{saveError}</Text>}
                            {actions}
                        </View>
                    </View>
                )}
            </AsyncState>
        </View>
    )
}
