import { ModuleType } from "@/domain/enums";
import { SAFETY_INSPECTION_MODULES } from "@/domain/inspectionModules";
import { InspectionsPage } from "./InspectionsPage";

export function SafetyInspectionsPage(): JSX.Element {
  return (
    <InspectionsPage
      moduleOptions={SAFETY_INSPECTION_MODULES}
      defaultModule={ModuleType.SEGURANCA_TRABALHO}
    />
  );
}
