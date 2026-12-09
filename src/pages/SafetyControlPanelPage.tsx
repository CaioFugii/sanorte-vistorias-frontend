import { Box, Tab, Tabs } from "@mui/material";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { DataCard, PageHeader } from "@/components/ui";
import { AccessTab, SEGURANCA_PENDENCIAS_TABS } from "@/domain/enums";
import { SAFETY_INSPECTION_MODULES } from "@/domain/inspectionModules";
import { canSeeAnyTab, resolveVisibleTab } from "@/domain/rules/access-area";
import { SafetyInspectionsTab } from "@/pages/analytics/components/SafetyInspectionsTab";
import { PendingsTab } from "@/pages/control-panel/PendingsTab";
import { SAFETY_PENDING_SUB_TABS } from "@/pages/control-panel/pendingSubTabs";
import { useAuthStore } from "@/stores/authStore";

type PanelTab = "vistorias" | "pendencias";

const PANEL_TABS_IN_ORDER: readonly PanelTab[] = ["vistorias", "pendencias"];

const PANEL_TAB_ACCESS: Record<PanelTab, readonly AccessTab[]> = {
  vistorias: [AccessTab.SEGURANCA_PAINEL_VISTORIAS],
  pendencias: SEGURANCA_PENDENCIAS_TABS,
};

const PANEL_TAB_LABELS: Record<PanelTab, string> = {
  vistorias: "Vistorias",
  pendencias: "Pendências",
};

function panelTabSearch(tab: PanelTab): URLSearchParams {
  const params = new URLSearchParams();
  if (tab !== "vistorias") params.set("tab", tab);
  return params;
}

export function SafetyControlPanelPage(): JSX.Element {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const visibleTabs = PANEL_TABS_IN_ORDER.filter((candidate) =>
    canSeeAnyTab(user, PANEL_TAB_ACCESS[candidate])
  );
  const requestedTab = searchParams.get("tab") ?? "vistorias";
  const tab = resolveVisibleTab(requestedTab, visibleTabs);

  const selectTab = (next: PanelTab) => {
    setSearchParams(panelTabSearch(next), { replace: true });
  };

  useEffect(() => {
    if (!tab || tab === requestedTab) return;
    setSearchParams(panelTabSearch(tab), { replace: true });
  }, [requestedTab, setSearchParams, tab]);

  return (
    <Box>
      <PageHeader
        eyebrow="Operação"
        title="Painel de Controle"
        subtitle="Acompanhe as vistorias e pendências de Segurança do Trabalho."
      />

      <DataCard>
        <Tabs
          value={tab ?? false}
          onChange={(_, value: PanelTab) => selectTab(value)}
          sx={{ borderBottom: 1, borderColor: "divider", px: 1 }}
        >
          {visibleTabs.map((value) => (
            <Tab
              key={value}
              label={PANEL_TAB_LABELS[value]}
              value={value}
              id={`safety-panel-tab-${value}`}
              aria-controls={`safety-panel-panel-${value}`}
            />
          ))}
        </Tabs>

        <Box sx={{ p: 2 }}>
          {tab && (
            <div role="tabpanel" id={`safety-panel-panel-${tab}`} aria-labelledby={`safety-panel-tab-${tab}`}>
              {tab === "vistorias" && (
                <SafetyInspectionsTab showContractFilter allowBulkTeamChange />
              )}
              {tab === "pendencias" && (
                <PendingsTab
                  moduleOptions={SAFETY_INSPECTION_MODULES}
                  subTabs={SAFETY_PENDING_SUB_TABS}
                />
              )}
            </div>
          )}
        </Box>
      </DataCard>
    </Box>
  );
}
