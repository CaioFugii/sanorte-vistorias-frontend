import { ApiRepository } from "@/api/repositories/ApiRepository";
import { DashboardTeamRankingMetric } from "@/api/repositories/ApiRepository";
import {
  AccessAction,
  AccessTab,
  AccessProfile,
  Checklist,
  ChecklistItem,
  ChecklistSection,
  Collaborator,
  Contract,
  Coordinator,
  DashboardOverview,
  PerformanceRanking,
  FieldSupervisor,
  Foreman,
  Evidence,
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
  ReportType,
  ReportTypeField,
} from "@/domain";
import { UserRole } from "@/domain/enums";
import { prepareImageForUpload } from "@/utils/prepareImageForUpload";
import { IAppRepository } from "./IAppRepository";

/** Normaliza inspeção vinda da API: serverId (id interno), externalId e itens. */
function normalizeInspectionFromApi(
  inspection: Partial<Inspection> & { id?: string },
  externalId: string
): Inspection {
  const serverId = inspection.id ?? inspection.serverId;
  const routeId = externalId || inspection.externalId || (inspection as { id?: string }).id || "";
  const items = inspection.items?.map((item) => ({
    ...item,
    inspectionExternalId: item.inspectionExternalId ?? routeId,
  }));
  return {
    ...inspection,
    externalId: routeId,
    serverId,
    checklistId: inspection.checklistId ?? "",
    updatedAt: inspection.updatedAt ?? inspection.createdAt ?? new Date().toISOString(),
    createdAt: inspection.createdAt ?? new Date().toISOString(),
    items: items ?? inspection.items,
  } as Inspection;
}

/** Garante externalId preenchido (id da API como fallback) para linhas de listagem enxuta. */
function normalizeInspectionListItem(
  inspection: Partial<InspectionListItem> & { id?: string }
): InspectionListItem {
  const routeId = inspection.externalId ?? inspection.id ?? "";
  const serverId = inspection.serverId ?? inspection.id;
  return {
    externalId: routeId,
    serverId,
    module: inspection.module as ModuleType,
    evaluationModule: inspection.evaluationModule ?? null,
    serviceDescription: inspection.serviceDescription ?? "",
    locationDescription: inspection.locationDescription ?? "",
    team: inspection.team ?? null,
    status: inspection.status as InspectionStatus,
    scorePercent: inspection.scorePercent,
    hasParalysisPenalty: inspection.hasParalysisPenalty,
    paralysisPenaltyPercent: inspection.paralysisPenaltyPercent ?? null,
    pendingItemsCount: inspection.pendingItemsCount,
    pendingItemsPreview: inspection.pendingItemsPreview,
    resolutionRejectionReason: inspection.resolutionRejectionReason ?? null,
    resolutionSubmittedByUserId: inspection.resolutionSubmittedByUserId ?? null,
    resolutionSubmittedAt: inspection.resolutionSubmittedAt ?? null,
    finalizedAt: inspection.finalizedAt,
    createdAt: inspection.createdAt ?? "",
    serviceOrder: inspection.serviceOrder ?? null,
    contract: inspection.contract ?? null,
    investmentWork: inspection.investmentWork ?? null,
  };
}

export class AppRepository implements IAppRepository {
  private readonly apiRepository = new ApiRepository();

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await this.apiRepository.login(email, password);
    sessionStorage.setItem("auth_token", data.accessToken);
    localStorage.removeItem("auth_user");
    return { token: data.accessToken, user: data.user };
  }

  async me(): Promise<User> {
    return this.apiRepository.me();
  }

  logout(): void {
    sessionStorage.removeItem("auth_token");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
  }

  async loadTeams(forceApi = false): Promise<Team[]> {
    void forceApi;
    const result = await this.apiRepository.getTeams({ page: 1, limit: 100 });
    return result.data;
  }

  async loadSectors(forceApi = false): Promise<Sector[]> {
    void forceApi;
    const result = await this.apiRepository.getSectors({ page: 1, limit: 100 });
    return result.data;
  }

  async getTeams(params?: {
    page?: number;
    limit?: number;
    name?: string;
    contractId?: string;
    sectorId?: string;
  }): Promise<PaginatedResponse<Team>> {
    return this.apiRepository.getTeams(params);
  }

  async getTeam(teamId: string): Promise<Team> {
    return this.apiRepository.getTeam(teamId);
  }

  async getSectors(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Sector>> {
    return this.apiRepository.getSectors(params);
  }

  async loadChecklists(forceApi = false): Promise<Checklist[]> {
    void forceApi;
    const result = await this.apiRepository.getChecklists({ page: 1, limit: 100 });
    return result.data;
  }

  async getCachedTeams(): Promise<Team[]> {
    return this.loadTeams();
  }

  async getCachedSectors(): Promise<Sector[]> {
    return this.loadSectors();
  }

  async getCachedChecklists(): Promise<Checklist[]> {
    return this.loadChecklists();
  }

  async getUsers(params?: {
    page?: number;
    limit?: number;
    contractId?: string;
  }): Promise<PaginatedResponse<User>> {
    return this.apiRepository.getUsers(params);
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    contractIds: string[];
    accessProfileId?: string;
  }): Promise<User> {
    return this.apiRepository.createUser(input);
  }

  async updateUser(
    userId: string,
    input: Partial<{
      name: string;
      email: string;
      password: string;
      role: UserRole;
      contractIds: string[];
      accessProfileId: string;
    }>
  ): Promise<User> {
    return this.apiRepository.updateUser(userId, input);
  }

  async deleteUser(userId: string): Promise<void> {
    return this.apiRepository.deleteUser(userId);
  }

  async getAccessProfiles(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AccessProfile>> {
    return this.apiRepository.getAccessProfiles(params);
  }

  async getAccessProfile(id: string): Promise<AccessProfile> {
    return this.apiRepository.getAccessProfile(id);
  }

  async createAccessProfile(input: {
    name: string;
    description?: string;
    areas: AccessTab[];
    actions: AccessAction[];
  }): Promise<AccessProfile> {
    return this.apiRepository.createAccessProfile(input);
  }

  async updateAccessProfile(
    id: string,
    input: { name: string; description?: string; areas: AccessTab[]; actions: AccessAction[] }
  ): Promise<AccessProfile> {
    return this.apiRepository.updateAccessProfile(id, input);
  }

  async duplicateAccessProfile(id: string, name: string): Promise<AccessProfile> {
    return this.apiRepository.duplicateAccessProfile(id, name);
  }

  async deleteAccessProfile(id: string): Promise<void> {
    return this.apiRepository.deleteAccessProfile(id);
  }

  async getFiscals(params?: { contractId?: string }): Promise<{ data: Array<Pick<User, "id" | "name">> }> {
    return this.apiRepository.getFiscals(params);
  }

  async getContracts(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Contract>> {
    return this.apiRepository.getContracts(params);
  }

  async getContract(contractId: string): Promise<Contract> {
    return this.apiRepository.getContract(contractId);
  }

  async createContract(input: { name: string }): Promise<Contract> {
    return this.apiRepository.createContract(input);
  }

  async updateContract(contractId: string, input: Partial<{ name: string }>): Promise<Contract> {
    return this.apiRepository.updateContract(contractId, input);
  }

  async deleteContract(contractId: string): Promise<void> {
    return this.apiRepository.deleteContract(contractId);
  }

  async getCollaborators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    sectorId?: string;
    contractId?: string;
  }): Promise<PaginatedResponse<Collaborator>> {
    return this.apiRepository.getCollaborators(params);
  }

  async createCollaborator(input: {
    name: string;
    sectorId: string;
    contractId: string;
    active: boolean;
  }): Promise<Collaborator> {
    return this.apiRepository.createCollaborator(input);
  }

  async updateCollaborator(
    collaboratorId: string,
    input: Partial<{ name: string; sectorId: string; contractId: string; active: boolean }>
  ): Promise<Collaborator> {
    return this.apiRepository.updateCollaborator(collaboratorId, input);
  }

  async deleteCollaborator(collaboratorId: string): Promise<void> {
    return this.apiRepository.deleteCollaborator(collaboratorId);
  }

  async getForemen(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Foreman>> {
    return this.apiRepository.getForemen(params);
  }

  async createForeman(input: {
    name: string;
    active?: boolean;
    fieldSupervisorId?: string | null;
  }): Promise<Foreman> {
    return this.apiRepository.createForeman(input);
  }

  async updateForeman(
    foremanId: string,
    input: Partial<{ name: string; active: boolean; fieldSupervisorId: string | null }>
  ): Promise<Foreman> {
    return this.apiRepository.updateForeman(foremanId, input);
  }

  async deleteForeman(foremanId: string): Promise<void> {
    return this.apiRepository.deleteForeman(foremanId);
  }

  async getCoordinators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Coordinator>> {
    return this.apiRepository.getCoordinators(params);
  }

  async createCoordinator(input: {
    name: string;
    active?: boolean;
    contractIds: string[];
  }): Promise<Coordinator> {
    return this.apiRepository.createCoordinator(input);
  }

  async updateCoordinator(
    coordinatorId: string,
    input: { name?: string; active?: boolean; contractIds: string[] }
  ): Promise<Coordinator> {
    return this.apiRepository.updateCoordinator(coordinatorId, input);
  }

  async deleteCoordinator(coordinatorId: string): Promise<void> {
    return this.apiRepository.deleteCoordinator(coordinatorId);
  }

  async getFieldSupervisors(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<FieldSupervisor>> {
    return this.apiRepository.getFieldSupervisors(params);
  }

  async createFieldSupervisor(input: {
    name: string;
    active?: boolean;
    coordinatorId: string;
    contractIds: string[];
  }): Promise<FieldSupervisor> {
    return this.apiRepository.createFieldSupervisor(input);
  }

  async updateFieldSupervisor(
    fieldSupervisorId: string,
    input: {
      name?: string;
      active?: boolean;
      coordinatorId: string;
      contractIds: string[];
    }
  ): Promise<FieldSupervisor> {
    return this.apiRepository.updateFieldSupervisor(fieldSupervisorId, input);
  }

  async deleteFieldSupervisor(fieldSupervisorId: string): Promise<void> {
    return this.apiRepository.deleteFieldSupervisor(fieldSupervisorId);
  }

  async createSector(input: { name: string; active: boolean }): Promise<Sector> {
    const sector = await this.apiRepository.createSector(input);
    await this.loadSectors(true);
    return sector;
  }

  async updateSector(
    sectorId: string,
    input: Partial<{ name: string; active: boolean }>
  ): Promise<Sector> {
    const sector = await this.apiRepository.updateSector(sectorId, input);
    await this.loadSectors(true);
    return sector;
  }

  async deleteSector(sectorId: string): Promise<void> {
    await this.apiRepository.deleteSector(sectorId);
    await this.loadSectors(true);
  }

  async createTeam(input: {
    name: string;
    active: boolean;
    isContractor?: boolean;
    collaboratorIds?: string[];
    contractIds: string[];
    sectorIds?: string[];
    foremanId?: string | null;
  }): Promise<Team> {
    const team = await this.apiRepository.createTeam(input);
    await this.loadTeams(true);
    return team;
  }

  async updateTeam(
    teamId: string,
    input: Partial<{ name: string; active: boolean; isContractor: boolean; collaboratorIds?: string[]; contractIds: string[]; sectorIds?: string[]; foremanId: string | null }>
  ): Promise<Team> {
    const team = await this.apiRepository.updateTeam(teamId, input);
    await this.loadTeams(true);
    return team;
  }

  async deleteTeam(teamId: string): Promise<void> {
    await this.apiRepository.deleteTeam(teamId);
    await this.loadTeams(true);
  }

  async getChecklist(checklistId: string): Promise<Checklist> {
    return this.apiRepository.getChecklist(checklistId);
  }

  async getChecklists(params?: {
    module?: ModuleType;
    inspectionScope?: InspectionScope;
    sectorId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Checklist>> {
    return this.apiRepository.getChecklists(params);
  }

  async createChecklist(input: {
    module: ModuleType;
    inspectionScope?: InspectionScope;
    name: string;
    description?: string;
    sectorId: string;
    active: boolean;
    serviceDescriptionSuggestions?: string[];
  }): Promise<Checklist> {
    const checklist = await this.apiRepository.createChecklist(input);
    await this.loadChecklists(true);
    return checklist;
  }

  async updateChecklist(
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
  ): Promise<Checklist> {
    const checklist = await this.apiRepository.updateChecklist(checklistId, input);
    await this.loadChecklists(true);
    return checklist;
  }

  async deleteChecklist(checklistId: string): Promise<void> {
    await this.apiRepository.deleteChecklist(checklistId);
    await this.loadChecklists(true);
  }

  async createChecklistSection(
    checklistId: string,
    input: { name: string; order: number; active: boolean }
  ): Promise<ChecklistSection> {
    return this.apiRepository.createChecklistSection(checklistId, input);
  }

  async updateChecklistSection(
    checklistId: string,
    sectionId: string,
    input: Partial<{ name: string; order: number; active: boolean }>
  ): Promise<ChecklistSection> {
    return this.apiRepository.updateChecklistSection(checklistId, sectionId, input);
  }

  async deleteChecklistSection(checklistId: string, sectionId: string): Promise<void> {
    await this.apiRepository.deleteChecklistSection(checklistId, sectionId);
  }

  async createChecklistItem(
    checklistId: string,
    input: {
      title: string;
      description?: string;
      order: number;
      sectionId: string;
      requiresPhotoOnNonConformity: boolean;
      active: boolean;
    }
  ): Promise<ChecklistItem> {
    return this.apiRepository.createChecklistItem(checklistId, input);
  }

  async updateChecklistItem(
    checklistId: string,
    itemId: string,
    input: Partial<{
      title: string;
      description?: string;
      order: number;
      requiresPhotoOnNonConformity: boolean;
      active: boolean;
    }>
  ): Promise<ChecklistItem> {
    return this.apiRepository.updateChecklistItem(checklistId, itemId, input);
  }

  async deleteChecklistItem(checklistId: string, itemId: string): Promise<void> {
    await this.apiRepository.deleteChecklistItem(checklistId, itemId);
  }

  async uploadChecklistItemReferenceImage(
    checklistId: string,
    itemId: string,
    file: File
  ): Promise<ChecklistItem> {
    return this.apiRepository.uploadChecklistItemReferenceImage(checklistId, itemId, file);
  }

  async getServiceOrders(params?: {
    page?: number;
    limit?: number;
    osNumber?: string;
    sectorId?: string;
    contractId?: string;
    from?: string;
    to?: string;
    field?: boolean;
    remote?: boolean;
    postWork?: boolean;
    postWorkEligible?: boolean;
    equipe?: string;
    resultado?: string;
  }): Promise<PaginatedResponse<ServiceOrder>> {
    return this.apiRepository.getServiceOrders(params);
  }

  async getServiceOrderSummary(params?: {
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
  }): Promise<ServiceOrderStageSummary> {
    return this.apiRepository.getServiceOrderSummary(params);
  }

  async getToDo(params?: ToDoQuery): Promise<PaginatedResponse<ToDoLine>> {
    return this.apiRepository.getToDo(params);
  }

  async getToDoSummary(params?: Omit<ToDoQuery, "page" | "limit">): Promise<ToDoSummary> {
    return this.apiRepository.getToDoSummary(params);
  }

  async exportToDoExcel(
    params?: Omit<ToDoQuery, "page" | "limit">
  ): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.exportToDoExcel(params);
  }

  async exportInvestmentWorksExcel(params?: {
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
  }): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.exportInvestmentWorksExcel(params);
  }

  async getInvestmentWorks(params?: {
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
  }): Promise<PaginatedResponse<InvestmentWork>> {
    return this.apiRepository.getInvestmentWorks(params);
  }

  async getInvestmentWorkSummary(params?: {
    contractId?: string;
    from?: string;
    to?: string;
    address?: string;
    district?: string;
    pdaTeam?: string;
    postWork?: boolean;
  }): Promise<InvestmentWorkSummary> {
    return this.apiRepository.getInvestmentWorkSummary(params);
  }

  async getInvestmentWork(investmentWorkId: string): Promise<InvestmentWork> {
    return this.apiRepository.getInvestmentWork(investmentWorkId);
  }

  async createInvestmentWork(input: {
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
  }): Promise<InvestmentWork> {
    return this.apiRepository.createInvestmentWork(input);
  }

  async updateInvestmentWork(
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
  ): Promise<InvestmentWork> {
    return this.apiRepository.updateInvestmentWork(investmentWorkId, input);
  }

  async deleteInvestmentWork(investmentWorkId: string): Promise<void> {
    return this.apiRepository.deleteInvestmentWork(investmentWorkId);
  }

  async previewInvestmentWorkImport(file: File): Promise<InvestmentWorkImportPreview> {
    return this.apiRepository.previewInvestmentWorkImport(file);
  }

  async importInvestmentWorks(
    file: File,
    contractId: string,
    descriptions: string[]
  ): Promise<InvestmentWorkImportResult> {
    return this.apiRepository.importInvestmentWorks(file, contractId, descriptions);
  }

  async getInvestmentWorkImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InvestmentWorkImportSummary>> {
    return this.apiRepository.getInvestmentWorkImports(params);
  }

  async getInvestmentWorkImport(importId: string): Promise<InvestmentWorkImportDetail> {
    return this.apiRepository.getInvestmentWorkImport(importId);
  }

  async downloadInvestmentWorkImport(
    importId: string
  ): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.downloadInvestmentWorkImport(importId);
  }

  async importServiceOrders(
    file: File,
    contractId: string
  ): Promise<ServiceOrderImportResult> {
    return this.apiRepository.importServiceOrders(file, contractId);
  }

  async getServiceOrderImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ServiceOrderImportSummary>> {
    return this.apiRepository.getServiceOrderImports(params);
  }

  async getServiceOrderImport(importId: string): Promise<ServiceOrderImportDetail> {
    return this.apiRepository.getServiceOrderImport(importId);
  }

  async downloadServiceOrderImport(
    importId: string
  ): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.downloadServiceOrderImport(importId);
  }

  async reprocessServiceOrderImportLine(
    importId: string,
    lineId: string,
    row: Record<string, string>
  ): Promise<ServiceOrderImportLine> {
    return this.apiRepository.reprocessServiceOrderImportLine(importId, lineId, row);
  }

  async previewServiceOrderImportDeletion(
    importId: string
  ): Promise<{ serviceOrderCount: number; inspectionCount: number }> {
    return this.apiRepository.previewServiceOrderImportDeletion(importId);
  }

  async deleteServiceOrderImportInserted(importId: string): Promise<void> {
    return this.apiRepository.deleteServiceOrderImportInserted(importId);
  }

  async deleteServiceOrder(serviceOrderId: string): Promise<void> {
    return this.apiRepository.deleteServiceOrder(serviceOrderId);
  }

  async deleteServiceOrders(ids: string[]): Promise<void> {
    return this.apiRepository.deleteServiceOrders(ids);
  }

  async exportServiceOrdersExcel(params?: {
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
  }): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.exportServiceOrdersExcel(params);
  }

  async exportInspectionsExcel(params?: {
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
  }): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.exportInspectionsExcel(params);
  }

  async exportQualityRankingExcel(params: {
    from: string;
    to: string;
    module?: ModuleType;
    contractId?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    return this.apiRepository.exportQualityRankingExcel(params);
  }

  async getInspections(params?: {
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
  }): Promise<PaginatedResponse<InspectionListItem>> {
    const res = await this.apiRepository.getInspections(params);
    return {
      ...res,
      data: res.data.map((i) =>
        normalizeInspectionListItem(i as Partial<InspectionListItem> & { id?: string })
      ),
    };
  }

  async getMyInspections(params?: {
    page?: number;
    limit?: number;
    osNumber?: string;
    inspectionScope?: InspectionScope;
  }): Promise<PaginatedResponse<InspectionListItem>> {
    const res = await this.apiRepository.getMyInspections(params);
    return {
      ...res,
      data: res.data.map((i) =>
        normalizeInspectionListItem(i as Partial<InspectionListItem> & { id?: string })
      ),
    };
  }

  async getDashboardSummary(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{ averagePercent: number; inspectionsCount: number; pendingCount: number }> {
    return this.apiRepository.getDashboardSummary(params);
  }

  async getDashboardOverview(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<DashboardOverview> {
    return this.apiRepository.getDashboardOverview(params);
  }

  async getPerformanceRanking(params: {
    month: string;
    contractId?: string;
  }): Promise<PerformanceRanking> {
    return this.apiRepository.getPerformanceRanking(params);
  }

  async getDashboardQualitySummary(params?: {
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
  }> {
    return this.apiRepository.getDashboardQualitySummary(params);
  }

  async getDashboardSafetyWorkSummary(params?: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkSummary(params);
  }

  async getDashboardTeamRanking(params?: {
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
  > {
    return this.apiRepository.getDashboardTeamRanking(params);
  }

  async getDashboardTeamRankingSafetyWork(params?: {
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
  > {
    return this.apiRepository.getDashboardTeamRankingSafetyWork(params);
  }

  async getDashboardTeamRankingInspections(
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
  }> {
    return this.apiRepository.getDashboardTeamRankingInspections(teamId, params);
  }

  async getDashboardSafetyWorkTeamRankingInspections(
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkTeamRankingInspections(teamId, params);
  }

  async getDashboardSafetyWorkChecklistInspections(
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkChecklistInspections(checklistId, params);
  }

  async getDashboardTeam(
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
  }> {
    return this.apiRepository.getDashboardTeam(teamId, params);
  }

  async getDashboardQualityByService(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityByService(params);
  }

  async getDashboardSafetyWorkQualityByService(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkQualityByService(params);
  }

  async getDashboardCurrentMonthByService(params?: {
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
  }> {
    return this.apiRepository.getDashboardCurrentMonthByService(params);
  }

  async getDashboardNonConformitiesByChecklist(params: {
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
  }> {
    return this.apiRepository.getDashboardNonConformitiesByChecklist(params);
  }

  async getDashboardNonConformitiesByTeam(params: {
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
  }> {
    return this.apiRepository.getDashboardNonConformitiesByTeam(params);
  }

  async getDashboardSafetyWorkNonConformitiesList(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkNonConformitiesList(params);
  }

  async getDashboardSafetyWorkNonConformitiesByChecklist(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkNonConformitiesByChecklist(params);
  }

  async getDashboardSafetyWorkNonConformitiesByTeam(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkNonConformitiesByTeam(params);
  }

  async getDashboardSafetyWorkLowScoreCollaborators(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkLowScoreCollaborators(params);
  }

  async getDashboardQualityInspectorsProduction(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityInspectorsProduction(params);
  }

  async getDashboardQualityForemenRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityForemenRanking(params);
  }

  async getDashboardQualityFieldSupervisorsRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityFieldSupervisorsRanking(params);
  }

  async getDashboardQualityCoordinatorsRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityCoordinatorsRanking(params);
  }

  async getDashboardSafetyWorkForemenRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkForemenRanking(params);
  }

  async getDashboardSafetyWorkFieldSupervisorsRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkFieldSupervisorsRanking(params);
  }

  async getDashboardSafetyWorkCoordinatorsRanking(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkCoordinatorsRanking(params);
  }

  async getDashboardSafetyWorkInspectorsProduction(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkInspectorsProduction(params);
  }

  async getDashboardTeamPerformanceByTeams(params: {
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
  }> {
    return this.apiRepository.getDashboardTeamPerformanceByTeams(params);
  }

  async getDashboardSafetyWorkTeamPerformanceByTeams(params: {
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
  }> {
    return this.apiRepository.getDashboardSafetyWorkTeamPerformanceByTeams(params);
  }

  async createInspection(input: {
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
  }): Promise<Inspection> {
    const created = await this.apiRepository.createInspection({
      module: input.module,
      inspectionScope: input.inspectionScope,
      checklistId: input.checklistId,
      ...(input.teamId ? { teamId: input.teamId } : {}),
      ...(input.contractId ? { contractId: input.contractId } : {}),
      serviceOrderId: input.serviceOrderId,
      investmentWorkId: input.investmentWorkId,
      evaluationModule: input.evaluationModule,
      collaboratorIds: input.collaboratorIds,
      serviceDescription: input.serviceDescription,
      locationDescription: input.locationDescription,
      ...(input.claimPendingStage ? { claimPendingStage: true } : {}),
    });
    const createdWithId = created as Partial<Inspection> & { id?: string };
    const routeId = createdWithId.externalId ?? createdWithId.id;
    if (!routeId) {
      throw new Error("API retornou vistoria sem id nem externalId");
    }
    return normalizeInspectionFromApi(createdWithId, routeId);
  }

  async finalizeInspection(inspectionId: string): Promise<Inspection> {
    return this.apiRepository.finalizeInspection(inspectionId);
  }

  async getInspectionPdf(inspectionId: string): Promise<Blob> {
    return this.apiRepository.getInspectionPdf(inspectionId);
  }

  async getInspectionEvidenceFile(inspectionId: string, evidenceId: string): Promise<Blob> {
    return this.apiRepository.getInspectionEvidenceFile(inspectionId, evidenceId);
  }

  async getInspection(externalId: string, forceApi = false): Promise<Inspection | null> {
    void forceApi;
    try {
      const inspection = await this.apiRepository.getInspection(externalId);
      return normalizeInspectionFromApi(inspection as Partial<Inspection> & { id?: string }, externalId);
    } catch {
      return null;
    }
  }

  async deleteInspection(externalId: string): Promise<void> {
    const inspection = await this.getInspection(externalId);
    if (!inspection) throw new Error("Vistoria não encontrada.");
    const inspectionId = inspection.serverId ?? externalId;
    await this.apiRepository.deleteInspection(inspectionId);
  }

  async changeInspectionsTeam(inspectionIds: string[], teamId: string): Promise<void> {
    await this.apiRepository.changeInspectionsTeam(inspectionIds, teamId);
  }

  async listInspections(): Promise<InspectionListItem[]> {
    const res = await this.getInspections({ page: 1, limit: 100 });
    return res.data;
  }

  async listInspectionsByUser(userId: string): Promise<InspectionListItem[]> {
    void userId;
    const res = await this.getMyInspections({ page: 1, limit: 100 });
    return res.data;
  }

  async listInspectionsForFiscal(userId: string): Promise<InspectionListItem[]> {
    return this.listInspectionsByUser(userId);
  }

  async listPendingAdjustments(): Promise<InspectionListItem[]> {
    const res = await this.getInspections({
      status: InspectionStatus.PENDENTE_AJUSTE,
      page: 1,
      limit: 100,
    });
    return res.data;
  }

  async updateInspection(externalId: string, updates: Partial<Inspection>): Promise<Inspection> {
    const inspection = await this.getInspection(externalId);
    const inspectionId = inspection?.serverId ?? externalId;
    return this.apiRepository.updateInspection(inspectionId, updates);
  }

  async updateInspectionOnline(externalId: string, updates: Partial<Inspection>): Promise<Inspection> {
    return this.updateInspection(externalId, updates);
  }

  async setInspectionItemsOnline(externalId: string, items: InspectionItem[]): Promise<InspectionItem[]> {
    const inspection = await this.getInspection(externalId);
    if (!inspection) throw new Error("Vistoria não encontrada.");
    const inspectionId = inspection.serverId ?? externalId;
    return this.apiRepository.setInspectionItems(
      inspectionId,
      items.map((item) => ({
        inspectionItemId: item.id,
        answer: item.answer,
        notes: item.notes,
      }))
    );
  }

  async addInspectionEvidenceOnline(
    inspectionId: string,
    inspectionExternalId: string,
    file: File,
    inspectionItemId?: string
  ): Promise<Evidence> {
    const presign = await this.apiRepository.presignInspectionEvidence(inspectionId, {
      contentType: file.type || "image/jpeg",
      contentLength: file.size,
    });

    const created =
      presign.mode === "direct"
        ? await this.uploadEvidenceDirectToStorage(
            inspectionId,
            file,
            presign,
            inspectionItemId
          )
        : await this.apiRepository.addInspectionEvidence(
            inspectionId,
            file,
            inspectionItemId
          );

    return {
      id: created.id,
      inspectionExternalId,
      inspectionItemId: created.inspectionItemId,
      fileName: created.fileName,
      mimeType: created.mimeType,
      cloudinaryPublicId: created.cloudinaryPublicId,
      url: created.url,
      size: created.bytes,
      bytes: created.bytes,
      format: created.format,
      width: created.width,
      height: created.height,
      createdAt: created.createdAt,
    };
  }

  private async uploadEvidenceDirectToStorage(
    inspectionId: string,
    file: File,
    presign: Extract<
      Awaited<ReturnType<ApiRepository["presignInspectionEvidence"]>>,
      { mode: "direct" }
    >,
    inspectionItemId?: string
  ) {
    const response = await fetch(presign.uploadUrl, {
      method: presign.method,
      headers: presign.headers,
      body: file,
    });
    if (!response.ok) {
      throw new Error("Falha ao enviar a imagem para o storage");
    }

    return this.apiRepository.confirmInspectionEvidenceFromStorage(inspectionId, {
      storageKey: presign.storageKey,
      url: presign.publicUrl,
      inspectionItemId,
      fileName: file.name,
      mimeType: file.type || "image/jpeg",
      bytes: file.size,
    });
  }

  async updateResolutionPhotos(
    inspectionServerId: string,
    photos: string[]
  ): Promise<Inspection> {
    return this.apiRepository.updateResolutionPhotos(inspectionServerId, photos);
  }

  async resolvePendingInspection(
    externalId: string,
    options: {
      resolutionNotes?: string;
      resolutionEvidenceUrl?: string;
      resolutionEvidenceBase64?: string;
    }
  ): Promise<Inspection> {
    const evidence = options.resolutionEvidenceUrl ?? options.resolutionEvidenceBase64;
    return this.apiRepository.resolveInspection(externalId, {
      resolutionNotes: options.resolutionNotes,
      resolutionEvidence: evidence,
    });
  }

  async paralyzeInspection(id: string, reason: string): Promise<Inspection> {
    return this.apiRepository.paralyzeInspection(id, reason);
  }

  async unparalyzeInspection(id: string): Promise<Inspection> {
    return this.apiRepository.unparalyzeInspection(id);
  }

  async resolveInspectionItem(
    inspectionServerId: string,
    itemId: string,
    options: {
      resolutionNotes: string;
      resolutionEvidenceUrl?: string;
      resolutionEvidenceBase64?: string;
    }
  ): Promise<InspectionItem> {
    const evidence = options.resolutionEvidenceUrl ?? options.resolutionEvidenceBase64;
    return this.apiRepository.resolveInspectionItem(inspectionServerId, itemId, {
      resolutionNotes: options.resolutionNotes,
      resolutionEvidence: evidence,
    });
  }

  async setInspectionItems(externalId: string, items: InspectionItem[]): Promise<void> {
    const inspection = await this.getInspection(externalId);
    if (!inspection) throw new Error("Vistoria não encontrada.");
    const inspectionId = inspection.serverId ?? externalId;
    await this.apiRepository.setInspectionItems(
      inspectionId,
      items.map((item) => ({
        inspectionItemId: item.id,
        answer: item.answer,
        notes: item.notes,
      }))
    );
  }

  async getInspectionItems(externalId: string): Promise<InspectionItem[]> {
    const inspection = await this.getInspection(externalId);
    return inspection?.items ?? [];
  }

  async saveEvidence(evidence: Evidence): Promise<Evidence> {
    if (evidence.cloudinaryPublicId && evidence.url) {
      return evidence;
    }
    if (evidence.dataUrl) {
      const res = await fetch(evidence.dataUrl);
      const blob = await res.blob();
      const file = new File([blob], evidence.fileName, { type: evidence.mimeType });
      const prepared = await prepareImageForUpload(file);
      const inspectionId = (await this.getInspection(evidence.inspectionExternalId))?.serverId ?? evidence.inspectionExternalId;
      const created = await this.apiRepository.addInspectionEvidence(
        inspectionId,
        prepared,
        evidence.inspectionItemId
      );
      return {
        ...evidence,
        id: created.id,
        cloudinaryPublicId: created.cloudinaryPublicId,
        url: created.url,
        bytes: created.bytes,
        format: created.format,
        width: created.width,
        height: created.height,
      };
    }
    throw new Error("Evidência sem dados para upload (dataUrl ou cloudinaryPublicId).");
  }

  async removeEvidence(externalId: string, evidenceId: string): Promise<void> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }
    const inspection = await this.getInspection(externalId);
    if (!inspection) return;
    const inspectionId = inspection.serverId ?? externalId;
    try {
      await this.apiRepository.deleteInspectionEvidence(inspectionId, evidenceId);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status !== 404) {
        throw err;
      }
    }
  }

  async getEvidences(externalId: string): Promise<Evidence[]> {
    const inspection = await this.getInspection(externalId);
    const list = inspection?.evidences ?? [];
    return list.map((e) => ({
      ...e,
      inspectionExternalId: e.inspectionExternalId ?? externalId,
    }));
  }

  async saveSignature(signature: Signature): Promise<Signature> {
    const inspectionId = signature.inspectionExternalId;
    let imageBase64 = "";
    if (signature.dataUrl?.startsWith("data:")) {
      imageBase64 = signature.dataUrl.split(",")[1] ?? "";
    } else if (signature.url) {
      const res = await fetch(signature.url);
      const blob = await res.blob();
      const reader = new FileReader();
      imageBase64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve((reader.result as string)?.split(",")[1] ?? "");
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
    if (!imageBase64) throw new Error("Assinatura sem imagem (dataUrl ou url).");
    const result = await this.apiRepository.addInspectionSignature(
      inspectionId,
      signature.signerName,
      imageBase64
    );
    return {
      id: result.id,
      inspectionExternalId: signature.inspectionExternalId,
      signerName: result.signerName,
      signerRoleLabel: result.signerRoleLabel,
      cloudinaryPublicId: result.cloudinaryPublicId,
      url: result.url,
      signedAt: result.signedAt,
    };
  }

  async getSignature(externalId: string): Promise<Signature | null> {
    const inspection = await this.getInspection(externalId);
    const sig = inspection?.signatures?.[0];
    if (!sig) return null;
    return {
      ...sig,
      inspectionExternalId: sig.inspectionExternalId ?? externalId,
    };
  }

  async uploadToCloudinary(
    file: File,
    folder: "quality/evidences" | "quality/signatures" | "evidences" | "signatures" = "quality/evidences"
  ): Promise<{
    publicId: string;
    url: string;
    bytes: number;
    format: string;
    width: number;
    height: number;
  }> {
    return this.apiRepository.uploadToCloudinary(file, folder);
  }

  async deleteFromCloudinary(publicId: string): Promise<void> {
    return this.apiRepository.deleteFromCloudinary(publicId);
  }

  async getReportTypes(): Promise<ReportType[]> {
    return this.apiRepository.getReportTypes();
  }

  async getReportTypeFields(code: string): Promise<ReportTypeField[]> {
    return this.apiRepository.getReportTypeFields(code);
  }

  async getDashboardQualityNonConformitiesList(params: {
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
  }> {
    return this.apiRepository.getDashboardQualityNonConformitiesList(params);
  }

  async finalizeInspectionWithOptions(
    inspectionId: string,
    body?: { generatePending?: boolean },
  ): Promise<Inspection> {
    const inspection = await this.apiRepository.finalizeInspectionWithOptions(
      inspectionId,
      body,
    );
    const withId = inspection as Partial<Inspection> & { id?: string };
    const routeId = withId.externalId ?? withId.id ?? inspectionId;
    return normalizeInspectionFromApi(withId, routeId);
  }

  async approveInspectionResolution(inspectionId: string): Promise<Inspection> {
    const inspection = await this.apiRepository.approveInspectionResolution(inspectionId);
    const withId = inspection as Partial<Inspection> & { id?: string };
    const routeId = withId.externalId ?? withId.id ?? inspectionId;
    return normalizeInspectionFromApi(withId, routeId);
  }

  async rejectInspectionResolution(
    inspectionId: string,
    reason: string,
  ): Promise<Inspection> {
    const inspection = await this.apiRepository.rejectInspectionResolution(
      inspectionId,
      reason,
    );
    const withId = inspection as Partial<Inspection> & { id?: string };
    const routeId = withId.externalId ?? withId.id ?? inspectionId;
    return normalizeInspectionFromApi(withId, routeId);
  }

  async listInspectionNotices(): Promise<InspectionNotice[]> {
    return this.apiRepository.listInspectionNotices();
  }

  async markInspectionNoticeRead(id: string): Promise<void> {
    return this.apiRepository.markInspectionNoticeRead(id);
  }
}

export const appRepository = new AppRepository();
