import { getCurrentUser } from "@/server/auth/session";
import Container from "../components/Container";
import FormWrap from "../components/FormWrap";
import LoginForm from "./LoginForm";

const Login = async ()=>{

    const currentUser = await getCurrentUser();

    return(
        <Container>
            <FormWrap>
                <LoginForm currentUser = { currentUser || null } />
            </FormWrap>
        </Container>
    )

};

export default Login;