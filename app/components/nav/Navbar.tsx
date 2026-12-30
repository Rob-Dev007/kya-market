import Container from "../Container";
import Link from "next/link";
import CartCount from "./CartCount";
import UserMenu from "./UserMenu"
import { getCurrentUser } from "@/server/auth/session";
import Categories from "./Categories";
import SearchBar from "./SearchBar";
import { reportError } from "@/server/observability";

const NavBar = async ()=>{

    // Degradación explícita y solo aquí: si la sesión no se puede resolver, el
    // catálogo sigue navegable con el menú de "sesión cerrada". Las páginas y
    // acciones que dependen del usuario sí dejan propagar el error.
    const currentUser = await getCurrentUser().catch((error) => {
        reportError("navbar", error, { reason: "No se pudo resolver la sesión" });
        return null;
    });

    return(
        <div className="sticky top-0 w-full bg-gradient-to-tr from-fuchsia-500 to-purple-500 z-30 shadow-md text-gray-100">
            <div className="py-4 px-2 border-b-1">
                <Container>
                    <div className="flex items-center justify-between gap-4 md:gap-1">
                        <Link className="font-bold" href='/'>K&A Market</Link>
                        <div className="hidden md:flex">
                           <SearchBar />
                        </div>
                        <div className="flex gap-8 md:gap-12 items-center">
                            <CartCount />
                            <UserMenu currentUser={ currentUser ?? null }/>
                        </div>
                    </div>
                </Container>
            </div>
            <Categories />

        </div>
    );

};

export default NavBar; 