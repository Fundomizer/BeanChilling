import AppSidebar from "@/components/AppSidebar";
import AppTopBar from "@/components/AppTopbar";
import { RouterProvider as AriaRouterProvider } from "react-aria-components";
import { Outlet, useHref, useNavigate } from "react-router-dom";
import "@/styles/layouts.css"

export default function AppLayout() {

    const navigate = useNavigate();

    return (
        <AriaRouterProvider navigate={navigate} useHref={useHref}>
            <div className="app-layout">
                <AppSidebar />
                <div className="app-content">
                    <AppTopBar></AppTopBar>
                    <main className="content">
                        <Outlet />
                    </main>
                </div>
            </div>
        </AriaRouterProvider>
    )
}