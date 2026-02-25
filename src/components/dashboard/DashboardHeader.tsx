import { cn } from "@/lib/utils";
import ProcLogo from "@/assets/logo.png";
import TableauLogo from "@/assets/tableau.png";
import AuxoLogo from "@/assets/auxoLogon.png";

interface DashboardHeaderProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = ["Summary", "Assumptions", "Waterfall", "Sensitivity"];

export function DashboardHeader({ activeTab, onTabChange }: DashboardHeaderProps) {
  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-blue-900">
      <div className="flex items-center gap-8">
        {/* Page Title with Company Logo Placeholder */}
        <div className="flex items-center gap-3">
            <img
              src={ProcLogo}
              alt="ProcDNA Logo"
              className="w-18 h-18 object-contain mr-6"
            />
          <h1 className="text-2xl font-bold text-foreground text-white">{activeTab}</h1>
        </div>
        
        {/* Tableau Logo Placeholder */}
        {/* <img
            src={TableauLogo}
            alt="Tableau Logo"
            className="w-28 h-8 object-contain mr-6"
          /> */}
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => onTabChange(tab)}
            className={cn(
              "px-6 py-2 text-sm font-medium rounded-sm transition-colors",
              activeTab === tab
                ? "bg-white text-primary-foreground text-blue-900"
                : "bg-blue-900 text-white hover:bg-white hover:text-blue-900"
            )}
          >
            {tab}
          </button>
        ))}
        <img
            src={AuxoLogo}
            alt="Auxo Logo"
            className="w-34 h-9 ml-6"
        />
      </div>
    </div>
  );
}
