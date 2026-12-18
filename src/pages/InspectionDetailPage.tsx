import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { Edit, PictureAsPdf, ArrowBack, CheckCircle, PhotoLibrary, Event, Assignment, PauseCircleOutline, Delete } from '@mui/icons-material';
import { useCallback, useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Inspection, InspectionItem } from '@/domain';
import { ChecklistAnswer, InspectionStatus, InvestmentWorkEvaluationModule, ModuleType, UserRole } from '@/domain/enums';
import { appRepository } from '@/repositories/AppRepository';
import { StatusChip } from '@/components/StatusChip';
import { PercentBadge } from '@/components/PercentBadge';
import { PhotoUploader } from '@/components/PhotoUploader';
import { MAX_RESOLUTION_GENERAL_PHOTOS } from '@/domain/photoLimits';
import type { PhotoFile } from '@/utils/photoFile';
import { getInvestmentWorkEvaluationModuleLabel, getModuleLabel } from '@/utils/moduleLabel';
import { generateInspectionPdf } from '@/utils/inspectionPdf';
import {
  prepareImageForUpload,
  PREPARE_IMAGE_MAX_BYTES_UPLOADS,
} from '@/utils/prepareImageForUpload';
import { useAuthStore } from '@/stores/authStore';
import {
  canDeleteInspection as canDeleteInspectionRule,
  canReviewResolution as canReviewResolutionRule,
  inspectionEditTarget,
} from '@/domain/rules/inspectionPermissions';
import { ConfirmDialog } from '@/components/ConfirmDialog';

const MISSING_VALUE = 'Não informado';

function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return '–';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return MISSING_VALUE;
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function formatOptionalText(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : MISSING_VALUE;
}

/** Itens não conformes que ainda precisam ser resolvidos. */
function getNonConformItems(items: InspectionItem[] | undefined): InspectionItem[] {
  if (!items) return [];
  return items.filter((i) => i.answer === ChecklistAnswer.NAO_CONFORME);
}

function getResolvedCount(items: InspectionItem[] | undefined): number {
  return getNonConformItems(items).filter((i) => i.resolvedAt != null).length;
}

function getItemTitle(item: InspectionItem): string {
  return item.checklistItem?.title ?? item.checklistItemId ?? 'Item';
}

function getItemDescription(item: InspectionItem): string | null {
  return item.checklistItem?.description?.trim() || null;
}

function getItemNotes(item: InspectionItem): string | null {
  return item.notes?.trim() || null;
}

type EvidenceThumb = { key: string; src: string; label: string };

function EvidenceThumbList({ entries }: { entries: EvidenceThumb[] }): JSX.Element | null {
  if (entries.length === 0) return null;
  const thumbSize = 56;
  return (
    <Box
      component="ul"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        listStyle: "none",
        m: 0,
        p: 0,
      }}
    >
      {entries.map((entry) => (
        <Box
          component="li"
          key={entry.key}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minWidth: 0,
            flex: "1 1 auto",
            maxWidth: 220,
          }}
        >
          {entry.src ? (
            <Box
              component="a"
              href={entry.src}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                flexShrink: 0,
                width: thumbSize,
                height: thumbSize,
                borderRadius: 1,
                overflow: "hidden",
                bgcolor: "action.hover",
                display: "block",
              }}
            >
              <img
                src={entry.src}
                alt=""
                loading="lazy"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </Box>
          ) : (
            <Box
              sx={{
                width: thumbSize,
                height: thumbSize,
                borderRadius: 1,
                bgcolor: "action.hover",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <PhotoLibrary fontSize="small" color="action" />
            </Box>
          )}
          <Typography variant="body2" noWrap sx={{ minWidth: 0, flex: 1 }} title={entry.label}>
            {entry.label}
          </Typography>
          {entry.src && (
            <Button size="small" href={entry.src} target="_blank" rel="noopener noreferrer" sx={{ flexShrink: 0 }}>
              Ver
            </Button>
          )}
        </Box>
      ))}
    </Box>
  );
}

function toEvidenceThumb(ev: { id: string; url?: string; dataUrl?: string; fileName: string }): EvidenceThumb {
  return {
    key: ev.id,
    src: ev.url ?? ev.dataUrl ?? "",
    label: ev.fileName,
  };
}

export const InspectionDetailPage = (): JSX.Element => {
  const { externalId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveItem, setResolveItem] = useState<InspectionItem | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionEvidence, setResolutionEvidence] = useState<PhotoFile[]>([]);
  const [resolving, setResolving] = useState(false);
  const [savingSurroundings, setSavingSurroundings] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [checklistTab, setChecklistTab] = useState(0);
  const [paralyzeDialogOpen, setParalyzeDialogOpen] = useState(false);
  const [paralyzeReason, setParalyzeReason] = useState('');
  const [paralyzeError, setParalyzeError] = useState<string | null>(null);
  const [paralyzeLoading, setParalyzeLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [savingEvaluationModule, setSavingEvaluationModule] = useState(false);
  const user = useAuthStore((state) => state.user);
  const fromState = (location.state as { from?: string } | null)?.from;
  const backTarget = fromState?.startsWith('/') ? fromState : '/inspections';

  const loadInspection = useCallback(async () => {
    if (!externalId) return;
    setLoading(true);
    const forceApi = user?.role !== UserRole.FISCAL;
    const inspectionData = await appRepository.getInspection(externalId, forceApi);
    if (!inspectionData) {
      navigate(backTarget);
      return;
    }
    setInspection(inspectionData);
    setLoading(false);
  }, [externalId, user?.role, navigate, backTarget]);

  useEffect(() => {
    if (externalId) {
      loadInspection();
    }
  }, [externalId, loadInspection]);

  const nonConformItems = inspection ? getNonConformItems(inspection.items) : [];
  const resolvedCount = inspection ? getResolvedCount(inspection.items) : 0;
  const allResolved = nonConformItems.length > 0 && resolvedCount === nonConformItems.length;
  const canLaunchResolution =
    inspection?.status === InspectionStatus.PENDENTE_AJUSTE &&
    (user?.role === UserRole.SUPERVISOR ||
      (user?.role === UserRole.FISCAL &&
        inspection.module === ModuleType.OBRAS_INVESTIMENTO));
  const canResolveInspection = Boolean(canLaunchResolution && allResolved);
  const canReviewResolution =
    inspection?.status === InspectionStatus.AGUARDANDO_APROVACAO &&
    canReviewResolutionRule(user, inspection);
  const editTarget = inspectionEditTarget(user, inspection);
  const canEditEvaluationModule =
    inspection?.module === ModuleType.OBRAS_INVESTIMENTO &&
    (user?.role === UserRole.ADMIN || user?.role === UserRole.GESTOR);
  const canParalyzeInspection =
    (user?.role === UserRole.ADMIN || user?.role === UserRole.GESTOR || user?.role === UserRole.FISCAL) &&
    inspection?.hasParalysisPenalty !== true && inspection?.module === ModuleType.CAMPO;
  const canDeleteInspection = canDeleteInspectionRule(user, inspection);
  const deletingDraft = inspection?.status === InspectionStatus.RASCUNHO;
  const isSupervisor = user?.role === UserRole.SUPERVISOR;

  const openResolveModal = (item: InspectionItem) => {
    setResolveItem(item);
    setResolutionNotes(item.resolutionNotes ?? '');
    setResolutionEvidence(
      item.resolutionEvidencePath
        ? [
            {
              id: `${item.id}-resolution`,
              url: item.resolutionEvidencePath,
              fileName: 'evidencia.jpg',
              mimeType: 'image/jpeg',
            },
          ]
        : [],
    );
    setResolveError(null);
    setResolveModalOpen(true);
  };

  const closeResolveModal = () => {
    setResolveModalOpen(false);
    setResolveItem(null);
    setResolutionNotes('');
    setResolutionEvidence([]);
    setResolveError(null);
  };

  /** Converte dataUrl em File para upload no Cloudinary (evita "Entity too large" ao enviar base64 no body). */
  const dataUrlToFile = async (
    dataUrl: string,
    fileName: string,
    mimeType: string
  ): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], fileName, { type: mimeType });
  };

  const getResolutionEvidenceUrl = async (): Promise<string | undefined> => {
    const photo = resolutionEvidence[0];
    if (!photo) return undefined;
    if (photo.url) return photo.url;
    if (!photo.dataUrl) return undefined;
    const file = await dataUrlToFile(
      photo.dataUrl,
      photo.fileName || 'evidence.jpg',
      photo.mimeType || 'image/jpeg'
    );
    const prepared = await prepareImageForUpload(file, {
      maxBytes: PREPARE_IMAGE_MAX_BYTES_UPLOADS,
    });
    const result = await appRepository.uploadToCloudinary(prepared, 'quality/evidences');
    return result.url;
  };

  const handleResolveItem = async () => {
    if (!inspection || !resolveItem || !resolutionNotes.trim()) {
      setResolveError('Notas de resolução são obrigatórias.');
      return;
    }
    if (!inspection.serverId) {
      setResolveError('ID da vistoria não disponível. Atualize a página e tente novamente.');
      return;
    }
    setResolving(true);
    setResolveError(null);
    try {
      const resolutionEvidenceUrl = await getResolutionEvidenceUrl();
      await appRepository.resolveInspectionItem(inspection.serverId, resolveItem.id, {
        resolutionNotes: resolutionNotes.trim(),
        resolutionEvidenceUrl,
      });
      closeResolveModal();
      await loadInspection();
    } catch (e) {
      setResolveError(e instanceof Error ? e.message : 'Erro ao resolver item.');
    } finally {
      setResolving(false);
    }
  };

  const surroundingPhotos: PhotoFile[] = (inspection?.resolutionGeneralPhotoPaths ?? []).map(
    (url, index) => ({
      id: url,
      url,
      fileName: `Fotos gerais ${index + 1}`,
      mimeType: 'image/jpeg',
    }),
  );

  const uploadSurroundingPhoto = async (file: File) => {
    const result = await appRepository.uploadToCloudinary(file, 'quality/evidences');
    return result;
  };

  const handleSurroundingPhotosChange = async (photos: PhotoFile[]) => {
    if (!inspection?.serverId) return;
    setSavingSurroundings(true);
    try {
      const urls: string[] = [];
      for (const photo of photos.slice(0, MAX_RESOLUTION_GENERAL_PHOTOS)) {
        if (photo.url) {
          urls.push(photo.url);
          continue;
        }
        if (!photo.dataUrl) continue;
        const file = await dataUrlToFile(
          photo.dataUrl,
          photo.fileName || 'foto-geral.jpg',
          photo.mimeType || 'image/jpeg',
        );
        const prepared = await prepareImageForUpload(file, {
          maxBytes: PREPARE_IMAGE_MAX_BYTES_UPLOADS,
        });
        const uploaded = await appRepository.uploadToCloudinary(prepared, 'quality/evidences');
        urls.push(uploaded.url);
      }
      const updated = await appRepository.updateResolutionPhotos(inspection.serverId, urls);
      setInspection(updated);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível salvar as fotos gerais.');
    } finally {
      setSavingSurroundings(false);
    }
  };

  const handleResolveInspection = async () => {
    if (!inspection || !canResolveInspection) return;
    setResolving(true);
    try {
      const resolved = await appRepository.resolvePendingInspection(inspection.externalId, {});
      setInspection(resolved);
    } finally {
      setResolving(false);
    }
  };

  const handleApproveResolution = async () => {
    if (!inspection?.serverId) return;
    setReviewing(true);
    try {
      const approved = await appRepository.approveInspectionResolution(inspection.serverId);
      setInspection(approved);
      toast.success('Resolução aprovada.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível aprovar a resolução.');
    } finally {
      setReviewing(false);
    }
  };

  const handleRejectResolution = async () => {
    if (!inspection?.serverId) return;
    if (!rejectReason.trim()) {
      setRejectError('Informe o motivo da reprovação.');
      return;
    }
    setReviewing(true);
    setRejectError(null);
    try {
      const rejected = await appRepository.rejectInspectionResolution(
        inspection.serverId,
        rejectReason.trim(),
      );
      setInspection(rejected);
      setRejectDialogOpen(false);
      setRejectReason('');
      toast.success('Resolução reprovada. A pendência voltou para quem lançou.');
    } catch (e) {
      setRejectError(e instanceof Error ? e.message : 'Não foi possível reprovar a resolução.');
    } finally {
      setReviewing(false);
    }
  };

  const openParalyzeDialog = () => {
    setParalyzeReason('');
    setParalyzeError(null);
    setParalyzeDialogOpen(true);
  };

  const closeParalyzeDialog = () => {
    if (paralyzeLoading) return;
    setParalyzeDialogOpen(false);
    setParalyzeReason('');
    setParalyzeError(null);
  };

  const handleParalyzeInspection = async () => {
    if (!inspection) return;
    if (!paralyzeReason.trim()) {
      setParalyzeError('Motivo da paralisação é obrigatório.');
      return;
    }
    setParalyzeLoading(true);
    setParalyzeError(null);
    try {
      await appRepository.paralyzeInspection(inspection.externalId, paralyzeReason.trim());
      closeParalyzeDialog();
      await loadInspection();
    } catch (e) {
      setParalyzeError(e instanceof Error ? e.message : 'Erro ao registrar paralisação.');
    } finally {
      setParalyzeLoading(false);
    }
  };

  const [pdfLoading, setPdfLoading] = useState(false);

  const handleEvaluationModuleChange = async (
    value: InvestmentWorkEvaluationModule,
  ) => {
    if (!inspection || savingEvaluationModule) return;
    if (value === inspection.evaluationModule) return;
    setSavingEvaluationModule(true);
    try {
      await appRepository.updateInspectionOnline(inspection.externalId, {
        evaluationModule: value,
      });
      await loadInspection();
      toast.success('Tipo da vistoria atualizado.');
    } catch {
      // O interceptor da API já exibe o erro.
    } finally {
      setSavingEvaluationModule(false);
    }
  };

  const handleDeleteInspection = async () => {
    if (!inspection || deleteLoading || !canDeleteInspection) return;
    setDeleteLoading(true);
    try {
      await appRepository.deleteInspection(inspection.externalId);
      setDeleteDialogOpen(false);
      navigate(backTarget);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    if (!inspection) return;
    setPdfLoading(true);
    try {
      await generateInspectionPdf(inspection, {
        fetchEvidenceFile: (inspectionId, evidenceId) =>
          appRepository.getInspectionEvidenceFile(inspectionId, evidenceId),
      });
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  if (!inspection) {
    return <Alert severity="warning">Vistoria não encontrada.</Alert>;
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box display="flex" alignItems="center" gap={2}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate(backTarget)}
          >
            Voltar
          </Button>
          <Typography variant="h4">Detalhes da Vistoria</Typography>
        </Box>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={pdfLoading ? <CircularProgress size={20} color="inherit" /> : <PictureAsPdf />}
            onClick={handleGeneratePDF}
            disabled={pdfLoading}
          >
            {pdfLoading ? 'Baixando...' : 'Gerar PDF'}
          </Button>
          {canParalyzeInspection && !isSupervisor && (
            <Button
              variant="outlined"
              color="warning"
              startIcon={<PauseCircleOutline />}
              onClick={openParalyzeDialog}
              disabled={paralyzeLoading}
            >
              Registrar paralisação
            </Button>
          )}
          {canDeleteInspection && (
            <Tooltip
              title={
                deletingDraft
                  ? "Excluir vistoria em rascunho"
                  : "Excluir vistoria"
              }
            >
              <span>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => setDeleteDialogOpen(true)}
                  disabled={deleteLoading}
                  sx={{ minWidth: 0, width: 40, px: 0 }}
                >
                  <Delete />
                </Button>
              </span>
            </Tooltip>
          )}
          {editTarget && (
            <Button
              variant="contained"
              startIcon={<Edit />}
              onClick={() =>
                navigate(`/inspections/${inspection.externalId}/${editTarget}`, {
                  state: { from: backTarget },
                })
              }
            >
              Editar
            </Button>
          )}
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
              <Assignment /> Informações gerais
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Serviço:</strong> {inspection.serviceDescription}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Número da OS:</strong>{' '}
              {formatOptionalText(inspection.serviceOrder?.osNumber)}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Localização:</strong> {inspection.locationDescription || '–'}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Status:</strong> <StatusChip status={inspection.status} />
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Penalidade de paralisação:</strong>{' '}
              {inspection.hasParalysisPenalty ? (
                <Chip
                  label={
                    inspection.paralysisPenaltyPercent != null
                      ? `Aplicada (${inspection.paralysisPenaltyPercent}%)`
                      : "Aplicada"
                  }
                  color="warning"
                  size="small"
                />
              ) : (
                'Não aplicada'
              )}
            </Typography>
            {inspection.paralyzedReason && (
              <Typography variant="body2" gutterBottom>
                <strong>Motivo da paralisação:</strong> {inspection.paralyzedReason}
              </Typography>
            )}
            {inspection.paralyzedAt && (
              <Typography variant="body2" gutterBottom>
                <strong>Paralisada em:</strong> {formatDateTime(inspection.paralyzedAt)}
              </Typography>
            )}
            <Typography variant="body2" gutterBottom>
              <strong>Percentual:</strong>{' '}
              {inspection.scorePercent !== undefined &&
              inspection.scorePercent !== null ? (
                <PercentBadge percent={inspection.scorePercent} />
              ) : (
                'N/A'
              )}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Módulo:</strong> {getModuleLabel(inspection.module)}
            </Typography>
            {canEditEvaluationModule ? (
              <Box sx={{ my: 1 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Tipo:</strong>
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  color="primary"
                  disabled={savingEvaluationModule}
                  aria-label="Tipo da vistoria"
                  value={inspection.evaluationModule ?? InvestmentWorkEvaluationModule.CAMPO}
                  onChange={(_, value: InvestmentWorkEvaluationModule | null) => {
                    if (value) void handleEvaluationModuleChange(value);
                  }}
                >
                  <ToggleButton value={InvestmentWorkEvaluationModule.CAMPO}>
                    Vistoria em Campo
                  </ToggleButton>
                  <ToggleButton value={InvestmentWorkEvaluationModule.POS_OBRA}>
                    Vistoria Pós Obra
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>
            ) : (
              inspection.module === ModuleType.OBRAS_INVESTIMENTO &&
              inspection.evaluationModule && (
                <Typography variant="body2" gutterBottom>
                  <strong>Tipo:</strong> {getInvestmentWorkEvaluationModuleLabel(inspection.evaluationModule)}
                </Typography>
              )
            )}
            {inspection.checklist && (
              <Typography variant="body2" gutterBottom>
                <strong>Checklist:</strong> {inspection.checklist.name}
              </Typography>
            )}
            {inspection.team && (
              <Typography variant="body2" gutterBottom>
                <strong>Equipe:</strong> {inspection.team.name}
              </Typography>
            )}
            {inspection.investmentWork && (
              <Typography variant="body2" gutterBottom>
                <strong>Obra de investimento:</strong>{" "}
                {inspection.investmentWork.workName ?? inspection.investmentWork.name ?? "—"}
              </Typography>
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
              <Event /> Datas e responsáveis
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Data de execução:</strong>{' '}
              {inspection.serviceOrder?.fimExecucao
                ? formatDateTime(inspection.serviceOrder.fimExecucao)
                : MISSING_VALUE}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Criada em:</strong> {formatDateTime(inspection.createdAt)}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Atualizada em:</strong> {formatDateTime(inspection.updatedAt)}
            </Typography>
            {inspection.finalizedAt && (
              <Typography variant="body2" gutterBottom>
                <strong>Finalizada em:</strong> {formatDateTime(inspection.finalizedAt)}
              </Typography>
            )}
            {inspection.createdBy && (
              <Typography variant="body2" gutterBottom>
                <strong>Criada por:</strong> {inspection.createdBy.name}
              </Typography>
            )}
            {inspection.collaborators && inspection.collaborators.length > 0 && (
              <Typography variant="body2" gutterBottom>
                <strong>Colaboradores:</strong>{' '}
                {inspection.collaborators.map((c) => c.name).join(', ')}
              </Typography>
            )}
            {inspection.signatures && inspection.signatures.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Assinaturas
                </Typography>
                {inspection.signatures.map((sig) => (
                  <Box key={sig.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap', mb: 1.5 }}>
                    {(sig.url || sig.dataUrl) && (
                      <Box
                        component="img"
                        src={sig.url ?? sig.dataUrl ?? ''}
                        alt={`Assinatura de ${sig.signerName}`}
                        sx={{ maxHeight: 80, border: 1, borderColor: 'divider', borderRadius: 1 }}
                      />
                    )}
                    <Box>
                      <Typography variant="body2">
                        <strong>{sig.signerName}</strong>
                        {sig.signerRoleLabel && ` · ${sig.signerRoleLabel}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Assinado em {formatDateTime(sig.signedAt)}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {inspection.items && inspection.items.length > 0 && (() => {
        const conformes = inspection.items.filter((i) => i.answer === ChecklistAnswer.CONFORME);
        const naoConformes = inspection.items.filter((i) => i.answer === ChecklistAnswer.NAO_CONFORME);
        const naoAplicaveis = inspection.items.filter((i) => i.answer === ChecklistAnswer.NAO_APLICAVEL);
        const tabPanels = [
          { label: 'Conforme', count: conformes.length, items: conformes },
          { label: 'Não conforme', count: naoConformes.length, items: naoConformes },
          { label: 'Não aplicável', count: naoAplicaveis.length, items: naoAplicaveis },
        ];
        const currentPanel = tabPanels[checklistTab];
        return (
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
              <Assignment /> Resumo do checklist
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Total: {inspection.items.length} itens
            </Typography>
            <Tabs
              value={checklistTab}
              onChange={(_, v) => setChecklistTab(v)}
              sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
            >
              <Tab label={`Conforme (${conformes.length})`} id="checklist-tab-0" aria-controls="checklist-panel-0" />
              <Tab label={`Não conforme (${naoConformes.length})`} id="checklist-tab-1" aria-controls="checklist-panel-1" />
              <Tab label={`Não aplicável (${naoAplicaveis.length})`} id="checklist-tab-2" aria-controls="checklist-panel-2" />
            </Tabs>
            <Box role="tabpanel" id={`checklist-panel-${checklistTab}`} aria-labelledby={`checklist-tab-${checklistTab}`}>
              {currentPanel.items.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Nenhum item nesta categoria.
                </Typography>
              ) : (
                <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
                  <Table size="small">
                    <TableBody>
                    {currentPanel.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <Box display="flex" alignItems="flex-start" gap={1}>
                            <Box
                              component="span"
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: 'text.primary',
                                mt: '6px',
                                flexShrink: 0,
                              }}
                            />
                            <Box>
                              <Typography variant="body2">{getItemTitle(item)}</Typography>
                              {getItemDescription(item) && (
                                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                  {getItemDescription(item)}
                                </Typography>
                              )}
                              {getItemNotes(item) && (
                                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
                                  <strong>Observações:</strong> {getItemNotes(item)}
                                </Typography>
                              )}
                              {checklistTab === 1 && item.resolvedAt != null && (
                                <Box sx={{ mt: 1 }}>
                                  {item.resolutionNotes && (
                                    <Typography variant="caption" color="success.dark" display="block" sx={{ mt: 0.5 }}>
                                      <strong>Resolução:</strong> {item.resolutionNotes}
                                    </Typography>
                                  )}
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                                    Resolvido em {new Date(item.resolvedAt).toLocaleString('pt-BR')}
                                    {item.resolvedBy?.name && ` por ${item.resolvedBy.name}`}
                                  </Typography>
                                </Box>
                              )}
                            </Box>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </Box>
              )}
            </Box>
          </Paper>
        );
      })()}

      {(() => {
        const evidences = inspection.evidences ?? [];
        const generalEntries = evidences.filter((ev) => !ev.inspectionItemId).map(toEvidenceThumb);
        const itemEvidences = evidences.filter((ev) => ev.inspectionItemId);
        const items = inspection.items ?? [];
        const itemIds = new Set(items.map((item) => item.id));
        const checklistGroups = items
          .map((item) => ({
            id: item.id,
            title: getItemTitle(item),
            entries: itemEvidences
              .filter((ev) => ev.inspectionItemId === item.id)
              .map(toEvidenceThumb),
          }))
          .filter((group) => group.entries.length > 0);
        const orphanItemEntries = itemEvidences
          .filter((ev) => ev.inspectionItemId && !itemIds.has(ev.inspectionItemId))
          .map(toEvidenceThumb);
        const resolutionEntries = [
          ...items
            .filter((item) => item.resolutionEvidencePath)
            .map((item) => ({
              key: `${item.id}-resolution`,
              src: item.resolutionEvidencePath!,
              label: `Resolução: ${getItemTitle(item)}`,
            })),
          ...(inspection.resolutionGeneralPhotoPaths ?? []).map((src, index) => ({
            key: `general-resolution-${index}`,
            src,
            label: `Fotos gerais ${index + 1}`,
          })),
        ];
        const hasAnyEvidence =
          generalEntries.length > 0 ||
          checklistGroups.length > 0 ||
          orphanItemEntries.length > 0 ||
          resolutionEntries.length > 0;
        if (!hasAnyEvidence) return null;
        return (
          <Paper sx={{ p: 3, mt: 3, width: "100%" }}>
            <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
              <PhotoLibrary /> Evidências
            </Typography>
            {generalEntries.length > 0 && (
              <Box
                sx={{
                  mb:
                    checklistGroups.length > 0 ||
                    orphanItemEntries.length > 0 ||
                    resolutionEntries.length > 0
                      ? 2.5
                      : 0,
                }}
              >
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Fotos gerais
                </Typography>
                <EvidenceThumbList entries={generalEntries} />
              </Box>
            )}
            {(checklistGroups.length > 0 || orphanItemEntries.length > 0) && (
              <Box sx={{ mb: resolutionEntries.length > 0 ? 2.5 : 0 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Fotos do checklist
                </Typography>
                {checklistGroups.map((group) => (
                  <Box key={group.id} sx={{ mb: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                      {group.title}
                    </Typography>
                    <EvidenceThumbList entries={group.entries} />
                  </Box>
                ))}
                {orphanItemEntries.length > 0 && (
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                      Item do checklist
                    </Typography>
                    <EvidenceThumbList entries={orphanItemEntries} />
                  </Box>
                )}
              </Box>
            )}
            {resolutionEntries.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Resolução de pendências
                </Typography>
                <EvidenceThumbList entries={resolutionEntries} />
              </Box>
            )}
          </Paper>
        );
      })()}

      {(inspection.status === InspectionStatus.PENDENTE_AJUSTE ||
        inspection.status === InspectionStatus.AGUARDANDO_APROVACAO) &&
        nonConformItems.length > 0 && (
        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            Itens não conformes
          </Typography>
          {inspection.status === InspectionStatus.PENDENTE_AJUSTE &&
            inspection.resolutionRejectionReason && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Devolvida
                {inspection.resolutionSubmittedBy?.name
                  ? ` para ${inspection.resolutionSubmittedBy.name}`
                  : ''}
                . Motivo: {inspection.resolutionRejectionReason}
              </Alert>
            )}
          {inspection.status === InspectionStatus.AGUARDANDO_APROVACAO && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Resolução enviada para aprovação
              {inspection.resolutionSubmittedBy?.name
                ? ` por ${inspection.resolutionSubmittedBy.name}`
                : ''}
              .
            </Alert>
          )}
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {resolvedCount} de {nonConformItems.length} itens resolvidos
          </Typography>
          <LinearProgress
            variant="determinate"
            value={nonConformItems.length ? (resolvedCount / nonConformItems.length) * 100 : 0}
            sx={{ mb: 2, height: 8, borderRadius: 1 }}
          />
          <Box component="ul" sx={{ m: 0, pl: 2.5, maxHeight: 400, overflowY: 'auto' }}>
            {nonConformItems.map((item) => {
              const isResolved = item.resolvedAt != null;
              return (
                <Box
                  component="li"
                  key={item.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 2,
                    py: 1,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box flex={1}>
                    <Typography variant="subtitle2">{getItemTitle(item)}</Typography>
                    {getItemDescription(item) && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {getItemDescription(item)}
                      </Typography>
                    )}
                    {item.notes && (
                      <Typography variant="body2" color="text.secondary">
                        Notas: {item.notes}
                      </Typography>
                    )}
                    {isResolved && (
                      <Box
                        sx={{
                          mt: 1,
                          p: 1.25,
                          borderRadius: 1.5,
                          border: '1px solid',
                          borderColor: 'success.light',
                          bgcolor: 'rgba(46, 125, 50, 0.06)',
                        }}
                      >
                        <Chip
                          size="small"
                          color="success"
                          icon={<CheckCircle fontSize="small" />}
                          label="Resolvido"
                          sx={{ fontWeight: 600 }}
                        />
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
                          {item.resolvedAt &&
                            `Data: ${new Date(item.resolvedAt).toLocaleDateString('pt-BR')}`}
                          {item.resolvedBy?.name && ` • Responsável: ${item.resolvedBy.name}`}
                        </Typography>
                        {item.resolutionNotes && (
                          <Typography
                            variant="body2"
                            sx={{
                              mt: 1,
                              px: 1,
                              py: 0.75,
                              borderRadius: 1,
                              bgcolor: 'background.paper',
                              border: '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <strong>Notas:</strong> {item.resolutionNotes}
                          </Typography>
                        )}
                        <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          {item.resolutionEvidencePath && (
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              href={item.resolutionEvidencePath}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Ver evidência
                            </Button>
                          )}
                          {canLaunchResolution && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => openResolveModal(item)}
                            >
                              Ajustar
                            </Button>
                          )}
                        </Box>
                      </Box>
                    )}
                  </Box>
                  {!isResolved && canLaunchResolution && (
                    <Button
                      size="small"
                      variant="contained"
                      color="warning"
                      onClick={() => openResolveModal(item)}
                    >
                      Resolver este item
                    </Button>
                  )}
                </Box>
              );
            })}
          </Box>
          {(canLaunchResolution || surroundingPhotos.length > 0) && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Fotos gerais
              </Typography>
              {canLaunchResolution ? (
                <PhotoUploader
                  photos={surroundingPhotos}
                  onChange={handleSurroundingPhotosChange}
                  onUpload={uploadSurroundingPhoto}
                  maxPhotos={MAX_RESOLUTION_GENERAL_PHOTOS}
                  disabled={savingSurroundings}
                />
              ) : (
                <EvidenceThumbList
                  entries={surroundingPhotos.map((photo, index) => ({
                    key: photo.id,
                    src: photo.url ?? "",
                    label: `Fotos gerais ${index + 1}`,
                  }))}
                />
              )}
            </Box>
          )}
          {canResolveInspection && (
            <Box sx={{ mt: 2 }}>
              <Button
                variant="outlined"
                color="success"
                onClick={handleResolveInspection}
                disabled={resolving}
              >
                Enviar para aprovação
              </Button>
            </Box>
          )}
          {canReviewResolution && (
            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                color="success"
                onClick={() => void handleApproveResolution()}
                disabled={reviewing}
              >
                Aprovar
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={() => {
                  setRejectReason('');
                  setRejectError(null);
                  setRejectDialogOpen(true);
                }}
                disabled={reviewing}
              >
                Reprovar
              </Button>
            </Box>
          )}
          {canLaunchResolution && !allResolved && nonConformItems.length > 0 && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              {inspection.resolutionRejectionReason
                ? 'A pendência voltou para ajuste. Resolva os itens de novo e envie para aprovação. O ciclo segue até a aprovação.'
                : 'Resolva todos os itens acima para enviar a resolução para aprovação.'}
            </Typography>
          )}
          {canLaunchResolution && allResolved && inspection.resolutionRejectionReason && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              Envie de novo para aprovação. A pendência segue nesse ciclo até ser aprovada.
            </Typography>
          )}
        </Paper>
      )}

      {inspection.status === InspectionStatus.PENDENTE_AJUSTE && (!inspection.items || nonConformItems.length === 0) && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Nenhum item não conforme a exibir. Se a vistoria ainda estiver pendente, atualize a página para carregar os itens.
        </Alert>
      )}

      {paralyzeError && !paralyzeDialogOpen && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {paralyzeError}
        </Alert>
      )}

      <Dialog open={paralyzeDialogOpen} onClose={closeParalyzeDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar paralisação</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Motivo da paralisação"
            multiline
            rows={3}
            value={paralyzeReason}
            onChange={(e) => setParalyzeReason(e.target.value)}
            margin="normal"
            required
            error={!!paralyzeError}
            helperText={paralyzeError ?? 'Esta ação aplica penalidade persistente de 35% na nota.'}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeParalyzeDialog} disabled={paralyzeLoading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="warning"
            onClick={handleParalyzeInspection}
            disabled={paralyzeLoading || !paralyzeReason.trim()}
          >
            {paralyzeLoading ? 'Salvando...' : 'Confirmar'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={deleteDialogOpen}
        title={
          deletingDraft ? "Excluir vistoria em rascunho" : "Excluir vistoria"
        }
        description={
          deletingDraft
            ? "Deseja excluir esta vistoria em rascunho? Esta ação não pode ser desfeita."
            : "Fotos, assinatura, nota e pendências desta vistoria serão apagados. Esta ação não pode ser desfeita."
        }
        confirmLabel="Excluir"
        loading={deleteLoading}
        onClose={() => {
          if (deleteLoading) return;
          setDeleteDialogOpen(false);
        }}
        onConfirm={handleDeleteInspection}
      />

      <Dialog
        open={rejectDialogOpen}
        onClose={reviewing ? undefined : () => setRejectDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Reprovar resolução</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Motivo"
            multiline
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            margin="normal"
            required
            error={!!rejectError}
            helperText={rejectError}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)} disabled={reviewing}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => void handleRejectResolution()}
            disabled={reviewing || !rejectReason.trim()}
          >
            {reviewing ? 'Salvando...' : 'Reprovar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={resolveModalOpen} onClose={closeResolveModal} maxWidth="sm" fullWidth>
        <DialogTitle>
          {resolveItem?.resolvedAt ? 'Ajustar resolução' : 'Resolver item não conforme'}
        </DialogTitle>
        <DialogContent>
          {resolveItem && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                {getItemTitle(resolveItem)}
              </Typography>
              {getItemDescription(resolveItem) && (
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {getItemDescription(resolveItem)}
                </Typography>
              )}
              <TextField
                fullWidth
                label="Notas de resolução"
                multiline
                rows={4}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                margin="normal"
                required
                error={!!resolveError}
                helperText={resolveError}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Evidência de correção (opcional)
                </Typography>
                <PhotoUploader
                  photos={resolutionEvidence}
                  onChange={setResolutionEvidence}
                  maxPhotos={1}
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeResolveModal}>Cancelar</Button>
          <Button
            onClick={handleResolveItem}
            variant="contained"
            color="success"
            disabled={resolving || !resolutionNotes.trim()}
          >
            {resolving ? 'Salvando…' : resolveItem?.resolvedAt ? 'Salvar ajuste' : 'Resolver item'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
