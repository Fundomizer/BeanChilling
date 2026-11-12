import AppTextInputField from "@/components/forms/AppTextInputField";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";

import Logo from "@/assets/beanchilling_logo.png";
import { loginAdmin } from "@/services/auth_services";
import { isApiError } from "@/services/client_services";
import { saveSession } from "@/services/session_services";
import { useState } from "react";
import { Form } from "react-aria-components";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
    const navigate = useNavigate();
    const [errorMessage, setErrorMessage] = useState<null | string>(null)

    function handleLogin(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") || "";
        const password = formData.get("password") || "";

        loginAdmin(email.toString(), password.toString())
            .then((response) => {
                saveSession({
                    accessToken: response.access_token,
                    refreshToken: response.refresh_token,
                    user: response.user
                });
                navigate("/admin-panel", { replace: true });
            })
            .catch((err) => {

                if (!isApiError(err)) {
                    setErrorMessage("Can't reach the server. Please try again.");
                    return;
                }

                switch (err.code) {
                    case "invalid_credentials":
                        setErrorMessage("Invalid credentials. Please recheck your email and password")
                        break;
                    case "account_suspended":
                        setErrorMessage("This account is suspended.")
                        break;
                    case "too_many_attempts":
                        setErrorMessage(`Too many attempt! Retry after ${err.details ? `${err.details.retry_after} seconds/s` : "a while"}`)
                        break;
                    default:
                        setErrorMessage(`Unknown error code: ${err.code}`)
                        break
                }

            })
    }

    return (
        <AppCardWrapper className="auth-form-container">
            <div className="auth-brand">
                <img src={Logo} alt="BeanChilling logo" className="image-logo"></img>
                <p className="auth-brand-name">
                    Bean<span className="auth-brand-accent">Chilling</span>
                </p>
            </div>

            <div className="auth-heading">
                <h1 className="auth-title">Welcome back</h1>
                <p className="auth-subtitle">Sign in to manage your coffee network.</p>
            </div>

            <Form className="auth-form" onSubmit={handleLogin}>
                <AppTextInputField
                    name="email"
                    label="Email address"
                    type="email"
                    placeholder="foo@bar.com"
                    isRequired
                    errorMsg="Please enter your email address"
                />
                <AppTextInputField
                    name="password"
                    label="Password"
                    type="password"
                    placeholder="Enter your password"
                    isRequired
                    errorMsg="Please enter your password"
                />

                {
                    errorMessage &&
                    <div>
                        <p className="text-red-500">{errorMessage}</p>
                    </div>
                }

                <Button color="secondary" type="submit" className="auth-submit">
                    Sign in
                </Button>
            </Form>

        </AppCardWrapper>
    );
}