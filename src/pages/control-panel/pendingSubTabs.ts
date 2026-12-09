import { AccessTab, InspectionStatus } from "@/domain/enums";

export type PendingSubTab = "ativas" | "aprovacao" | "resolvidas";

export type PendingSubTabConfig = {
  value: PendingSubTab;
  label: string;
  access: AccessTab;
  status: InspectionStatus;
};

export const QUALITY_PENDING_SUB_TABS: readonly PendingSubTabConfig[] = [
  {
    value: "ativas",
    label: "Pendências ativas",
    access: AccessTab.PAINEL_PENDENCIAS_ATIVAS,
    status: InspectionStatus.PENDENTE_AJUSTE,
  },
  {
    value: "aprovacao",
    label: "Aguardando Aprovação",
    access: AccessTab.PAINEL_PENDENCIAS_APROVACAO,
    status: InspectionStatus.AGUARDANDO_APROVACAO,
  },
  {
    value: "resolvidas",
    label: "Resolvidas",
    access: AccessTab.PAINEL_PENDENCIAS_RESOLVIDAS,
    status: InspectionStatus.RESOLVIDA,
  },
];

export const SAFETY_PENDING_SUB_TABS: readonly PendingSubTabConfig[] = [
  {
    value: "ativas",
    label: "Pendências ativas",
    access: AccessTab.SEGURANCA_PAINEL_PENDENCIAS_ATIVAS,
    status: InspectionStatus.PENDENTE_AJUSTE,
  },
  {
    value: "aprovacao",
    label: "Aguardando Aprovação",
    access: AccessTab.SEGURANCA_PAINEL_PENDENCIAS_APROVACAO,
    status: InspectionStatus.AGUARDANDO_APROVACAO,
  },
  {
    value: "resolvidas",
    label: "Resolvidas",
    access: AccessTab.SEGURANCA_PAINEL_PENDENCIAS_RESOLVIDAS,
    status: InspectionStatus.RESOLVIDA,
  },
];
