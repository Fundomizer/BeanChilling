import AppSidebar from "@/components/AppSidebar";
import AppTopBar from "@/components/AppTopbar";
import { RouterProvider as AriaRouterProvider } from "react-aria-components";
import { Outlet, useHref, useNavigate } from "react-router-dom";

export default function AppLayout() {

    const navigate = useNavigate();

    return (
        <AriaRouterProvider navigate={navigate} useHref={useHref}>
            <div className="app-root-container h-screen">
                <AppSidebar />
                <div className="app-content">
                    <div className="app-topbar">
                        <AppTopBar></AppTopBar>
                    </div>
                    <main className="content">
                        <Outlet />
                    </main>
                </div>
            </div>
        </AriaRouterProvider>
    )
}