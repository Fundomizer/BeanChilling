import { useBottomSafeSpace } from "@/hooks/useBottomSafeSpace";
import { StyleSheet } from "react-native";

const bottomSpace = useBottomSafeSpace();

export const guestFarmDetailsStyle = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#F3EEE3',
        paddingBottom: bottomSpace,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 12,
    },
    titleBlock: {
        marginBottom: 22,
    },
    farmName: {
        fontSize: 26,
        fontWeight: '700',
        color: '#2E2B26',
    },
    locality: {
        fontSize: 14,
        color: '#8A8578',
        marginTop: 4,
    },
    footer: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 16,
        backgroundColor: '#F3EEE3',
    },
});