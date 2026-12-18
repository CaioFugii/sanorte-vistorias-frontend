import {
  ChecklistAnswer,
  InvestmentWorkEvaluationModule,
  InvestmentWorkOrigin,
  InvestmentWorkStatus,
  InspectionScope,
  InspectionNoticeType,
  InspectionStatus,
  AccessAction,
  AccessTab,
  ModuleType,
  ServiceOrderImportLineStatus,
  UserRole,
} from "./enums";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  areas?: AccessTab[];
  actions?: AccessAction[];
  accessProfileId?: string | null;
  contracts?: Pick<Contract, "id" | "name">[];
  contractIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AccessProfile {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  areas: AccessTab[];
  actions: AccessAction[];
  userCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthLoginResponse {
  accessToken: string;
  user: User;
}

export interface Coordinator {
  id: string;
  name: string;
  active: boolean;
  contracts?: Array<Pick<Contract, "id" | "name">>;
  createdAt?: string;
  updatedAt?: string;
}

export interface FieldSupervisor {
  id: string;
  name: string;
  active: boolean;
  coordinatorId: string;
  coordinator?: Pick<Coordinator, "id" | "name"> | null;
  contracts?: Array<Pick<Contract, "id" | "name">>;
  createdAt?: string;
  updatedAt?: string;
}

export interface Foreman {
  id: string;
  name: string;
  active: boolean;
  teams?: Array<Pick<Team, "id" | "name">>;
  fieldSupervisorId?: string | null;
  fieldSupervisor?: Pick<FieldSupervisor, "id" | "name"> | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Team {
  id: string;
  name: string;
  active: boolean;
  isContractor: boolean;
  foremanId?: string | null;
  foreman?: Pick<Foreman, "id" | "name" | "active"> | null;
  contracts?: Pick<Contract, "id" | "name">[];
  contractIds?: string[];
  sectors?: Pick<Sector, "id" | "name">[];
  sectorIds?: string[];
  collaborators?: Collaborator[];
  collaboratorIds?: string[];
  collaboratorCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Sector {
  id: string;
  name: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Collaborator {
  id: string;
  name: string;
  sectorId: string;
  sector?: Sector;
  contractId?: string;
  contract?: Pick<Contract, "id" | "name">;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceOrderImportResult {
  id?: string;
  inserted: number;
  skipped: number;
  deleted: number;
  notRegistered: number;
  errors: string[];
}

export interface ServiceOrderImportSummary {
  id: string;
  createdAt: string;
  originalFileName: string;
  insertedCount: number;
  skippedCount: number;
  deletedCount: number;
  notRegisteredCount: number;
  contract?: { id: string; name: string };
  user?: { id: string; name: string };
}

export interface ServiceOrderImportLine {
  id: string;
  lineNumber: number;
  status: ServiceOrderImportLineStatus;
  osNumber: string | null;
  sectorName: string | null;
  resultado: string | null;
  reason: string | null;
  rawRow: Record<string, string>;
  resolvedAt: string | null;
}

export interface ServiceOrderImportDetail extends ServiceOrderImportSummary {
  lines: ServiceOrderImportLine[];
}

export interface ServiceOrderStageSummary {
  remote: { total: number; done: number };
  postWork: { total: number; done: number };
}

export interface ToDoLine {
  source: "SERVICE_ORDER" | "INVESTMENT_WORK";
  stage: "REMOTO" | "POS_OBRA";
  serviceOrderId: string | null;
  investmentWorkId: string | null;
  contractId: string | null;
  osNumber: string;
  sectorName: string | null;
  address: string | null;
  field: boolean | null;
  remote: boolean | null;
  postWork: boolean | null;
  postWorkRequired: boolean;
  status: string | null;
  equipe: string | null;
  fimExecucao: string | null;
  tempoExecucaoEfetivo: string | null;
  resultado: string | null;
  updatedAt: string;
  fieldInspectionId: string | null;
  remoteInspectionId: string | null;
  postWorkInspectionId: string | null;
}

export interface ToDoSummary {
  remote: { count: number; from: string; to: string };
  postWork: { count: number; from: string; to: string };
}

export interface ToDoQuery {
  month?: string;
  page?: number;
  limit?: number;
  osNumber?: string;
  sectorId?: string;
  contractId?: string;
  module?: "REMOTO" | "POS_OBRA";
  equipe?: string;
  resultado?: string;
  address?: string;
}

export interface ServiceOrder {
  id: string;
  osNumber: string;
  contractId?: string;
  contract?: Pick<Contract, "id" | "name">;
  sectorId?: string;
  sector?: Sector;
  address: string;
  field?: boolean;
  remote?: boolean;
  postWork?: boolean;
  fieldInspectionId?: string | null;
  remoteInspectionId?: string | null;
  postWorkInspectionId?: string | null;
  postWorkRequired?: boolean;
  inspectionCount?: number;
  status?: string | null;
  equipe?: string | null;
  tempoExecucaoEfetivo?: string | number | null;
  resultado?: string | null;
  fimExecucao?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Resumo de OS usado em payloads de vistoria (listagem/detalhe),
 * onde alguns campos podem ou não vir conforme o endpoint.
 */
export type InspectionServiceOrderSummary = Pick<ServiceOrder, "osNumber"> &
  Partial<Pick<ServiceOrder, "id" | "address" | "resultado" | "fimExecucao">>;

export interface Contract {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InvestmentWork {
  id: string;
  origin?: InvestmentWorkOrigin;
  contractId: string;
  createdByUserId?: string;
  /** Alguns endpoints enxutos podem retornar `name` ao invés de `workName`. */
  name?: string;
  workName: string;
  startDate: string;
  expectedEndDate: string;
  address: string;
  district: string;
  basin?: string | null;
  service?: string | null;
  teamId?: string | null;
  team?: Pick<Team, "id" | "name"> | null;
  pdaTeamName?: string | null;
  sector?: Pick<Sector, "id" | "name"> | null;
  contract?: Pick<Contract, "id" | "name">;
  materialNetwork?: string | null;
  singularities?: string | null;
  fieldInspectionCount?: number;
  postWorkInspectionCount?: number;
  descriptions?: string[];
  status: InvestmentWorkStatus;
  active: boolean;
  averageScorePercent?: number | null;
  inspectionStats?: {
    total: number;
    averageScorePercent?: number | null;
    averagePercentual?: number | null;
    pendingTotal: number;
    lastInspections: Array<{
      id?: string;
      externalId?: string;
      module?: ModuleType;
      status?: InspectionStatus;
      serviceDescription?: string;
      createdAt?: string;
    }>;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface InvestmentWorkSummary {
  field: { period: { from: string; to: string }; goal: number; done: number };
  postWork: { period: { from: string; to: string }; goal: number; done: number };
}

export interface InvestmentWorkImportPreview {
  fileName: string;
  totalLines: number;
  descriptions: Array<{ key: string; label: string; count: number }>;
}

export interface InvestmentWorkImportResult {
  id: string;
  created: number;
  ignored: number;
  notSelected: number;
  notRegistered: number;
  errors: string[];
}

export interface InvestmentWorkImportSummary {
  id: string;
  originalFileName: string;
  createdAt: string;
  selectedDescriptions: string[];
  createdCount: number;
  ignoredCount: number;
  notSelectedCount: number;
  notRegisteredCount: number;
  contract: { id: string; name: string };
  user: { id: string; name: string };
}

export interface InvestmentWorkImportDetail extends InvestmentWorkImportSummary {
  lines: Array<{
    lineNumber: number;
    osNumber: string | null;
    description: string | null;
    reason: string;
    rawRow: Record<string, unknown>;
  }>;
}

export interface ChecklistItem {
  id: string;
  checklistId?: string;
  sectionId: string;
  title: string;
  description?: string;
  order: number;
  requiresPhotoOnNonConformity: boolean;
  referenceImageUrl?: string | null;
  referenceImagePublicId?: string | null;
  active: boolean;
}

export interface ChecklistSection {
  id: string;
  checklistId: string;
  name: string;
  title?: string;
  order: number;
  active?: boolean;
  items: ChecklistItem[];
}

export interface Checklist {
  id: string;
  module: ModuleType;
  inspectionScope?: InspectionScope;
  name: string;
  description?: string;
  sectorId: string;
  sector?: Sector;
  active: boolean;
  sections?: ChecklistSection[];
  items?: ChecklistItem[];
  sectionCount?: number;
  itemCount?: number;
  serviceDescriptionSuggestions?: string[];
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Linha enxuta nas listagens (`GET /inspections/mine`, `GET /inspections` paginado).
 * Ver `API_DOCUMENTATION.md` — payload reduzido para tabela do app.
 */
export interface InspectionListItem {
  externalId: string;
  serverId?: string;
  module: ModuleType;
  evaluationModule?: InvestmentWorkEvaluationModule | null;
  serviceDescription: string;
  locationDescription: string;
  team?: Pick<Team, "name"> | Team | null;
  status: InspectionStatus;
  scorePercent?: number | null;
  hasParalysisPenalty?: boolean;
  paralysisPenaltyPercent?: number | null;
  /** Quantidade de itens não conformes pendentes de ajuste (payload de listagem). */
  pendingItemsCount?: number;
  /** Prévia com títulos dos itens pendentes (payload de listagem). */
  pendingItemsPreview?: string[];
  resolutionRejectionReason?: string | null;
  resolutionSubmittedByUserId?: string | null;
  /** Envio vigente da resolução. Permanece em Resolvidas; some na reprovação. */
  resolutionSubmittedAt?: string | null;
  finalizedAt?: string | null;
  createdAt: string;
  /** API pode retornar payload enxuto da OS nas listagens. */
  serviceOrder?: InspectionServiceOrderSummary | null;
  contract?: { id: string; name: string } | null;
  investmentWork?: {
    id: string;
    name?: string | null;
    workName?: string | null;
    origin?: InvestmentWorkOrigin;
    executionDate?: string | null;
  } | null;
}

/**
 * Detalhe da vistoria (`GET /inspections/:id`, criação, finalize, paralyze, etc.).
 * Contrato enxuto da API; `team` / `checklist` costumam trazer só `{ name }` para PDF.
 */
export interface Inspection extends InspectionListItem {
  checklistId: string;
  updatedAt: string;
  inspectionScope?: InspectionScope;
  teamId?: string;
  serviceOrderId?: string;
  investmentWorkId?: string;
  /** OS: detalhe/listagem podem trazer combinações diferentes de campos. */
  serviceOrder?: InspectionServiceOrderSummary | null;
  investmentWork?:
    | (Pick<InvestmentWork, "id" | "workName" | "name" | "address"> & {
        origin?: InvestmentWorkOrigin;
        executionDate?: string | null;
      })
    | {
        id: string;
        name?: string | null;
        workName?: string | null;
        origin?: InvestmentWorkOrigin;
        executionDate?: string | null;
      }
    | null;
  collaboratorIds?: string[];
  createdByUserId?: string;
  paralyzedReason?: string | null;
  paralyzedAt?: string | null;
  paralyzedByUserId?: string | null;
  paralyzedBy?: User | null;
  pendingResolutionNotes?: string;
  pendingResolutionEvidenceId?: string;
  generatePending?: boolean | null;
  resolutionSubmittedAt?: string | null;
  resolutionSubmittedBy?: { name: string } | null;
  resolutionRejectedAt?: string | null;
  resolutionRejectedByUserId?: string | null;
  resolutionRejectedBy?: { name: string } | null;
  /** Até 3 fotos gerais lançadas na resolução da pendência. */
  resolutionGeneralPhotoPaths?: string[];
  /** Itens (resposta enxuta sem `checklistItem` aninhado — usar checklist em cache). */
  items?: InspectionItem[];
  evidences?: Evidence[];
  signatures?: Signature[];
  team?: Pick<Team, "name"> | Team;
  checklist?: Pick<Checklist, "name"> | Checklist;
  createdBy?: User;
  collaborators?: Collaborator[];
}

export interface InspectionNotice {
  id: string;
  recipientUserId: string;
  inspectionId: string;
  type: InspectionNoticeType;
  message: string;
  createdAt: string;
  readAt: string | null;
}

export interface InspectionItem {
  id: string;
  inspectionExternalId?: string;
  inspectionId?: string;
  checklistItemId: string;
  checklistItem?: ChecklistItem;
  answer?: ChecklistAnswer;
  notes?: string;
  updatedAt: string;
  /** Preenchido quando o item não conforme é resolvido. */
  resolvedAt?: string | null;
  resolvedByUserId?: string | null;
  resolvedBy?: User | null;
  resolutionNotes?: string | null;
  resolutionEvidencePath?: string | null;
}

export interface Evidence {
  id: string;
  inspectionExternalId: string;
  inspectionItemId?: string;
  fileName: string;
  mimeType: string;
  /** Local preview ou legado; quando temos Cloudinary use `url`. */
  dataUrl?: string;
  /** ID do asset no Cloudinary (ex: quality/evidences/abc123). */
  cloudinaryPublicId?: string;
  /** URL segura do Cloudinary. */
  url?: string;
  /** Tamanho em bytes (metadado Cloudinary ou estimado). */
  size?: number;
  bytes?: number;
  format?: string;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface Signature {
  id: string;
  inspectionExternalId: string;
  signerName: string;
  /** Rótulo do signatário (ex: "Lider/Encarregado"). */
  signerRoleLabel?: string;
  /** Local preview ou legado; quando temos Cloudinary use `url`. */
  dataUrl?: string;
  /** ID do asset no Cloudinary. */
  cloudinaryPublicId?: string;
  /** URL segura do Cloudinary. */
  url?: string;
  signedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ReportFieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "datetime"
  | "select"
  | "radio"
  | "checkbox"
  | "image"
  | "signature";

export interface ReportType {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  version: number;
  active: boolean;
  orientation?: "RETRATO" | "PAISAGEM";
  createdAt?: string;
  updatedAt?: string;
}

export interface ReportFieldOption {
  label: string;
  value: string;
}

export interface DashboardOverviewMonth {
  month: string;
  averagePercent: number;
  inspectionsCount: number;
}

export interface DashboardOverviewModule {
  averagePercent: number;
  inspectionsCount: number;
  months: DashboardOverviewMonth[];
}

export interface DashboardOverview {
  from: string;
  to: string;
  quality: DashboardOverviewModule;
  safetyWork: DashboardOverviewModule;
}

export interface PerformanceRankingQuality {
  remote: number | null;
  field: number | null;
  postWork: number | null;
}

export interface PerformanceRankingSafety {
  field: number | null;
  worksite: number | null;
}

export interface PerformanceRankingContract {
  position: number;
  contractId: string;
  contractName: string;
  quality: PerformanceRankingQuality;
  safety: PerformanceRankingSafety;
  it: number;
}

export interface PerformanceRankingPerson {
  position: number;
  id: string;
  name: string;
  contractId: string;
  contractName: string;
  quality: number | null;
  safety: number | null;
  average: number;
}

export interface PerformanceRanking {
  month: string;
  contractId: string | null;
  contracts: PerformanceRankingContract[];
  coordinators: PerformanceRankingPerson[];
  supervisors: PerformanceRankingPerson[];
  foremen: PerformanceRankingPerson[];
}

export interface ReportTypeField {
  id: string;
  reportTypeId: string;
  fieldKey: string;
  label: string;
  type: ReportFieldType;
  required: boolean;
  order: number;
  placeholder?: string | null;
  helpText?: string | null;
  options?: ReportFieldOption[] | null;
  defaultValue?: unknown;
  multiple: boolean;
  createdAt?: string;
  updatedAt?: string;
}

