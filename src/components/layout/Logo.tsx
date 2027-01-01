import { Link } from "@tanstack/react-router";
import logoBlack from "@/assets/incarnation-logo-black.png";
import logoLight from "@/assets/incarnation-logo-light.png";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center" aria-label="Incarnation home">
      <img
        src={light ? logoLight : logoBlack}
        alt="Incarnation"
        width={1300}
        height={150}
        className="h-auto w-[122px] sm:w-[175px]"
      />
    </Link>
  );
}