import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { formFieldStyles } from '../../styles/common/formFieldStyle';

interface FormFieldProps {
    label: string;
    children: ReactNode;
}

/**
 * A labelled form control.
 *
 * The designs put a label above every input on the edit, add-farm, records and
 * change-password screens, so the pairing lives here rather than in each one.
 */
export default function FormField({ label, children }: FormFieldProps) {
    return (
        <View style={formFieldStyles.field}>
            <Text style={formFieldStyles.label}>{label}</Text>
            {children}
        </View>
    );
}
