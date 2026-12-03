"use client";

import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Workflow,
  Settings,
} from "lucide-react";

interface SidebarProps {
  active: string;
  setActive: (value: string) => void;
}

export default function Sidebar({ active, setActive }: SidebarProps) {
  const items = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "New Request", icon: PlusCircle },
    { name: "Approvals", icon: ClipboardList },
    { name: "Workflows", icon: Workflow },
    { name: "Settings", icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Workflow size={23} />
        </div>
        <div>
          <h2>FlowDesk</h2>
          <p>Aproval Platform</p>
        </div>
      </div>

      <p className="nav-label">WORKSPACE</p>

      <nav>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              onClick={() => setActive(item.name)}
              className={`nav-item ${active === item.name ? "active" : ""}`}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-avatar">AD</div>
        <div>
          <strong>Administrator</strong>
          <p>Workflow Manager</p>
        </div>
      </div>
    </aside>
  );
}
