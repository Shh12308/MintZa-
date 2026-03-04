import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faEnvelope, faBell, faCog, faEllipsisH } from "@fortawesome/free-solid-svg-icons";
import "./Sidebar.css";

const Sidebar = () => {
  const [active, setActive] = useState("Profile");

  const menuItems = [
    { name: "Profile", icon: faUser, link: "/profile" },
    { name: "Messages", icon: faEnvelope, link: "/messages" },
    { name: "Notifications", icon: faBell, link: "/notifications" },
    { name: "Settings", icon: faCog, link: "/settings" },
    { name: "More", icon: faEllipsisH, link: "/more" },
  ];

  return (
    <div className="sidebar">
      <h2>Menu</h2>
      <ul className="sidebar-menu">
        {menuItems.map((item) => (
          <li key={item.name}>
            <a
              href={item.link}
              className={active === item.name ? "active" : ""}
              onClick={() => setActive(item.name)}
            >
              <FontAwesomeIcon icon={item.icon} /> {item.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Sidebar;
