import { Button } from "@/components/untitled-ui/base/buttons/button";
import AppCardWrapper from "@/components/wrappers/AppCardWrapper";

export default function LoginPage() {

    function handleLogin() {

        // TODO add forms logic here

        handleNavigation()
    }

    function handleNavigation() {
        navigation.navigate("/admin-panel")
    }

    return (
        <>
            <AppCardWrapper>
                <Button onPress={handleLogin}>
                    Login
                </Button>
            </AppCardWrapper>
        </>
    )
}