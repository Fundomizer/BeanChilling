/**
 * Dashboard data contracts.
 *
 * Two layers live here on purpose:
 *
 * 1. `*Dto` types mirror the JSON the Flask API sends. They use snake_case to
 *    match the backend's PEP 8 naming and the entity shapes already defined by
 *    the admin client (User, Farm, Tree).
 * 2. The plain types are what components consume, in camelCase.
 *
 * The mapping between them happens once, in services/dashboard/getDashboard.ts.
 * Components never see a DTO, and the API can change shape without touching UI.
 */

/** Mirrors `UserType` in the admin client. */
export type UserType = 'farm_owner' | 'coffee_roaster' | 'system_administrator'

export type TrendDirection = 'up' | 'down' | 'neutral'

export type StatTrend = {
    /** Rendered verbatim, e.g. "+12%". Formatting is the backend's job. */
    value: string
    direction: TrendDirection
    /** Trailing copy, e.g. "from last harvest". */
    caption?: string
}

export type StatBreakdownRow = {
    label: string
    value: string
}

/**
 * The three shapes a stat tile can take. Adding a fourth means adding a case
 * here and a branch in StatCard, and nothing else.
 */
export type StatBody =
    | { kind: 'metric'; value: string }
    | { kind: 'measure'; value: string; trend?: StatTrend }
    | { kind: 'breakdown'; rows: StatBreakdownRow[] }

export type DashboardStat = {
    id: string
    label: string
    /** Key into the illustration registry in assets/dashboard. */
    iconKey: string
    body: StatBody
}

/**
 * A shortcut on the dashboard. The backend decides which ones a role gets; the
 * app decides where each id goes, the way the drawer maps its items to routes.
 */
export type QuickAction = {
    id: string
    label: string
    /** Key into the glyph registry in assets/dashboardGlyphs. */
    iconKey: string
}

export type Dashboard = {
    role: UserType
    /** Display name for the greeting line. */
    userName: string
    /** The line under the greeting, e.g. "Juan's Farm to Cup - 3 farms active". */
    contextLine: string
    stats: DashboardStat[]
    quickActions: QuickAction[]
}

// --- Wire format -----------------------------------------------------------

export type StatTrendDto = {
    value: string
    direction: TrendDirection
    caption?: string
}

export type StatBodyDto =
    | { kind: 'metric'; value: string }
    | { kind: 'measure'; value: string; trend?: StatTrendDto }
    | { kind: 'breakdown'; rows: StatBreakdownRow[] }

export type DashboardStatDto = {
    id: string
    label: string
    icon_key: string
    body: StatBodyDto
}

export type QuickActionDto = {
    id: string
    label: string
    icon_key: string
}

export type DashboardDto = {
    role: UserType
    user_name: string
    context_line: string
    stats: DashboardStatDto[]
    quick_actions?: QuickActionDto[]
}
