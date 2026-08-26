import { useState } from 'react';
import { Image, ImageSourcePropType } from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';
import { AppTextInputStyle } from '../../styles/formStyles/AppTextInputStyle';

interface AppTextInputProps extends Omit<TextInputProps, 'left' | 'right' | 'secureTextEntry'> {
    leftIcon?: ImageSourcePropType;
    isSensitive?: boolean; // true for passwords or other fields that should be maskable
}

export default function AppTextInput({
    leftIcon,
    isSensitive = false,
    ...textInputProps
}: AppTextInputProps) {
    const [isHidden, setIsHidden] = useState(isSensitive);

    return (
        <TextInput
            style={AppTextInputStyle.input}
            {...textInputProps}
            secureTextEntry={isSensitive && isHidden}
            underlineColor='transparent'
            left={
                leftIcon ? (
                    <TextInput.Icon
                        icon={() => (
                            <Image source={leftIcon} style={AppTextInputStyle.leftIcon} resizeMode="contain" />
                        )}
                    />
                ) : undefined
            }
            right={
                isSensitive ? (
                    <TextInput.Icon
                        icon={isHidden ? 'eye-off' : 'eye'}
                        onPress={() => setIsHidden((prev) => !prev)}
                        forceTextInputFocus={false}
                    />
                ) : undefined
            }
        />
    );
}
