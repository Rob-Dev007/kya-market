import { getCurrentUser } from "@/server/auth/session";
import { safeRedirectPath } from "@/shared/safe-redirect";
import Container from "../components/Container";
import FormWrap from "../components/FormWrap";
import LoginForm from "./LoginForm";

type Props = {
    searchParams: Promise<{ callbackUrl?: string | string[] }>;
};

const Login = async ({ searchParams }: Props)=>{

    const [currentUser, params] = await Promise.all([getCurrentUser(), searchParams]);
    const callbackUrl = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;

    return(
        <Container>
            <FormWrap>
                <LoginForm currentUser={ currentUser || null } redirectTo={ safeRedirectPath(callbackUrl) } />
            </FormWrap>
        </Container>
    )

};

export default Login;
