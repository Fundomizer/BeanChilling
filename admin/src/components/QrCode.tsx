import { QRCodeSVG } from 'qrcode.react';

interface QrCodeProps {
    value: string;
    size?: number;
    /** Accessible name read by screen readers. */
    label?: string;
}

export function QrCode({ value, size = 104, label }: QrCodeProps) {
    return (
        <QRCodeSVG
            value={value}
            size={size}
            level="M"
            marginSize={4}
            bgColor="#ffffff"
            fgColor="#000000"
            title={label ?? `QR code: ${value}`}
        />
    );
}