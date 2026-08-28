import { useState } from 'react';
import { Image, ImageSourcePropType, View } from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';
import { AppTextInputStyle } from '../../styles/wrappers/appTextInputStyle';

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
            cursorColor='black'
            underlineColor='transparent'
            activeUnderlineColor='transparent'
            left={
                leftIcon ? (
                    <TextInput.Icon
                        icon={() => (
                            <View style={AppTextInputStyle.leftIconWrapper}>
                                <Image source={leftIcon} style={AppTextInputStyle.leftIcon} resizeMode="contain" />
                            </View>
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
                        style={AppTextInputStyle.rightIconWrapper}
                    />
                ) : undefined
            }
        />
    );
}
