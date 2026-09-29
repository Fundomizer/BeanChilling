import type { ReactNode } from "react";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";

interface AppMetricsCardProps {
    label: string;
    data: string | number;
    /** If icon is provided, color must also be provided */
    icon?: ReactNode;
    subtitle?: string;
    color?: ColorVariant;
}

type ColorVariant = "amber" | "green" | "blue" | "red";

export default function AppMetricsCard({ label, data, icon, subtitle, color }: AppMetricsCardProps) {
    return (
        <AppCardWrapper className="metric-card-container">
            {icon && color && (
                <div className={`metric-card-icon metric-card-icon--${color}`}>
                    {icon}
                </div>
            )}
            <div className="metric-card-text">
                <p className="metric-card-label">{label}</p>
                <p className="metric-card-data">{data}</p>
                {subtitle && <p className="metric-card-subtitle">{subtitle}</p>}
            </div>
        </AppCardWrapper>
    );
}