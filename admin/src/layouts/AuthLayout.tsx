import "@/styles/layouts.css";
import { RouterProvider as AriaRouterProvider } from "react-aria-components";
import { Outlet, useHref, useNavigate } from "react-router-dom";

export default function AuthLayout() {

    const navigate = useNavigate();
    return (
        <AriaRouterProvider navigate={navigate} useHref={useHref}>
            <main className="auth-layout">
                <Outlet></Outlet>
            </main>
        </AriaRouterProvider>
    )
}