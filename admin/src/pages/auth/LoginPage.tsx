import AppTextField from "@/components/forms/AppInputField";
import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";

import { useNavigate } from "react-router-dom";
import Logo from "@/assets/logo.svg?react";
import { Input, TextField } from "@/components/untitled-ui/base/input/input";
import { Form } from "react-aria-components";

export default function LoginPage() {
    const navigate = useNavigate();

    function handleLogin(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);
        const email = formData.get("email");
        const password = formData.get("password");

        // TODO: call the actual auth API with { email, password }

        navigate("/admin-panel");
    }

    return (
        <AppCardWrapper className="auth-form-container">
            <div className="auth-brand">
                <Logo />
                <p className="auth-brand-name">
                    Bean<span className="auth-brand-accent">Chilling</span>
                </p>
            </div>

            <div className="auth-heading">
                <h1 className="auth-title">Welcome back</h1>
                <p className="auth-subtitle">Sign in to manage your coffee network.</p>
            </div>

            <Form className="auth-form" onSubmit={handleLogin}>
                <AppTextField
                    name="email"
                    label="Email address"
                    type="email"
                    placeholder="foo@bar.com"
                    isRequired
                    errorMsg="Please enter your email address"
                />
                <AppTextField
                    name="password"
                    label="Password"
                    type="password"
                    placeholder="Enter your password"
                    isRequired
                    errorMsg="Please enter your password"
                />
                <Button color="secondary" type="submit" className="auth-submit">
                    Sign in
                </Button>
            </Form>
        </AppCardWrapper>
    );
}