import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
} from "@mui/material";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { appRepository } from "@/repositories/AppRepository";
import { useAuthStore } from "@/stores/authStore";
import { Contract, PerformanceRanking, PerformanceRankingPerson, UserRole } from "@/domain";
import { PageHeader } from "@/components/ui";
import { canSeeScreen, firstVisibleRoute } from "@/domain/rules/access-area";
import { PerformanceGauge } from "@/pages/dashboard/PerformanceGauge";
import { HierarchyScoreBar } from "@/pages/dashboard/HierarchyScoreBar";
import { getKpiScoreHighlight } from "@/pages/analytics/components/kpiScoreHighlight";

function currentMonthKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value ?? "2026";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, (monthNumber || 1) - 1 + delta, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

function positionLabel(position: number): string {
  return `${position}º`;
}

const headerCellSx = {
  fontWeight: 800,
  color: "#0B1F5B",
  whiteSpace: "nowrap",
  bgcolor: "#F8FAFC",
} as const;

const tableScrollSx = { maxHeight: 460, overflow: "auto" } as const;

function rankingHeadSx(bgcolor: string, color = "#0B1F5B") {
  return { ...headerCellSx, bgcolor, color };
}

function HierarchySection({
  title,
  people,
}: {
  title: string;
  people: PerformanceRankingPerson[];
}): JSX.Element {
  return (
    <Paper sx={{ p: 2, mb: 2, borderRadius: 3 }}>
      <Typography variant="h6" fontWeight={800} sx={{ color: "#0B1F5B", mb: 1.5 }}>
        {title}
      </Typography>
      {people.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Nenhum resultado no mês.
        </Typography>
      ) : (
        <Box sx={tableScrollSx}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={headerCellSx}>Ordem</TableCell>
              <TableCell sx={headerCellSx}>Nome</TableCell>
              <TableCell sx={headerCellSx}>Contratos</TableCell>
              <TableCell sx={headerCellSx}>Qualidade</TableCell>
              <TableCell sx={headerCellSx}>Segurança do Trabalho</TableCell>
              <TableCell sx={headerCellSx}>Média</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {people.map((person) => {
              const averageHighlight = getKpiScoreHighlight(person.average);
              return (
                <TableRow key={`${person.id}-${person.contractId}`}>
                  <TableCell>{positionLabel(person.position)}</TableCell>
                  <TableCell>{person.name}</TableCell>
                  <TableCell>{person.contractName}</TableCell>
                  <TableCell>
                    <HierarchyScoreBar percent={person.quality} />
                  </TableCell>
                  <TableCell>
                    <HierarchyScoreBar percent={person.safety} />
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={800} sx={{ color: averageHighlight.textColor }}>
                      {person.average}%
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </Box>
      )}
    </Paper>
  );
}

export const DashboardPage = (): JSX.Element => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = user?.role === UserRole.ADMIN;
  const availableContracts = user?.contracts ?? [];
  const [adminContracts, setAdminContracts] = useState<Array<Pick<Contract, "id" | "name">>>([]);
  const contractsForFilters = isAdmin ? adminContracts : availableContracts;
  const [selectedContractId, setSelectedContractId] = useState("");
  const [month, setMonth] = useState(currentMonthKey);
  const [reloadToken, setReloadToken] = useState(0);
  const [ranking, setRanking] = useState<PerformanceRanking | null>(null);

  const canAccessDashboard = canSeeScreen(user, "gestao");

  useEffect(() => {
    if (!isAdmin) {
      setAdminContracts([]);
      return;
    }
    let cancelled = false;
    const loadContracts = async () => {
      try {
        const result = await appRepository.getContracts({ page: 1, limit: 100 });
        if (!cancelled) setAdminContracts(result.data);
      } catch {
        if (!cancelled) setAdminContracts([]);
      }
    };
    void loadContracts();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (
      selectedContractId &&
      contractsForFilters.length > 0 &&
      !contractsForFilters.some((contract) => contract.id === selectedContractId)
    ) {
      setSelectedContractId("");
    }
  }, [contractsForFilters, selectedContractId]);

  useEffect(() => {
    if (!canAccessDashboard) return;

    let cancelled = false;
    const loadRanking = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await appRepository.getPerformanceRanking({
          month,
          contractId: selectedContractId || undefined,
        });
        if (!cancelled) setRanking(result);
      } catch (err) {
        if (cancelled) return;
        const status = (err as { response?: { status?: number } })?.response?.status;
        setRanking(null);
        setError(
          status === 403
            ? "Você não tem permissão para acessar o ranking."
            : "Falha ao carregar o ranking. Tente novamente.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadRanking();
    return () => {
      cancelled = true;
    };
  }, [canAccessDashboard, month, selectedContractId, reloadToken]);

  if (!canAccessDashboard) {
    return <Navigate to={firstVisibleRoute(user) ?? "/login"} replace />;
  }

  return (
    <Box position="relative">
      {loading && (
        <Box
          position="absolute"
          top={0}
          left={0}
          right={0}
          bottom={0}
          display="flex"
          alignItems="center"
          justifyContent="center"
          sx={{ bgcolor: "rgba(255, 255, 255, 0.7)", zIndex: 10 }}
        >
          <CircularProgress />
        </Box>
      )}

      <PageHeader
        eyebrow="Gestão de performance"
        title="Ranking Geral"
        subtitle="Contratos pelo IT do mês e a hierarquia de campo."
        actions={
          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
            <FormControl size="small" sx={{ minWidth: 220 }}>
              <InputLabel>Contrato</InputLabel>
              <Select
                value={selectedContractId}
                label="Contrato"
                onChange={(event) => setSelectedContractId(event.target.value)}
              >
                <MenuItem value="">
                  <em>Todos os contratos</em>
                </MenuItem>
                {contractsForFilters.map((contract) => (
                  <MenuItem key={contract.id} value={contract.id}>
                    {contract.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <IconButton aria-label="Mês anterior" onClick={() => setMonth((current) => shiftMonth(current, -1))}>
              <ChevronLeft />
            </IconButton>
            <Box
              component="input"
              type="month"
              aria-label="Mês"
              value={month}
              onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }}
              sx={{
                border: "1px solid #cbd5e1",
                borderRadius: 1,
                px: 1,
                py: 0.75,
                font: "inherit",
                color: "#0B1F5B",
                fontWeight: 700,
              }}
            />
            <IconButton aria-label="Próximo mês" onClick={() => setMonth((current) => shiftMonth(current, 1))}>
              <ChevronRight />
            </IconButton>
          </Box>
        }
      />

      {error && (
        <Paper sx={{ p: 2, mb: 3, bgcolor: "error.light" }}>
          <Typography color="error.contrastText" gutterBottom>
            {error}
          </Typography>
          <Button variant="contained" color="inherit" size="small" onClick={() => setReloadToken((current) => current + 1)}>
            Tentar novamente
          </Button>
        </Paper>
      )}

      {!error && ranking && (
        <>
          <Paper sx={{ p: 2, mb: 3, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight={800} sx={{ color: "#0B1F5B", mb: 1.5 }}>
              Ranking Geral
            </Typography>
            {ranking.contracts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nenhum contrato com resultado no mês.
              </Typography>
            ) : (
              <Box sx={tableScrollSx}>
              <Table
                stickyHeader
                size="small"
                sx={{
                  "& thead tr:nth-of-type(1) .MuiTableCell-head": { zIndex: 3 },
                  "& thead tr:nth-of-type(2) .MuiTableCell-head": { top: 33, zIndex: 2 },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell sx={rankingHeadSx("#e7f6df")} rowSpan={2}>Contrato</TableCell>
                    <TableCell sx={rankingHeadSx("#d4e2fb")} align="center" colSpan={3}>Qualidade</TableCell>
                    <TableCell sx={rankingHeadSx("#d4f0d4")} align="center" colSpan={2}>Segurança do Trabalho</TableCell>
                    <TableCell sx={rankingHeadSx("#e7f6df")} align="center" rowSpan={2}>IT</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={rankingHeadSx("#eef3fc")} align="center">Remoto</TableCell>
                    <TableCell sx={rankingHeadSx("#eef3fc")} align="center">Campo</TableCell>
                    <TableCell sx={rankingHeadSx("#eef3fc")} align="center">Pós-Obra</TableCell>
                    <TableCell sx={rankingHeadSx("#eef8ee")} align="center">Campo</TableCell>
                    <TableCell sx={rankingHeadSx("#eef8ee")} align="center">Canteiro</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ranking.contracts.map((contract) => (
                    <TableRow key={contract.contractId}>
                      <TableCell>
                        <Typography fontWeight={800} sx={{ color: "#0B1F5B" }}>
                          {positionLabel(contract.position)} {contract.contractName}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.quality.remote} />
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.quality.field} />
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.quality.postWork} />
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.safety.field} />
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.safety.worksite} />
                      </TableCell>
                      <TableCell align="center">
                        <PerformanceGauge percent={contract.it} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </Box>
            )}
          </Paper>

          <HierarchySection title="Coordenadores" people={ranking.coordinators} />
          <HierarchySection title="Supervisores" people={ranking.supervisors} />
          <HierarchySection title="Encarregados" people={ranking.foremen} />
        </>
      )}
    </Box>
  );
};
