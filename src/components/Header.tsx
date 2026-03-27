import { twMerge } from "tailwind-merge";
import { useNavigate, useLocation } from "react-router-dom";

import { HiHome } from "react-icons/hi";
import { RxCaretLeft } from "react-icons/rx";

interface HeaderProps {
  children?: React.ReactNode;
  className?: string;
}
const Header: React.FC<HeaderProps> = ({ children, className }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const goBack = () => {
    if (location.pathname === "/") return;
    navigate(-1);
  };

  const goHome = () => {
    navigate("/");
  };

  return (
    <div
      className={twMerge(
        `
      h-fit
      bg-gradient-to-b
      from-red-800
      p-4
      md:p-6
      `,
        className
      )}
    >
      <div
        className="w-full mb-3 md:mb-4 flex items-center justify-between gap-2"
      >
        <div
          className="
                hidden
                md:flex
                gap-x-2
                items-center
            "
        >
          <button
            type="button"
            onClick={goBack}
            disabled={location.pathname === "/"}
            className="
                    rounded-full
                    bg-black
                    flex
                    items-center
                    justify-center
                    hover:opacity-75
                    transition
                    disabled:opacity-30 disabled:pointer-events-none
                "
            aria-label="السابق"
          >
            <RxCaretLeft className="text-white" size={35} />
          </button>

          <button
            type="button"
            onClick={goHome}
            className="
                    rounded-full
                    bg-black
                    flex
                    items-center
                    justify-center
                    hover:opacity-75
                    transition
                "
            aria-label="الأجهزة"
          >
            <HiHome className="text-white" size={28} />
          </button>
        </div>

        <div
          className="
                flex
                md:hidden
                gap-x-2
                items-center
            "
        >
          <button
            type="button"
            onClick={goHome}
            className="
                        rounded-full
                        p-2
                        bg-white
                        flex
                        items-center
                        justify-center
                        hover:opacity-75
                        transition
                    "
            aria-label="الرئيسية"
          >
            <HiHome className="text-black" size={20} />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
};

export default Header;
