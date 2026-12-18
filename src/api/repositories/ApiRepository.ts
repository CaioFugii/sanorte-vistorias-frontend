import {
  AccessAction,
  AccessTab,
  AccessProfile,
  AuthLoginResponse,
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
  InspectionItem,
  InspectionStatus,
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
  Team,
  User,
  ReportType,
  ReportTypeField,
} from "@/domain";

export interface ServiceOrdersParams {
  page?: number;
  limit?: number;
  osNumber?: string;
  sectorId?: string;
  contractId?: string;
  from?: string;
  to?: string;
  periodFrom?: string;
  periodTo?: string;
  /** Filtra OS já usadas em vistoria CAMPO */
  field?: boolean;
  /** Filtra OS já usadas em vistoria REMOTO */
  remote?: boolean;
  /** Filtra OS já usadas em vistoria POS_OBRA */
  postWork?: boolean;
  /** Só OS cujo resultado exige vistoria de pós-obra */
  postWorkEligible?: boolean;
  /** Busca parcial na equipe PDA */
  equipe?: string;
  /** Busca parcial no resultado da OS */
  resultado?: string;
}

export interface InvestmentWorksParams {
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
}

export type DashboardTeamRankingMetric =
  | "average"
  | "postWork"
  | "remote"
  | "field"
  | "investmentWorks"
  | "safetyWork";
import { apiClient } from "../apiClient";
import { parseContentDispositionFilename } from "@/utils/downloadBlob";
import { UserRole } from "@/domain/enums";

export type EvidenceDirectUpload =
  | { mode: "proxy" }
  | {
      mode: "direct";
      method: "PUT";
      uploadUrl: string;
      headers: Record<string, string>;
      storageKey: string;
      publicUrl: string;
      expiresInSeconds: number;
    };

type InspectionEvidenceResponse = {
  id: string;
  inspectionId?: string;
  inspectionItemId?: string;
  fileName: string;
  mimeType: string;
  cloudinaryPublicId?: string;
  url?: string;
  bytes?: number;
  format?: string;
  width?: number;
  height?: number;
  createdAt: string;
};

export interface CloudinaryUploadResult {
  publicId: string;
  url: string;
  resourceType: string;
  bytes: number;
  format: string;
  width: number;
  height: number;
}

function normalizeChecklistSections(checklist: Checklist): Checklist {
  const sectionItemsById = new Map<string, ChecklistItem[]>();

  for (const item of checklist.items || []) {
    if (!sectionItemsById.has(item.sectionId)) {
      sectionItemsById.set(item.sectionId, []);
    }
    sectionItemsById.get(item.sectionId)?.push(item);
  }

  return {
    ...checklist,
    sections: (checklist.sections || []).map((section) => ({
      ...section,
      title: section.title ?? section.name,
      items: [...(section.items || []), ...(sectionItemsById.get(section.id) || [])]
        .filter(
          (item, index, allItems) => allItems.findIndex((existing) => existing.id === item.id) === index
        )
        .sort((a, b) => a.order - b.order),
    })),
  };
}

export class ApiRepository {
  async login(email: string, password: string): Promise<AuthLoginResponse> {
    const response = await apiClient.post<AuthLoginResponse>("/auth/login", {
      email,
      password,
    });
    return response.data;
  }

  async me(): Promise<User> {
    const response = await apiClient.get<User>("/auth/me");
    return response.data;
  }

  private unwrapPaginated<T>(data: PaginatedResponse<T> | T[]): T[] {
    return Array.isArray(data) ? data : data.data;
  }

  async getUsers(params?: {
    page?: number;
    limit?: number;
    contractId?: string;
  }): Promise<PaginatedResponse<User>> {
    const response = await apiClient.get<PaginatedResponse<User>>("/users", { params });
    return response.data;
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    contractIds: string[];
    accessProfileId?: string;
  }): Promise<User> {
    const response = await apiClient.post<User>("/users", input);
    return response.data;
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
    const response = await apiClient.put<User>(`/users/${userId}`, input);
    return response.data;
  }

  async deleteUser(userId: string): Promise<void> {
    await apiClient.delete(`/users/${userId}`);
  }

  async getAccessProfiles(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AccessProfile>> {
    const response = await apiClient.get<PaginatedResponse<AccessProfile>>("/access-profiles", {
      params,
    });
    return response.data;
  }

  async getAccessProfile(id: string): Promise<AccessProfile> {
    const response = await apiClient.get<AccessProfile>(`/access-profiles/${id}`);
    return response.data;
  }

  async createAccessProfile(input: {
    name: string;
    description?: string;
    areas: AccessTab[];
    actions: AccessAction[];
  }): Promise<AccessProfile> {
    const response = await apiClient.post<AccessProfile>("/access-profiles", input);
    return response.data;
  }

  async updateAccessProfile(
    id: string,
    input: { name: string; description?: string; areas: AccessTab[]; actions: AccessAction[] }
  ): Promise<AccessProfile> {
    const response = await apiClient.put<AccessProfile>(`/access-profiles/${id}`, input);
    return response.data;
  }

  async duplicateAccessProfile(id: string, name: string): Promise<AccessProfile> {
    const response = await apiClient.post<AccessProfile>(`/access-profiles/${id}/duplicate`, {
      name,
    });
    return response.data;
  }

  async deleteAccessProfile(id: string): Promise<void> {
    await apiClient.delete(`/access-profiles/${id}`);
  }

  async getFiscals(params?: { contractId?: string }): Promise<{ data: Array<Pick<User, "id" | "name">> }> {
    const response = await apiClient.get<{ data: Array<Pick<User, "id" | "name">> }>("/users/fiscals", { params });
    return response.data;
  }

  async getContracts(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Contract>> {
    const response = await apiClient.get<PaginatedResponse<Contract> | Contract[]>("/contracts", { params });
    const data = this.unwrapPaginated(response.data);
    if (Array.isArray(response.data)) {
      return {
        data,
        meta: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
    return response.data;
  }

  async getContract(contractId: string): Promise<Contract> {
    const response = await apiClient.get<Contract>(`/contracts/${contractId}`);
    return response.data;
  }

  async createContract(input: { name: string }): Promise<Contract> {
    const response = await apiClient.post<Contract>("/contracts", input);
    return response.data;
  }

  async updateContract(contractId: string, input: Partial<{ name: string }>): Promise<Contract> {
    const response = await apiClient.put<Contract>(`/contracts/${contractId}`, input);
    return response.data;
  }

  async deleteContract(contractId: string): Promise<void> {
    await apiClient.delete(`/contracts/${contractId}`);
  }


  async getTeams(params?: {
    page?: number;
    limit?: number;
    name?: string;
    contractId?: string;
    sectorId?: string;
  }): Promise<PaginatedResponse<Team>> {
    const response = await apiClient.get<PaginatedResponse<Team> | Team[]>("/teams", { params });
    const data = this.unwrapPaginated(response.data);
    if (Array.isArray(response.data)) {
      return {
        data,
        meta: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
    return response.data;
  }

  async getTeam(teamId: string): Promise<Team> {
    const response = await apiClient.get<Team>(`/teams/${teamId}`);
    return response.data;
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
    const response = await apiClient.post<Team>("/teams", input);
    return response.data;
  }

  async updateTeam(
    teamId: string,
    input: Partial<{ name: string; active: boolean; isContractor: boolean; collaboratorIds?: string[]; contractIds: string[]; sectorIds?: string[]; foremanId: string | null }>
  ): Promise<Team> {
    const response = await apiClient.put<Team>(`/teams/${teamId}`, input);
    return response.data;
  }

  async deleteTeam(teamId: string): Promise<void> {
    await apiClient.delete(`/teams/${teamId}`);
  }

  async getSectors(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Sector>> {
    const response = await apiClient.get<PaginatedResponse<Sector> | Sector[]>("/sectors", { params });
    const data = this.unwrapPaginated(response.data);
    if (Array.isArray(response.data)) {
      return {
        data,
        meta: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
    return response.data;
  }

  async createSector(input: { name: string; active: boolean }): Promise<Sector> {
    const response = await apiClient.post<Sector>("/sectors", input);
    return response.data;
  }

  async updateSector(
    sectorId: string,
    input: Partial<{ name: string; active: boolean }>
  ): Promise<Sector> {
    const response = await apiClient.put<Sector>(`/sectors/${sectorId}`, input);
    return response.data;
  }

  async deleteSector(sectorId: string): Promise<void> {
    await apiClient.delete(`/sectors/${sectorId}`);
  }

  async getCollaborators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    sectorId?: string;
    contractId?: string;
  }): Promise<PaginatedResponse<Collaborator>> {
    const response = await apiClient.get<PaginatedResponse<Collaborator> | Collaborator[]>(
      "/collaborators",
      { params }
    );
    const data = this.unwrapPaginated(response.data);
    if (Array.isArray(response.data)) {
      return {
        data,
        meta: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
    return response.data;
  }

  async createCollaborator(input: {
    name: string;
    sectorId: string;
    contractId: string;
    active: boolean;
  }): Promise<Collaborator> {
    const response = await apiClient.post<Collaborator>("/collaborators", input);
    return response.data;
  }

  async updateCollaborator(
    collaboratorId: string,
    input: Partial<{ name: string; sectorId: string; contractId: string; active: boolean }>
  ): Promise<Collaborator> {
    const response = await apiClient.put<Collaborator>(`/collaborators/${collaboratorId}`, input);
    return response.data;
  }

  async deleteCollaborator(collaboratorId: string): Promise<void> {
    await apiClient.delete(`/collaborators/${collaboratorId}`);
  }

  async getForemen(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Foreman>> {
    const response = await apiClient.get<PaginatedResponse<Foreman>>("/foremen", { params });
    return response.data;
  }

  async createForeman(input: {
    name: string;
    active?: boolean;
    fieldSupervisorId?: string | null;
  }): Promise<Foreman> {
    const response = await apiClient.post<Foreman>("/foremen", input);
    return response.data;
  }

  async updateForeman(
    foremanId: string,
    input: Partial<{ name: string; active: boolean; fieldSupervisorId: string | null }>
  ): Promise<Foreman> {
    const response = await apiClient.put<Foreman>(`/foremen/${foremanId}`, input);
    return response.data;
  }

  async deleteForeman(foremanId: string): Promise<void> {
    await apiClient.delete(`/foremen/${foremanId}`);
  }

  async getCoordinators(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<Coordinator>> {
    const response = await apiClient.get<PaginatedResponse<Coordinator>>("/coordinators", { params });
    return response.data;
  }

  async createCoordinator(input: {
    name: string;
    active?: boolean;
    contractIds: string[];
  }): Promise<Coordinator> {
    const response = await apiClient.post<Coordinator>("/coordinators", input);
    return response.data;
  }

  async updateCoordinator(
    coordinatorId: string,
    input: { name?: string; active?: boolean; contractIds: string[] }
  ): Promise<Coordinator> {
    const response = await apiClient.put<Coordinator>(`/coordinators/${coordinatorId}`, input);
    return response.data;
  }

  async deleteCoordinator(coordinatorId: string): Promise<void> {
    await apiClient.delete(`/coordinators/${coordinatorId}`);
  }

  async getFieldSupervisors(params?: {
    page?: number;
    limit?: number;
    name?: string;
    active?: boolean;
  }): Promise<PaginatedResponse<FieldSupervisor>> {
    const response = await apiClient.get<PaginatedResponse<FieldSupervisor>>("/field-supervisors", {
      params,
    });
    return response.data;
  }

  async createFieldSupervisor(input: {
    name: string;
    active?: boolean;
    coordinatorId: string;
    contractIds: string[];
  }): Promise<FieldSupervisor> {
    const response = await apiClient.post<FieldSupervisor>("/field-supervisors", input);
    return response.data;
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
    const response = await apiClient.put<FieldSupervisor>(
      `/field-supervisors/${fieldSupervisorId}`,
      input
    );
    return response.data;
  }

  async deleteFieldSupervisor(fieldSupervisorId: string): Promise<void> {
    await apiClient.delete(`/field-supervisors/${fieldSupervisorId}`);
  }

  async getChecklist(checklistId: string): Promise<Checklist> {
    const response = await apiClient.get<Checklist>(`/checklists/${checklistId}`);
    return normalizeChecklistSections(response.data);
  }

  async getChecklists(params?: {
    module?: ModuleType;
    inspectionScope?: InspectionScope;
    sectorId?: string;
    active?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Checklist>> {
    const response = await apiClient.get<PaginatedResponse<Checklist> | Checklist[]>(
      "/checklists",
      {
        params,
      }
    );
    const data = this.unwrapPaginated(response.data).map(normalizeChecklistSections);
    if (Array.isArray(response.data)) {
      return {
        data,
        meta: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
    return { ...response.data, data };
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
    const response = await apiClient.post<Checklist>("/checklists", input);
    return normalizeChecklistSections(response.data);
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
    const response = await apiClient.put<Checklist>(`/checklists/${checklistId}`, input);
    return normalizeChecklistSections(response.data);
  }

  async deleteChecklist(checklistId: string): Promise<void> {
    await apiClient.delete(`/checklists/${checklistId}`);
  }

  async createChecklistSection(
    checklistId: string,
    input: { name: string; order: number; active: boolean }
  ): Promise<ChecklistSection> {
    const response = await apiClient.post<ChecklistSection>(`/checklists/${checklistId}/sections`, input);
    return response.data;
  }

  async updateChecklistSection(
    checklistId: string,
    sectionId: string,
    input: Partial<{ name: string; order: number; active: boolean }>
  ): Promise<ChecklistSection> {
    const response = await apiClient.put<ChecklistSection>(
      `/checklists/${checklistId}/sections/${sectionId}`,
      input
    );
    return response.data;
  }

  async deleteChecklistSection(checklistId: string, sectionId: string): Promise<void> {
    await apiClient.delete(`/checklists/${checklistId}/sections/${sectionId}`);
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
    const response = await apiClient.post<ChecklistItem>(`/checklists/${checklistId}/items`, input);
    return response.data;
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
    const response = await apiClient.put<ChecklistItem>(`/checklists/${checklistId}/items/${itemId}`, input);
    return response.data;
  }

  async deleteChecklistItem(checklistId: string, itemId: string): Promise<void> {
    await apiClient.delete(`/checklists/${checklistId}/items/${itemId}`);
  }

  async uploadChecklistItemReferenceImage(
    checklistId: string,
    itemId: string,
    file: File
  ): Promise<ChecklistItem> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ChecklistItem>(
      `/checklists/${checklistId}/items/${itemId}/reference-image`,
      formData
    );
    return response.data;
  }

  async getServiceOrders(
    params?: ServiceOrdersParams
  ): Promise<PaginatedResponse<ServiceOrder>> {
    const response = await apiClient.get<PaginatedResponse<ServiceOrder>>(
      "/service-orders",
      { params }
    );
    return response.data;
  }

  async getServiceOrderSummary(
    params?: Omit<ServiceOrdersParams, "page" | "limit" | "periodFrom" | "periodTo" | "postWorkEligible">
  ): Promise<ServiceOrderStageSummary> {
    const response = await apiClient.get<ServiceOrderStageSummary>(
      "/service-orders/summary",
      { params }
    );
    return response.data;
  }

  async getToDo(params?: ToDoQuery): Promise<PaginatedResponse<ToDoLine>> {
    const response = await apiClient.get<PaginatedResponse<ToDoLine>>("/service-orders/to-do", {
      params,
    });
    return response.data;
  }

  async getToDoSummary(params?: Omit<ToDoQuery, "page" | "limit">): Promise<ToDoSummary> {
    const response = await apiClient.get<ToDoSummary>("/service-orders/to-do/summary", { params });
    return response.data;
  }

  async exportToDoExcel(
    params?: Omit<ToDoQuery, "page" | "limit">
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>("/service-orders/to-do/export", {
      params,
      responseType: "blob",
      timeout: 60000,
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "a-realizar.xlsx";
    return { blob: response.data, filename };
  }

  async exportInvestmentWorksExcel(
    params?: Omit<InvestmentWorksParams, "page" | "limit">
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>("/investment-works/export", {
      params,
      responseType: "blob",
      timeout: 60000,
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "obras-inv.xlsx";
    return { blob: response.data, filename };
  }

  async getInvestmentWorks(
    params?: InvestmentWorksParams
  ): Promise<PaginatedResponse<InvestmentWork>> {
    const response = await apiClient.get<PaginatedResponse<InvestmentWork>>(
      "/investment-works",
      { params }
    );
    return response.data;
  }

  async getInvestmentWork(investmentWorkId: string): Promise<InvestmentWork> {
    const response = await apiClient.get<InvestmentWork>(`/investment-works/${investmentWorkId}`);
    return response.data;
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
    const response = await apiClient.post<InvestmentWork>("/investment-works", input);
    return response.data;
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
    const response = await apiClient.put<InvestmentWork>(`/investment-works/${investmentWorkId}`, input);
    return response.data;
  }

  async deleteInvestmentWork(investmentWorkId: string): Promise<void> {
    await apiClient.delete(`/investment-works/${investmentWorkId}`);
  }

  async getInvestmentWorkSummary(
    params?: Omit<InvestmentWorksParams, "page" | "limit" | "status" | "search" | "active" | "origin">
  ): Promise<InvestmentWorkSummary> {
    const response = await apiClient.get<InvestmentWorkSummary>("/investment-works/summary", { params });
    return response.data;
  }

  async previewInvestmentWorkImport(file: File): Promise<InvestmentWorkImportPreview> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<InvestmentWorkImportPreview>(
      "/investment-works/imports/preview",
      formData
    );
    return response.data;
  }

  async importInvestmentWorks(
    file: File,
    contractId: string,
    descriptions: string[]
  ): Promise<InvestmentWorkImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("contractId", contractId);
    formData.append("descriptions", JSON.stringify(descriptions));
    const response = await apiClient.post<InvestmentWorkImportResult>(
      "/investment-works/imports",
      formData
    );
    return response.data;
  }

  async getInvestmentWorkImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InvestmentWorkImportSummary>> {
    const response = await apiClient.get<PaginatedResponse<InvestmentWorkImportSummary>>(
      "/investment-works/imports",
      { params }
    );
    return response.data;
  }

  async getInvestmentWorkImport(importId: string): Promise<InvestmentWorkImportDetail> {
    const response = await apiClient.get<InvestmentWorkImportDetail>(
      `/investment-works/imports/${importId}`
    );
    return response.data;
  }

  async downloadInvestmentWorkImport(
    importId: string
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>(`/investment-works/imports/${importId}/file`, {
      responseType: "blob",
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ?? "obras.xlsx";
    return { blob: response.data, filename };
  }

  async importServiceOrders(file: File, contractId: string): Promise<ServiceOrderImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("contractId", contractId);
    const response = await apiClient.post<ServiceOrderImportResult>("/service-orders/import", formData);
    return response.data;
  }

  async getServiceOrderImports(params?: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ServiceOrderImportSummary>> {
    const response = await apiClient.get<PaginatedResponse<ServiceOrderImportSummary>>(
      "/service-orders/imports",
      { params }
    );
    return response.data;
  }

  async getServiceOrderImport(importId: string): Promise<ServiceOrderImportDetail> {
    const response = await apiClient.get<ServiceOrderImportDetail>(
      `/service-orders/imports/${importId}`
    );
    return response.data;
  }

  async downloadServiceOrderImport(
    importId: string
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>(`/service-orders/imports/${importId}/file`, {
      responseType: "blob",
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "ordens-de-servico.xlsx";
    return { blob: response.data, filename };
  }

  async reprocessServiceOrderImportLine(
    importId: string,
    lineId: string,
    row: Record<string, string>
  ): Promise<ServiceOrderImportLine> {
    const response = await apiClient.post<ServiceOrderImportLine>(
      `/service-orders/imports/${importId}/lines/${lineId}/reprocess`,
      { row }
    );
    return response.data;
  }

  async previewServiceOrderImportDeletion(
    importId: string
  ): Promise<{ serviceOrderCount: number; inspectionCount: number }> {
    const response = await apiClient.get<{ serviceOrderCount: number; inspectionCount: number }>(
      `/service-orders/imports/${importId}/inserted`
    );
    return response.data;
  }

  async deleteServiceOrderImportInserted(importId: string): Promise<void> {
    await apiClient.delete(`/service-orders/imports/${importId}/inserted`);
  }

  async deleteServiceOrder(serviceOrderId: string): Promise<void> {
    await apiClient.delete(`/service-orders/${serviceOrderId}`);
  }

  async deleteServiceOrders(ids: string[]): Promise<void> {
    await apiClient.post("/service-orders/bulk-delete", { ids });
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
    const response = await apiClient.get<Blob>("/service-orders/export", {
      params,
      responseType: "blob",
      timeout: 60000,
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "ordens-de-servico.xlsx";
    return { blob: response.data, filename };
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
    const response = await apiClient.get<PaginatedResponse<InspectionListItem>>("/inspections", {
      params: {
        ...params,
        modules: params?.modules?.join(","),
      },
    });
    return response.data;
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
    const response = await apiClient.get<Blob>("/inspections/export", {
      params: {
        ...params,
        modules: params?.modules?.join(","),
      },
      responseType: "blob",
      timeout: 60000,
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "vistorias.xlsx";
    return { blob: response.data, filename };
  }

  async exportQualityRankingExcel(params: {
    from: string;
    to: string;
    module?: ModuleType;
    contractId?: string;
  }): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>("/dashboards/quality/ranking/teams/export", {
      params,
      responseType: "blob",
      timeout: 60000,
    });
    const filename =
      parseContentDispositionFilename(response.headers["content-disposition"]) ??
      "ranking-qualidade.xlsx";
    return { blob: response.data, filename };
  }

  async getMyInspections(params?: {
    page?: number;
    limit?: number;
    osNumber?: string;
    inspectionScope?: InspectionScope;
  }): Promise<PaginatedResponse<InspectionListItem>> {
    const response = await apiClient.get<PaginatedResponse<InspectionListItem>>("/inspections/mine", { params });
    return response.data;
  }

  async getInspection(id: string): Promise<Inspection> {
    const response = await apiClient.get<Inspection>(`/inspections/${id}`);
    return response.data;
  }

  async getReportTypes(): Promise<ReportType[]> {
    const response = await apiClient.get<ReportType[]>("/reports/types");
    return response.data;
  }

  async getReportTypeFields(code: string): Promise<ReportTypeField[]> {
    const response = await apiClient.get<ReportTypeField[]>(`/reports/types/${code}/fields`);
    return response.data;
  }

  async deleteInspection(id: string): Promise<void> {
    await apiClient.delete(`/inspections/${id}`);
  }

  async changeInspectionsTeam(inspectionIds: string[], teamId: string): Promise<void> {
    await apiClient.post("/inspections/bulk-team", { inspectionIds, teamId });
  }

  async createInspection(input: {
    module: ModuleType;
    inspectionScope?: InspectionScope;
    checklistId: string;
    teamId?: string;
    contractId?: string;
    serviceOrderId?: string;
    investmentWorkId?: string;
    evaluationModule?: InvestmentWorkEvaluationModule;
    serviceDescription: string;
    locationDescription?: string;
    collaboratorIds?: string[];
    claimPendingStage?: boolean;
    externalId?: string;
    createdOffline?: boolean;
    syncedAt?: string;
  }): Promise<Inspection> {
    const payload: Record<string, unknown> = {
      module: input.module,
      inspectionScope: input.inspectionScope,
      checklistId: input.checklistId,
      serviceDescription: input.serviceDescription,
      locationDescription: input.locationDescription ?? "",
      collaboratorIds: input.collaboratorIds,
    };
    if (input.teamId) payload.teamId = input.teamId;
    if (input.contractId) payload.contractId = input.contractId;
    if (input.serviceOrderId) payload.serviceOrderId = input.serviceOrderId;
    if (input.investmentWorkId) payload.investmentWorkId = input.investmentWorkId;
    if (input.evaluationModule) payload.evaluationModule = input.evaluationModule;
    if (input.externalId) payload.externalId = input.externalId;
    if (input.createdOffline !== undefined) payload.createdOffline = input.createdOffline;
    if (input.syncedAt) payload.syncedAt = input.syncedAt;
    if (input.claimPendingStage) payload.claimPendingStage = true;
    const response = await apiClient.post<Inspection>("/inspections", payload);
    return response.data;
  }

  async addInspectionSignature(
    inspectionId: string,
    signerName: string,
    imageBase64: string
  ): Promise<{
    id: string;
    inspectionId: string;
    signerName: string;
    signerRoleLabel: string;
    imagePath: string;
    cloudinaryPublicId: string;
    url: string;
    signedAt: string;
  }> {
    const response = await apiClient.post(`/inspections/${inspectionId}/signature`, {
      signerName,
      imageBase64,
    });
    return response.data;
  }

  async finalizeInspection(inspectionId: string): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(`/inspections/${inspectionId}/finalize`);
    return response.data;
  }

  async getInspectionPdf(inspectionId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(`/inspections/${inspectionId}/pdf`, {
      responseType: "blob",
    });
    return response.data;
  }

  async getInspectionEvidenceFile(inspectionId: string, evidenceId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/inspections/${inspectionId}/evidences/${evidenceId}/file`,
      { responseType: "blob" }
    );
    return response.data;
  }

  async presignInspectionEvidence(
    inspectionId: string,
    payload: { contentType: string; contentLength: number }
  ): Promise<EvidenceDirectUpload> {
    const response = await apiClient.post<EvidenceDirectUpload>(
      `/inspections/${inspectionId}/evidences/presign`,
      payload
    );
    return response.data;
  }

  async confirmInspectionEvidenceFromStorage(
    inspectionId: string,
    payload: {
      storageKey: string;
      url: string;
      inspectionItemId?: string;
      fileName: string;
      mimeType: string;
      bytes: number;
    }
  ): Promise<InspectionEvidenceResponse> {
    const response = await apiClient.post<InspectionEvidenceResponse>(
      `/inspections/${inspectionId}/evidences/from-storage`,
      payload
    );
    return response.data;
  }

  async addInspectionEvidence(
    inspectionId: string,
    file: File,
    inspectionItemId?: string
  ): Promise<InspectionEvidenceResponse> {
    const formData = new FormData();
    formData.append("file", file);
    if (inspectionItemId) {
      formData.append("inspectionItemId", inspectionItemId);
    }
    const response = await apiClient.post(`/inspections/${inspectionId}/evidences`, formData);
    return response.data;
  }

  async deleteInspectionEvidence(inspectionId: string, evidenceId: string): Promise<void> {
    await apiClient.delete(`/inspections/${inspectionId}/evidences/${evidenceId}`);
  }

  async updateInspection(id: string, input: Partial<Inspection>): Promise<Inspection> {
    const response = await apiClient.put<Inspection>(`/inspections/${id}`, input);
    return response.data;
  }

  async setInspectionItems(
    id: string,
    items: Array<{ inspectionItemId: string; answer?: string; notes?: string }>
  ): Promise<InspectionItem[]> {
    const response = await apiClient.put<InspectionItem[]>(`/inspections/${id}/items`, items);
    return response.data;
  }

  async updateResolutionPhotos(inspectionId: string, photos: string[]): Promise<Inspection> {
    const response = await apiClient.put<Inspection>(
      `/inspections/${inspectionId}/resolution-photos`,
      { photos }
    );
    return response.data;
  }

  async resolveInspection(
    id: string,
    body: { resolutionNotes?: string; resolutionEvidence?: string }
  ): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(`/inspections/${id}/resolve`, body);
    return response.data;
  }

  async paralyzeInspection(id: string, reason: string): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(`/inspections/${id}/paralyze`, { reason });
    return response.data;
  }

  async unparalyzeInspection(id: string): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(`/inspections/${id}/unparalyze`);
    return response.data;
  }

  /** Resolve um item não conforme. Quando todos estiverem resolvidos, a vistoria passa a RESOLVIDA. */
  async resolveInspectionItem(
    inspectionId: string,
    itemId: string,
    body: { resolutionNotes: string; resolutionEvidence?: string }
  ): Promise<InspectionItem> {
    const response = await apiClient.post<InspectionItem>(
      `/inspections/${inspectionId}/items/${itemId}/resolve`,
      body
    );
    return response.data;
  }

  async getDashboardSummary(params?: {
    from?: string;
    to?: string;
    module?: ModuleType;
    teamId?: string;
    contractId?: string;
  }): Promise<{ averagePercent: number; inspectionsCount: number; pendingCount: number }> {
    const response = await apiClient.get<{ averagePercent: number; inspectionsCount: number; pendingCount: number }>(
      "/dashboards/summary",
      { params }
    );
    return response.data;
  }

  async getDashboardOverview(params: {
    from: string;
    to: string;
    contractId?: string;
  }): Promise<DashboardOverview> {
    const response = await apiClient.get<DashboardOverview>("/dashboards/overview", { params });
    return response.data;
  }

  async getPerformanceRanking(params: {
    month: string;
    contractId?: string;
  }): Promise<PerformanceRanking> {
    const response = await apiClient.get<PerformanceRanking>("/dashboards/performance-ranking", {
      params,
    });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>(
      "/dashboards/quality/summary",
      { params }
    );
    return response.data;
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
    const response = await apiClient.get<{
      averagePercent: number;
      inspectionsCount: number;
      pendingCount: number;
      checklists: Array<{
        checklistId: string;
        checklistName: string;
        averagePercent: number;
        inspectionsCount: number;
      }>;
    }>("/dashboards/safety-work/summary", { params });
    return response.data;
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
    const response = await apiClient.get<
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
    >("/dashboards/ranking/teams", { params });
    return response.data;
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
    const response = await apiClient.get<
      Array<{
        teamId: string;
        teamName: string;
        averagePercent: number;
        safetyWorkPercent: number;
        inspectionsCount: number;
      }>
    >("/dashboards/ranking/teams/safety-work", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
        status: InspectionStatus;
        scorePercent: number;
        finishedAt: string | null;
        createdAt: string;
      }>;
    }>(`/dashboards/ranking/teams/${teamId}/inspections`, { params });
    return response.data;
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
    const response = await apiClient.get<{
      from: string;
      to: string;
      teamId: string;
      teamName: string;
      metric?: DashboardTeamRankingMetric;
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
        status: InspectionStatus;
        scorePercent: number;
        finishedAt: string | null;
        createdAt: string;
      }>;
    }>(`/dashboards/safety-work/ranking/teams/${teamId}/inspections`, { params });

    return {
      ...response.data,
      metric: response.data.metric ?? "safetyWork",
    };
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
    const response = await apiClient.get<{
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
    }>(`/dashboards/safety-work/checklists/${checklistId}/inspections`, { params });
    return response.data;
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
    const response = await apiClient.get<{
      teamId: string;
      teamName: string;
      averagePercent: number;
      inspectionsCount: number;
      pendingCount: number;
      paralyzedCount: number;
      paralysisRatePercent: number;
    }>(`/dashboards/teams/${teamId}`, { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/quality-by-service", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/quality-by-service", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/current-month-by-service", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/non-conformities/by-checklist", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/non-conformities/by-team", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/safety-work/non-conformities/list", {
      params,
    });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/non-conformities/by-checklist", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/non-conformities/by-team", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/low-score-collaborators", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/quality/inspectors-production", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/quality/foremen-ranking", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/quality/field-supervisors-ranking", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/quality/coordinators-ranking", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/safety-work/foremen-ranking", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/safety-work/field-supervisors-ranking", { params });
    return response.data;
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
    const response = await apiClient.get("/dashboards/safety-work/coordinators-ranking", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/inspectors-production", { params });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/team-performance-by-teams", {
      params: {
        from: params.from,
        to: params.to,
        teamIds: params.teamIds.join(","),
        contractId: params.contractId,
      },
    });
    return response.data;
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
    const response = await apiClient.get<{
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
    }>("/dashboards/safety-work/team-performance-by-teams", {
      params: {
        from: params.from,
        to: params.to,
        teamIds: params.teamIds.join(","),
        contractId: params.contractId,
      },
    });
    return response.data;
  }

  /**
   * Upload de imagem para o Cloudinary (POST /uploads).
   * @param file - Arquivo de imagem
   * @param folder - Pasta no Cloudinary: 'quality/evidences' | 'quality/signatures' ou alias 'evidences' | 'signatures'
   */
  async uploadToCloudinary(
    file: File,
    folder: "quality/evidences" | "quality/signatures" | "evidences" | "signatures" = "quality/evidences"
  ): Promise<CloudinaryUploadResult> {
    const formData = new FormData();
    formData.append("file", file);
    const folderValue =
      folder === "evidences" ? "quality/evidences" : folder === "signatures" ? "quality/signatures" : folder;
    formData.append("folder", folderValue);

    const response = await apiClient.post<CloudinaryUploadResult>("/uploads", formData);
    return response.data;
  }

  /**
   * Remove asset do Cloudinary (DELETE /uploads/:publicId).
   * @param publicId - ID público (ex: quality/evidences/abc123); será encodado na URL
   */
  async deleteFromCloudinary(publicId: string): Promise<void> {
    const encoded = encodeURIComponent(publicId);
    await apiClient.delete(`/uploads/${encoded}`);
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
    const response = await apiClient.get<{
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
    }>("/dashboards/quality/non-conformities/list", { params });
    return response.data;
  }

  async finalizeInspectionWithOptions(
    inspectionId: string,
    body?: { generatePending?: boolean },
  ): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(
      `/inspections/${inspectionId}/finalize`,
      body ?? {},
    );
    return response.data;
  }

  async approveInspectionResolution(inspectionId: string): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(
      `/inspections/${inspectionId}/approve-resolution`,
    );
    return response.data;
  }

  async rejectInspectionResolution(
    inspectionId: string,
    reason: string,
  ): Promise<Inspection> {
    const response = await apiClient.post<Inspection>(
      `/inspections/${inspectionId}/reject-resolution`,
      { reason },
    );
    return response.data;
  }

  async listInspectionNotices(): Promise<InspectionNotice[]> {
    const response = await apiClient.get<InspectionNotice[]>("/inspection-notices");
    return response.data;
  }

  async markInspectionNoticeRead(id: string): Promise<void> {
    await apiClient.post(`/inspection-notices/${id}/read`);
  }
}
