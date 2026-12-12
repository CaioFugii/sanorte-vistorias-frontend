import { Box, Typography } from "@mui/material";
import { getKpiScoreHighlight } from "@/pages/analytics/components/kpiScoreHighlight";

const RADIUS = 31;
const ARC = Math.PI * RADIUS;

type PerformanceGaugeProps = {
  percent: number | null;
};

export function PerformanceGauge({ percent }: PerformanceGaugeProps): JSX.Element {
  const highlight = percent == null ? null : getKpiScoreHighlight(percent);
  const color = highlight?.textColor ?? "#64748b";
  const filled = percent == null ? 0 : (Math.min(100, Math.max(0, percent)) / 100) * ARC;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 78 }}>
      <Box sx={{ position: "relative", width: 78, height: 48 }}>
        <svg width="78" height="48" viewBox="0 0 78 48" aria-hidden>
          <path
            d="M 8 40 A 31 31 0 0 1 70 40"
            fill="none"
            stroke="#e8edf3"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {percent != null && (
            <path
              d="M 8 40 A 31 31 0 0 1 70 40"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${ARC}`}
            />
          )}
        </svg>
      </Box>
      <Typography variant="body2" fontWeight={800} sx={{ color, mt: -0.5 }}>
        {percent == null ? "N/A" : `${percent}%`}
      </Typography>
    </Box>
  );
}
