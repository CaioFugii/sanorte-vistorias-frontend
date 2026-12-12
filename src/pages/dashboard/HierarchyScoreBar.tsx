import { Box, Typography } from "@mui/material";
import { getKpiScoreHighlight } from "@/pages/analytics/components/kpiScoreHighlight";

type HierarchyScoreBarProps = {
  percent: number | null;
};

export function HierarchyScoreBar({ percent }: HierarchyScoreBarProps): JSX.Element {
  if (percent == null) {
    return (
      <Typography variant="body2" fontWeight={700} color="text.secondary">
        N/A
      </Typography>
    );
  }

  const highlight = getKpiScoreHighlight(percent);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 140 }}>
      <Box sx={{ flex: 1, height: 8, borderRadius: 99, bgcolor: "#e8edf3", overflow: "hidden" }}>
        <Box
          sx={{
            width: `${Math.min(100, Math.max(0, percent))}%`,
            height: "100%",
            borderRadius: 99,
            bgcolor: highlight.textColor,
          }}
        />
      </Box>
      <Typography variant="body2" fontWeight={800} sx={{ color: highlight.textColor, minWidth: 40 }}>
        {percent}%
      </Typography>
    </Box>
  );
}
