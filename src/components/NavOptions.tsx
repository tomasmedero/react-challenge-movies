import { NavLink } from "react-router-dom";


type NavDropdownOption = {
    optionlink: string;
    title: string;
};



export const NavOptions = ({ title, optionlink }: NavDropdownOption) => {

    return (
        <li>
            <NavLink
                className={({ isActive }) => `flex min-h-11 items-center justify-center border-b-2 px-1 text-center text-xs font-semibold transition md:min-h-0 md:border-0 md:px-0 md:text-sm ${isActive ? 'border-cyan-400 bg-cyan-400/10 text-cyan-300 md:bg-transparent' : 'border-transparent text-slate-300 hover:bg-slate-800 hover:text-white md:hover:bg-transparent'}`}
                to={`/${optionlink}`}
            >
                {title}
            </NavLink>
        </li>





    )
}
