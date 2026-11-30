import { NavLink } from "react-router-dom";

import {
  House,
  CalendarDays,
  Plus,
  Wallet,
  List,
} from "lucide-react";

const navigation = [
  {
    label: "Home",
    path: "/",
    icon: House,
  },
  {
    label: "Calendar",
    path: "/calendar",
    icon: CalendarDays,
  },
  {
    label: "Record",
    path: "/record",
    icon: Plus,
    action: true,
  },
  {
    label: "Envelopes",
    path: "/envelopes",
    icon: Wallet,
  },
  {
    label: "History",
    path: "/transactions",
    icon: List,
  },
];

function BottomNav() {
  return (
    <nav
      className="bottom-nav"
      aria-label="Mobile navigation"
    >
      {navigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className="bottom-nav-link"
          >
            {item.action ? (
              <span className="bottom-nav-action">
                <Icon size={25} />
              </span>
            ) : (
              <Icon size={21} />
            )}

            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default BottomNav;