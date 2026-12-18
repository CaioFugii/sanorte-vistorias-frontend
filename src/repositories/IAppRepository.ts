import {
  AccessAction,
  AccessTab,
  AccessProfile,
  Checklist,
  ChecklistItem,
  ChecklistSection,
  Collaborator,
  Contract,
  DashboardOverview,
  PerformanceRanking,
  Evidence,
  Coordinator,
  FieldSupervisor,
  Foreman,
  InvestmentWork,
  InvestmentWorkImportDetail,
  InvestmentWorkImportPreview,
  InvestmentWorkImportResult,
  InvestmentWorkImportSummary,
  InvestmentWorkStatus,
  InvestmentWorkSummary,
  Inspection,
  InspectionNotice,
  InspectionExcelLayout,
  InspectionListItem,
  InspectionScope,
  InspectionStatus,
  InspectionItem,
  InvestmentWorkEvaluationModule,
  ModuleType,
  PaginatedResponse,
  Sector,
  ServiceOrder,
  ServiceOrderImportDetail,
  ServiceOrderImportLine,
  ServiceOrderImportResult,
  ServiceOrderImportSummary,
  ServiceOrderStageSummary,
  ToDoLine,
  ToDoQuery,
  ToDoSummary,
  Signature,
  Team,
  User,
  UserRole,
  ReportType,
  ReportTypeField,
} from "@/domain";
import { DashboardTeamRankingMetric } from "@/api/repositories/ApiRepository";

export interface IAppRepository {
  login(email: string, password: string): Promise<{ token: string; user: User }>;
  me(): Promise<User>;
  logout(): void;

  loadTeams(forceApi?: boolean): Promise<Team[]>;
  loadSectors(forceApi?: boolean): Promise<Sector[]>;
  loadChecklists(forceApi?: boolean): Promise<Checklist[]>;
  getTeams(params?: {
    page?: number;
    limit?: number;
    name?: string;
    contractId?: string;
    sectorId?: string;
  }): Promise<PaginatedResponse<Team>>;
  getTeam(teamId: string): Promise<Team>;
  getSectors(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Sector>>;
  getCachedTeams(): Promise<Team[]>;
  getCachedSectors(): Promise<Sector[]>;
  getCachedChecklists(): Promise<Checklist[]>;
  getUsers(params?: {
    page?: number;
    limit?: number;
    contractId?: string;
  }): Promise<PaginatedResponse<User>>;
  createUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    contractIds: string[];
    accessProfileId?: string;
  }): Promise<User>;
  updateUser(
    userId: string,
    input: Partial<{
      name: string;
      email: string;
      password: string;
      role: UserRole;
      contractIds: string[];
      accessProfileId: string;
    }>
  ): Promise<User>;
  deleteUser(userId: string): Promise<void>;
  getAccessProfiles(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AccessProfile>>;
  getAccessProfile(id: string): Promise<AccessProfile>;
  createAccessProfile(input: {
    name: string;
    description?: string;
    areas: AccessTab[];
    actions: AccessAction[];
  }): Promise<AccessProfile>;
  updateAccessProfile(
    id: string,
    input: { name: string; description?: string; areas: AccessTab[]; actions: AccessAction[] }
  ): Promise<AccessProfile>;
  duplicateAccessProfile(id: string, name: string): Promise<AccessProfile>;
  deleteAccessProfile(id: string): Promise<void>;
  getFiscals(params?: { contractId?: string }): Promise<{ data: Array<Pick<User, "id" | "name">> }>;
  getContracts(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Contract>>;
  getContract(contractId: string): Promise<Contract>;
  createContract(input: { name: string }): Promise<Contract>;
  updateContract(contractId: string, input: Partial<{ name: string }>): Promise<Contract>;
  deleteContract(contractId: string): Promise<void>;

  getCollaborators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    sectorId?: string;
    contractId?: string;
  }): Promise<PaginatedResponse<Collaborator>>;
  createCollaborator(input: {
    name: string;
    sectorId: string;
    contractId: string;
    active: boolean;
  }): Promise<Collaborator>;
  updateCollaborator(
    collaboratorId: string,
    input: Partial<{ name: string; sectorId: string; contractId: string; active: boolean }>
  ): Promise<Collaborator>;
  deleteCollaborator(collaboratorId: string): Promise<void>;

  getForemen(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Foreman>>;
  createForeman(input: {
    name: string;
    active?: boolean;
    fieldSupervisorId?: string | null;
  }): Promise<Foreman>;
  updateForeman(
    foremanId: string,
    input: Partial<{ name: string; active: boolean; fieldSupervisorId: string | null }>
  ): Promise<Foreman>;
  deleteForeman(foremanId: string): Promise<void>;

  getCoordinators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Coordinator>>;
  createCoordinator(input: {
    name: string;
    active?: boolean;
    contractIds: string[];
  }): Promise<Coordinator>;
  updateCoordinator(
    coordinatorId: string,
    input: { name?: string; active?: boolean; contractIds: string[] }
  ): Promise<Coordinator>;
  deleteCoordinator(coordinatorId: string): Promise<void>;

  getFieldSupervisors(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<FieldSupervisor>>;
  createFieldSupervisor(input: {
    name: string;
    active?: boolean;
    coordinatorId: string;
    contractIds: string[];
  }): Promise<FieldSupervisor>;
  updateFieldSupervisor(
    fieldSupervisorId: string,
    input: {
      name?: string;
      active?: boolean;
      coordinatorId: string;
      contractIds: string[];
    }
  ): Promise<FieldSupervisor>;
  deleteFieldSupervisor(fieldSupervisorId: string): Promise<void>;

  createSector(input: { name: string; active: boolean }): Promise<Sector>;
  updateSector(
    sectorId: string,
    input: Partial<{ name: string; active: boolean }>
  ): Promise<Sector>;
  deleteSector(sectorId: string): Promise<void>;

  createTeam(input: {
    name: string;
    active: boolean;
    isContractor?: boolean;
    collaboratorIds?: string[];
    contractIds: string[];
    sectorIds?: string[];
    foremanId?: string | null;
  }): Promise<Team>;
  updateTeam(
    teamId: string,
    input: Partial<{
      name: string;
      active: boolean;
      isContractor: boolean;
      collaboratorIds?: string[];
      contractIds: string[];
      sectorIds?: string[];
      foremanId: string | null;
    }>
  ): Promise<Team>;
  deleteTeam(teamId: string): Promise<void>;

  getChecklist(checklistId: string): Promise<Checklist>;
  getChecklists(params?: {
    module?: ModuleType;
    inspectionScope?: InspectionScope;
    sectorId?: string;
    active?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Checklist>>;
  createChecklist(input: {
    module: ModuleType;
    inspectionScope?: InspectionScope;
    name: string;
    description?: string;
    sectorId: string;
    active: boolean;
    serviceDescriptionSuggestions?: string[];
  }): Promise<Checklist>;
  updateChecklist(
    checklistId: string,
    input: Partial<{
      module: ModuleType;
      inspectionScope?: InspectionScope;
      name: string;
      description?: string;
      sectorId: string;
      active: boolean;
      serviceDescriptionSuggestions?: string[];
    }>
  ): Promise<Checklist>;
  deleteChecklist(checklistId: string): Promise<void>;
  createChecklistSection(
    checklistId: string,
    input: { name: string; order: number; active: boolean }
  ): Promise<ChecklistSection>;
  updateChecklistSection(
    checklistId: string,
    sectionId: string,
    input: Partial<{ name: string; order: number; active: boolean }>
  ): Promise<ChecklistSection>;
  deleteChecklistSection(checklistId: string, sectionId: string): Promise<void>;
  createChecklistItem(
    checklistId: string,
    input: {
      title: string;
      description?: string;
      order: number;
      sectionId: string;
      requiresPhotoOnNonConformity: boolean;
      active: boolean;
    }
  ): Promise<ChecklistItem>;
  updateChecklistItem(
    checklistId: string,
    itemId: string,
    input: Partial<{
      title: string;
      description?: string;
      order: number;
      requiresPhotoOnNonConformity: boolean;
      active: boolean;
    }>
  ): Promise<ChecklistItem>;
  deleteChecklistItem(checklistId: string, itemId: string): Promise<void>;
  uploadChecklistItemReferenceImage(
    checklistId: string,
    itemId: string,
    file: File
  ): Promise<ChecklistItem>;

  getServiceOrders(params?: {
    page?: number;
    limit?: number;
    osNumber?: string;
    sectorId?: string;
    contractId?: string;
    periodFrom?: string;
    periodTo?: string;
    field?: boolean;
    remote?: boolean;
    postWork?: boolean;
    postWorkEligible?: boolean;
    from?: string;
    to?: string;
    equipe?: string;
    resultado?: string;
  }): Promise<PaginatedResponse<ServiceOrder>>;
  getServiceOrderSummary(params?: {
    osNumber?: string;
    sectorId?: string;
    contractId?: string;
    from?: string;
    to?: string;
    field?: boolean;
    remote?: boolean;
    postWork?: boolean;
    equipe?: string;
    resultado?: string;
  }): Promise<ServiceOrderStageSummary>;
  getToDo(params?: ToDoQuery): Promise<PaginatedResponse<ToDoLine>>;
  getToDoSummary(params?: Omit<ToDoQuery, "page" | "limit">): Promise<ToDoSummary>;
  exportToDoExcel(params?: Omit<ToDoQuery, "page" | "limit">): Promise<{ blob: Blob; filename: string }>;
  exportInvestmentWorksExcel(params?: {
    status?: InvestmentWorkStatus;
    contractId?: string;
    search?: string;
    active?: boolean;
    from?: string;
    to?: string;
    address?: string;
    district?: string;
    pdaTeam?: string;
    postWork?: boolean;
    origin?: "MANUAL" | "IMPORT";
  }): Promise<{ blob: Blob; filename: string }>;
  getInvestmentWorks(params?: {
    page?: number;
    limit?: number;
    status?: InvestmentWorkStatus;
    contractId?: string;
    search?: string;
    active?: boolean;
    from?: string;
    to?: string;
    address?: string;
    district?: string;
    pdaTeam?: string;
    postWork?: boolean;
    origin?: "MANUAL" | "IMPORT";
  }): Promise<PaginatedResponse<InvestmentWork>>;
  getInvestmentWorkSummary(params?: {
    contractId?: string;
    from?: string;
    to?: string;
    address?: string;
    district?: string;
    pdaTeam?: string;
    postWork?: boolean;
  }): Promise<InvestmentWorkSummary>;
  getInvestmentWork(investmentWorkId: string): Promise<InvestmentWork>;
  createInvestmentWork(input: {
    contractId: string;
    workName: string;
    startDate: string;
    expectedEndDate: string;
    address: string;
    district: string;
    basin?: string;
    service: string;
    teamId: string;
    materialNetwork?: string;
    singularities?: string;
    status?: InvestmentWorkStatus;
  }): Promise<InvestmentWork>;
  updateInvestmentWork(
    investmentWorkId: string,
    input: Partial<{
      contractId: string;
      workName: string;
      startDate: string;
      expectedEndDate: string;
      address: string;
      district: string;
      basin: string;
      service: string;
      teamId: string;
      materialNetwork: string;
      singularities?: string;
      status?: InvestmentWorkStatus;
      active: boolean;
      pdaTeamName?: string;
    }>
  ): Promise<InvestmentWork>;
  deleteInvestmentWork(investmentWorkId: string): Promise<void>;
  previewInvestmentWorkImport(file: File): Promise<InvestmentWorkImportPreview>;
  importInvestmentWorks(
    file: File,
    contractId: string,
    descriptions: string[]
  ): Promise<InvestmentWorkImportResult>;
  getInvestmentWorkImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InvestmentWorkImportSummary>>;
  getInvestmentWorkImport(importId: string): Promise<InvestmentWorkImportDetail>;
  downloadInvestmentWorkImport(importId: string): Promise<{ blob: Blob; filename: string }>;
  importServiceOrders(file: File, contractId: string): Promise<ServiceOrderImportResult>;
  getServiceOrderImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ServiceOrderImportSummary>>;
  getServiceOrderImport(importId: string): Promise<ServiceOrderImportDetail>;
  downloadServiceOrderImport(importId: string): Promise<{ blob: Blob; filename: string }>;
  reprocessServiceOrderImportLine(
    importId: string,
    lineId: string,
    row: Record<string, string>
  ): Promise<ServiceOrderImportLine>;
  previewServiceOrderImportDeletion(
    importId: string
  ): Promise<{ serviceOrderCount: number; inspectionCount: number }>;
  deleteServiceOrderImportInserted(importId: string): Promise<void>;
  exportServiceOrdersExcel(params?: {
    osNumber?: string;
    sectorId?: string;
    contractId?: string;
    from?: string;
    to?: string;
    field?: boolean;
    remote?: boolean;
    postWork?: boolean;
    equipe?: string;
    resultado?: string;
  }): Promise<{ blob: Blob; filename: string }>;
  deleteServiceOrder(serviceOrderId: string): Promise<void>;
  deleteServiceOrders(ids: string[]): Promise<void>;

  getInspections(params?: {
    periodFrom?: string;
    periodTo?: string;
    module?: ModuleType;
    modules?: ModuleType[];
    inspectionScope?: InspectionScope;
    teamId?: string;
    createdByUserId?: string;
    contractId?: string;
    status?: InspectionStatus;
    osNumber?: string;
    service?: string;
    executionFrom?: string;
    executionTo?: string;
    inspectionFrom?: string;
    inspectionTo?: string;
    investmentWorkId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InspectionListItem>>;
  exportInspectionsExcel(params?: {
    periodFrom?: string;
    periodTo?: string;
    module?: ModuleType;
    inspectionScope?: InspectionScope;
    teamId?: string;
    createdByUserId?: string;
    contractId?: string;
    status?: InspectionStatus;
    osNumber?: string;
    service?: string;
    executionFrom?: string;
    executionTo?: string;
    inspectionFrom?: string;
    inspectionTo?: string;
    investmentWorkId?: string;
    modules?: ModuleType[];
    layout?: InspectionExcelLayout;
  }): Promise<{ blob: Blob; filename: string }>;
  exportQualityRankingExcel(params: {
    from: string;
    to: string;
    module?: ModuleType;
    contractId?: string;
  }): Promise<{ blob: Blob; filename: string }>;
  getMyInspections(params?: {
    page?: number;
    limit?: number;
    osNumber?: string;
    inspectionScope?: InspectionScope;
  }): Promise<PaginatedResponse<InspectionListItem>>;
  getDashboardSummary(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{ averagePercent: number; inspectionsCount: number; pendingCount: number }>;
  getDashboardOverview(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<DashboardOverview>;
  getPerformanceRanking(params: {
    month: string;
    contractId?: string;
  }): Promise<PerformanceRanking>;
  getDashboardQualitySummary(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{
    averagePercent: number;
    inspectionsCount: number;
    pendingCount: number;
    field: {
      inspectionsCount: number;
      averagePercent: number;
    };
    postWork: {
      inspectionsCount: number;
      averagePercent: number;
    };
    remote: {
      inspectionsCount: number;
      averagePercent: number;
    };
  }>;
  getDashboardSafetyWorkSummary(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{
    averagePercent: number;
    inspectionsCount: number;
    pendingCount: number;
    checklists: Array<{
      checklistId: string;
      checklistName: string;
      averagePercent: number;
      inspectionsCount: number;
    }>;
  }>;
  getDashboardTeamRanking(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    contractId?: string;
  }): Promise<
    Array<{
      teamId: string;
      teamName: string;
      averagePercent: number;
      inspectionsCount: number;
      postWorkPercent: number;
      remotePercent: number;
      fieldPercent: number;
      investmentWorksPercent: number;
      pendingCount: number;
    }>
  >;
  getDashboardTeamRankingSafetyWork(params?: {
    from?: string;
    to?: string;
    contractId?: string;
  }): Promise<
    Array<{
      teamId: string;
      teamName: string;
      averagePercent: number;
      safetyWorkPercent: number;
      inspectionsCount: number;
    }>
  >;
  getDashboardTeamRankingInspections(
    teamId: string,
    params: {
      from: string;
      to: string;
      metric?: DashboardTeamRankingMetric;
      page?: number;
      limit?: number;
      contractId?: string;
    }
  ): Promise<{
    from: string;
    to: string;
    teamId: string;
    teamName: string;
    metric: DashboardTeamRankingMetric;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
    inspections: Array<{
      inspectionId: string;
      externalId: string | null;
      serviceOrderId: string;
      serviceOrderNumber: string;
      serviceOrderAddress: string | null;
      module: ModuleType;
      evaluationModule?: InvestmentWorkEvaluationModule | null;
      status: InspectionStatus;
      scorePercent: number;
      finishedAt: string | null;
      createdAt: string;
    }>;
  }>;
  getDashboardSafetyWorkChecklistInspections(
    checklistId: string,
    params: {
      from: string;
      to: string;
      page?: number;
      limit?: number;
      contractId?: string;
    }
  ): Promise<{
    from: string;
    to: string;
    checklistId: string;
    checklistName: string;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
    inspections: Array<{
      inspectionId: string;
      externalId: string | null;
      teamId: string | null;
      teamName: string | null;
      serviceOrderId: string | null;
      serviceOrderNumber: string | null;
      serviceOrderAddress: string | null;
      module: ModuleType;
      evaluationModule?: InvestmentWorkEvaluationModule | null;
      status: InspectionStatus;
      scorePercent: number;
      finishedAt: string | null;
      createdAt: string;
    }>;
  }>;
  getDashboardSafetyWorkTeamRankingInspections(
    teamId: string,
    params: {
      from: string;
      to: string;
      page?: number;
      limit?: number;
      contractId?: string;
    }
  ): Promise<{
    from: string;
    to: string;
    teamId: string;
    teamName: string;
    metric: DashboardTeamRankingMetric;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
    inspections: Array<{
      inspectionId: string;
      externalId: string | null;
      serviceOrderId: string;
      serviceOrderNumber: string;
      serviceOrderAddress: string | null;
      module: ModuleType;
      evaluationModule?: InvestmentWorkEvaluationModule | null;
      status: InspectionStatus;
      scorePercent: number;
      finishedAt: string | null;
      createdAt: string;
    }>;
  }>;
  getDashboardTeam(
    teamId: string,
    params?: { from?: string; to?: string; module?: ModuleType; contractId?: string }
  ): Promise<{
    teamId: string;
    teamName: string;
    averagePercent: number;
    inspectionsCount: number;
    pendingCount: number;
    paralyzedCount: number;
    paralysisRatePercent: number;
  }>;
  getDashboardQualityByService(params: {
    from: string;
    to: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{
    period: string[];
    services: Array<{
      serviceKey: string;
      serviceLabel: string;
      series: Array<{
        month: string;
        qualityPercent: number;
        inspectionsCount: number;
      }>;
      growth: {
        fromMonth: string;
        toMonth: string;
        growthPercent: number;
        deltaPoints: number;
      } | null;
    }>;
  }>;
  getDashboardSafetyWorkQualityByService(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    period: string[];
    services: Array<{
      serviceKey: string;
      serviceLabel: string;
      series: Array<{
        month: string;
        qualityPercent: number;
        inspectionsCount: number;
      }>;
      growth: {
        fromMonth: string;
        toMonth: string;
        growthPercent: number;
        deltaPoints: number;
      } | null;
    }>;
  }>;
  getDashboardCurrentMonthByService(params?: {
    month?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{
    month: string;
    summary: {
      averagePercent: number;
      inspectionsCount: number;
      pendingAdjustmentsCount: number;
    };
    services: Array<{
      serviceKey: string;
      serviceLabel: string;
      qualityPercent: number;
      inspectionsCount: number;
      teamsCount: number;
    }>;
  }>;
  getDashboardNonConformitiesByChecklist(params: {
    from: string;
    to: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
    limitPerChecklist?: number;
  }): Promise<{
    from: string;
    to: string;
    module?: ModuleType;
    teamId?: string;
    limitPerChecklist: number;
    checklists: Array<{
      checklistId: string;
      checklistName: string;
      sectorName?: string;
      totalNonConformities: number;
      questions: Array<{
        checklistItemId: string;
        checklistItemTitle: string;
        nonConformitiesCount: number;
        answersCount: number;
        nonConformityRatePercent: number;
      }>;
    }>;
  }>;
  getDashboardNonConformitiesByTeam(params: {
    from: string;
    to: string;
    teamId: string;
    module?: ModuleType;
    contractId?: string;
    limit?: number;
  }): Promise<{
    from: string;
    to: string;
    module?: ModuleType;
    teamId: string;
    limit: number;
    checklists: Array<{
      checklistId: string;
      checklistName: string;
      sectorName?: string;
      totalNonConformities: number;
      questions: Array<{
        checklistItemId: string;
        checklistItemTitle: string;
        nonConformitiesCount: number;
        answersCount: number;
        nonConformityRatePercent: number;
      }>;
    }>;
  }>;
  getDashboardSafetyWorkNonConformitiesList(params: {
    from: string;
    to: string;
    teamId?: string;
    contractId?: string;
    limitPerChecklist?: number;
  }): Promise<{
    from: string;
    to: string;
    teamId?: string;
    limitPerChecklist: number;
    modules: Array<{
      module: "SEGURANCA_TRABALHO";
      sectors: Array<{
        sectorName: string;
        checklists: Array<{
          checklistId: string;
          checklistName: string;
          totalNonConformities: number;
          questions: Array<{
            checklistItemId: string;
            checklistItemTitle: string;
            nonConformitiesCount: number;
            answersCount: number;
            nonConformityRatePercent: number;
          }>;
        }>;
      }>;
    }>;
  }>;
  getDashboardSafetyWorkNonConformitiesByChecklist(params: {
    from: string;
    to: string;
    contractId?: string;
    limitPerChecklist?: number;
  }): Promise<{
    from: string;
    to: string;
    limitPerChecklist: number;
    checklists: Array<{
      checklistId: string;
      checklistName: string;
      sectorName?: string;
      totalNonConformities: number;
      questions: Array<{
        checklistItemId: string;
        checklistItemTitle: string;
        nonConformitiesCount: number;
        answersCount: number;
        nonConformityRatePercent: number;
      }>;
    }>;
  }>;
  getDashboardSafetyWorkNonConformitiesByTeam(params: {
    from: string;
    to: string;
    teamId: string;
    contractId?: string;
    limit?: number;
  }): Promise<{
    from: string;
    to: string;
    teamId: string;
    limit: number;
    checklists: Array<{
      checklistId: string;
      checklistName: string;
      sectorName?: string;
      totalNonConformities: number;
      questions: Array<{
        checklistItemId: string;
        checklistItemTitle: string;
        nonConformitiesCount: number;
        answersCount: number;
        nonConformityRatePercent: number;
      }>;
    }>;
  }>;
  getDashboardSafetyWorkLowScoreCollaborators(params: {
    from: string;
    to: string;
    contractId?: string;
    lowScoreThreshold?: number;
    limit?: number;
  }): Promise<{
    from: string;
    to: string;
    lowScoreThreshold: number;
    collaborators: Array<{
      collaboratorId: string;
      collaboratorName: string;
      inspectionsCount: number;
      badScoresCount: number;
      badScoreRatePercent: number;
      averagePercent: number;
      worstScorePercent: number;
      bestScorePercent: number;
    }>;
  }>;
  getDashboardQualityInspectorsProduction(params: {
    from: string;
    to: string;
    contractId?: string;
    module?: ModuleType;
  }): Promise<{
    from: string;
    to: string;
    days: string[];
    inspectors: Array<{
      userId: string;
      userName: string;
      inspectionsCount: number;
      daysWithInspections: number;
      dailyAverage: number;
      dailyCounts: Array<{ date: string; count: number }>;
    }>;
  }>;
  getDashboardQualityForemenRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    foremen: Array<{
      foremanId: string;
      foremanName: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardQualityFieldSupervisorsRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    supervisors: Array<{
      id: string;
      name: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardQualityCoordinatorsRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    coordinators: Array<{
      id: string;
      name: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardSafetyWorkForemenRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    foremen: Array<{
      foremanId: string;
      foremanName: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardSafetyWorkFieldSupervisorsRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    supervisors: Array<{
      id: string;
      name: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardSafetyWorkCoordinatorsRanking(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    coordinators: Array<{
      id: string;
      name: string;
      teams: Array<{ id: string; name: string }>;
      averagePercent: number;
      inspectionsCount: number;
      nonConformitiesCount: number;
      pendingAdjustmentsCount: number;
      resolvedCount: number;
    }>;
  }>;
  getDashboardSafetyWorkInspectorsProduction(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    days: string[];
    inspectors: Array<{
      userId: string;
      userName: string;
      inspectionsCount: number;
      daysWithInspections: number;
      dailyAverage: number;
      dailyCounts: Array<{ date: string; count: number }>;
    }>;
  }>;
  getDashboardTeamPerformanceByTeams(params: {
    from: string;
    to: string;
    teamIds: string[];
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    teamIds: string[];
    summary: {
      averagePercent: number;
      previousAveragePercent: number;
      inspectionsCount: number;
      pendingAdjustmentsCount: number;
    };
    teams: Array<{
      teamId: string;
      teamName: string;
      averagePercent: number;
      inspectionsCount: number;
      pendingAdjustmentsCount: number;
      collaborators: Array<{
        collaboratorId: string;
        collaboratorName: string;
        qualityPercent: number;
        inspectionsCount: number;
      }>;
    }>;
  }>;
  getDashboardSafetyWorkTeamPerformanceByTeams(params: {
    from: string;
    to: string;
    teamIds: string[];
    contractId?: string;
  }): Promise<{
    from: string;
    to: string;
    teamIds: string[];
    summary: {
      averagePercent: number;
      previousAveragePercent: number;
      inspectionsCount: number;
      pendingAdjustmentsCount: number;
    };
    teams: Array<{
      teamId: string;
      teamName: string;
      averagePercent: number;
      inspectionsCount: number;
      pendingAdjustmentsCount: number;
      collaborators: Array<{
        collaboratorId: string;
        collaboratorName: string;
        qualityPercent: number;
        inspectionsCount: number;
      }>;
    }>;
  }>;

  createInspection(input: {
    module: ModuleType;
    inspectionScope?: InspectionScope;
    teamId?: string;
    checklistId: string;
    contractId?: string;
    serviceOrderId?: string;
    investmentWorkId?: string;
    evaluationModule?: InvestmentWorkEvaluationModule;
    collaboratorIds?: string[];
    serviceDescription: string;
    locationDescription: string;
    createdByUserId: string;
    claimPendingStage?: boolean;
  }): Promise<Inspection>;
  getInspection(externalId: string, forceApi?: boolean): Promise<Inspection | null>;
  deleteInspection(externalId: string): Promise<void>;
  changeInspectionsTeam(inspectionIds: string[], teamId: string): Promise<void>;
  listInspections(): Promise<InspectionListItem[]>;
  listInspectionsByUser(userId: string): Promise<InspectionListItem[]>;
  /** Lista para perfil FISCAL: online = API + local (rascunhos); offline = só local. */
  listInspectionsForFiscal(userId: string): Promise<InspectionListItem[]>;
  listPendingAdjustments(): Promise<InspectionListItem[]>;
  updateInspection(externalId: string, updates: Partial<Inspection>): Promise<Inspection>;
  updateInspectionOnline(externalId: string, updates: Partial<Inspection>): Promise<Inspection>;
  setInspectionItemsOnline(externalId: string, items: InspectionItem[]): Promise<InspectionItem[]>;
  addInspectionEvidenceOnline(
    inspectionId: string,
    inspectionExternalId: string,
    file: File,
    inspectionItemId?: string
  ): Promise<Evidence>;
  resolveInspectionItem(
    inspectionServerId: string,
    itemId: string,
    options: {
      resolutionNotes: string;
      /** URL da imagem (recomendado: upload no Cloudinary). Evite base64 para não exceder limite do body. */
      resolutionEvidenceUrl?: string;
      /** @deprecated Use resolutionEvidenceUrl (upload primeiro). Base64 pode causar "Entity too large". */
      resolutionEvidenceBase64?: string;
    }
  ): Promise<InspectionItem>;
  finalizeInspection(inspectionId: string): Promise<Inspection>;
  getInspectionPdf(inspectionId: string): Promise<Blob>;
  getInspectionEvidenceFile(inspectionId: string, evidenceId: string): Promise<Blob>;

  updateResolutionPhotos(
    inspectionServerId: string,
    photos: string[]
  ): Promise<Inspection>;

  resolvePendingInspection(
    externalId: string,
    options: {
      resolutionNotes?: string;
      resolutionEvidenceUrl?: string;
      resolutionEvidenceBase64?: string;
    }
  ): Promise<Inspection>;
  paralyzeInspection(id: string, reason: string): Promise<Inspection>;
  unparalyzeInspection(id: string): Promise<Inspection>;
  setInspectionItems(externalId: string, items: InspectionItem[]): Promise<void>;
  getInspectionItems(externalId: string): Promise<InspectionItem[]>;
  saveEvidence(evidence: Evidence): Promise<Evidence>;
  removeEvidence(externalId: string, evidenceId: string): Promise<void>;
  getEvidences(externalId: string): Promise<Evidence[]>;
  saveSignature(signature: Signature): Promise<Signature>;
  getSignature(externalId: string): Promise<Signature | null>;

  /** Upload de imagem para Cloudinary (POST /uploads). Retorna publicId, url e metadados. */
  uploadToCloudinary(
    file: File,
    folder?: "quality/evidences" | "quality/signatures" | "evidences" | "signatures"
  ): Promise<{
    publicId: string;
    url: string;
    bytes: number;
    format: string;
    width: number;
    height: number;
  }>;
  deleteFromCloudinary(publicId: string): Promise<void>;

  getReportTypes(): Promise<ReportType[]>;
  getReportTypeFields(code: string): Promise<ReportTypeField[]>;

  getDashboardQualityNonConformitiesList(params: {
    from: string;
    to: string;
    teamId?: string;
    contractId?: string;
    limitPerChecklist?: number;
  }): Promise<{
    from: string;
    to: string;
    teamId?: string;
    limitPerChecklist: number;
    modules: Array<{
      module: "REMOTO" | "POS_OBRA" | "CAMPO" | "OBRA_SEM_TIPO";
      sectors: Array<{
        sectorName: string;
        checklists: Array<{
          checklistId: string;
          checklistName: string;
          totalNonConformities: number;
          questions: Array<{
            checklistItemId: string;
            checklistItemTitle: string;
            nonConformitiesCount: number;
            answersCount: number;
            nonConformityRatePercent: number;
          }>;
        }>;
      }>;
    }>;
  }>;

  finalizeInspectionWithOptions(
    inspectionId: string,
    body?: { generatePending?: boolean },
  ): Promise<Inspection>;
  approveInspectionResolution(inspectionId: string): Promise<Inspection>;
  rejectInspectionResolution(inspectionId: string, reason: string): Promise<Inspection>;
  listInspectionNotices(): Promise<InspectionNotice[]>;
  markInspectionNoticeRead(id: string): Promise<void>;
}
