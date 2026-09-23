import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { formFieldStyles } from '../../styles/common/formFieldStyle';

interface FormFieldProps {
    label: string;
    /** Marks the label, so the user knows before they try to save. */
    required?: boolean;
    /** Shown under the control once a save has been attempted. */
    error?: string | null;
    /** A second line under the label saying what the field expects. */
    hint?: string;
    children: ReactNode;
}

/**
 * A labelled form control.
 *
 * The designs put a label above every input on the edit, add-farm, records and
 * change-password screens, so the pairing lives here rather than in each one.
 */
export default function FormField({ label, required, error, hint, children }: FormFieldProps) {
    return (
        <View style={formFieldStyles.field}>
            <Text style={formFieldStyles.label}>
                {label}
                {required && <Text style={formFieldStyles.requiredMark}> *</Text>}
            </Text>

            {hint && <Text style={formFieldStyles.hint}>{hint}</Text>}

            {children}

            {error && <Text style={formFieldStyles.error}>{error}</Text>}
        </View>
    );
}
