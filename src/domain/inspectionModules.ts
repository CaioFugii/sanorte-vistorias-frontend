import { ModuleType } from "./enums";

export const QUALITY_INSPECTION_MODULES: readonly ModuleType[] = [
  ModuleType.CAMPO,
  ModuleType.REMOTO,
  ModuleType.POS_OBRA,
  ModuleType.OBRAS_INVESTIMENTO,
];

export const SAFETY_INSPECTION_MODULES: readonly ModuleType[] = [
  ModuleType.SEGURANCA_TRABALHO,
];
