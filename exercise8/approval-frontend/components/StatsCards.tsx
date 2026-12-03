import { Clock3, CheckCircle2, XCircle, Layers } from "lucide-react";

interface StatsProps {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export default function StatsCards({
  total,
  pending,
  approved,
  rejected,
}: StatsProps) {
  const cards = [
    { label: "Total Requests", value: total, icon: Layers, color: "blue" },
    { label: "Waiting Approval", value: pending, icon: Clock3, color: "orange" },
    { label: "Approved", value: approved, icon: CheckCircle2, color: "green" },
    { label: "Rejected", value: rejected, icon: XCircle, color: "red" },
  ];

  return (
    <div className="stats-grid">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div className="stat-card" key={card.label}>
            <div className={`stat-icon ${card.color}`}>
              <Icon size={22} />
            </div>
            <p>{card.label}</p>
            <h2>{card.value}</h2>
          </div>
        );
      })}
    </div>
  );
}
