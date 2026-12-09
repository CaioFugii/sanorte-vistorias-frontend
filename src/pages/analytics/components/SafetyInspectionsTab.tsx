import { Box, Paper, Typography } from "@mui/material";
import { ReactNode } from "react";
import { ModuleType } from "@/domain/enums";
import { SAFETY_INSPECTION_MODULES } from "@/domain/inspectionModules";
import { InspectionsPage } from "@/pages/InspectionsPage";

const CHART_HEADER_SX = {
  px: 2.5,
  py: 1.7,
  bgcolor: "transparent",
  borderBottom: "1px solid #e2e8f0",
};

type SafetyInspectionsTabProps = {
  contractId?: string;
  dateFilterHint?: ReactNode;
  showContractFilter?: boolean;
  allowBulkTeamChange?: boolean;
};

export function SafetyInspectionsTab({
  contractId,
  dateFilterHint,
  showContractFilter = false,
  allowBulkTeamChange = false,
}: SafetyInspectionsTabProps): JSX.Element {
  return (
    <Paper sx={{ p: 0, overflow: "hidden" }}>
      <Box sx={CHART_HEADER_SX}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            flexWrap: "wrap",
          }}
        >
          <Typography variant="h6" fontWeight={800}>
            Vistorias - Segurança do Trabalho
          </Typography>
          {dateFilterHint}
        </Box>
      </Box>
      <Box sx={{ p: 2.5, bgcolor: "#f8fafc" }}>
        <InspectionsPage
          moduleOptions={SAFETY_INSPECTION_MODULES}
          defaultModule={ModuleType.SEGURANCA_TRABALHO}
          hideHeader
          embedded
          contractId={contractId}
          showContractFilter={showContractFilter}
          allowBulkTeamChange={allowBulkTeamChange}
        />
      </Box>
    </Paper>
  );
}
