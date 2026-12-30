export type ArchLayerId = "gui" | "bridge" | "core" | "storage" | "utils" | "types";

export interface ParsedFunction {
  id: string;
  name: string;
  baseName: string;
  file: string;
  layer: ArchLayerId;
  signature: string;
  summary: string;
  parameters: string;
  returns: string;
  errors: string;
  sideEffects: string;
  callsRaw: string;
  calledByRaw: string;
  calls: string[];
  calledBy: string[];
  example: string;
}

export interface FileSummaryDoc {
  file: string;
  layer: ArchLayerId;
  overview: string;
  functionCount: number;
}

export interface ArchitectureModule {
  id: string;
  file: string;
  shortName: string;
  layer: ArchLayerId;
  layerLabelRu: string;
  linesOfCode: number;
  functionCount: number;
  roleRu: string;
  highlightsRu: string[];
  dependencies: string[];
  /** 3D position on architectural shelf (x, baseY, z) */
  pos3D: [number, number, number];
  /** 2D SVG blueprint position (x, y) in a 960x540 viewBox */
  pos2D: [number, number];
}

export interface CallFlowStep {
  stepNumber: number;
  functionName: string;
  file: string;
  lineHint: string;
  layer: ArchLayerId;
  titleRu: string;
  detailRu: string;
  dataStateRu: string;
}

export interface CallFlowScenario {
  id: string;
  titleRu: string;
  triggerRu: string;
  summaryRu: string;
  steps: CallFlowStep[];
}

export interface ByteField {
  name: string;
  cppType: string;
  offset: number;
  size: number;
  role: "key" | "text" | "numeric" | "padding" | "nested" | "checksum";
  noteRu: string;
}

export interface MemoryStructLayout {
  id: string;
  title: string;
  totalBytes: number;
  subtitleRu: string;
  staticAsserts: string[];
  fields: ByteField[];
  rationaleRu: string;
}

export interface DefenceDemoStep {
  number: number;
  titleRu: string;
  actionRu: string;
  expectedResultRu: string;
  codeRefs: string[];
}

export interface InvalidInputCase {
  scenarioRu: string;
  inputExample: string;
  expectedError: string;
  checkedBy: string;
}

export interface DefenceQAItem {
  id: string;
  categoryId: string;
  categoryTitleRu: string;
  questionRu: string;
  answerRu: string;
  codeRefs: string[];
}

export interface RehearsalCard {
  id: string;
  topicRu: string;
  scriptRu: string;
}

export interface DefenceMaterial {
  demoSteps: DefenceDemoStep[];
  invalidCases: InvalidInputCase[];
  qaItems: DefenceQAItem[];
  rehearsalCards: RehearsalCard[];
}

export interface PresentationStats {
  totalFiles: number;
  totalLinesOfCode: number;
  totalFunctionsInManpage: number;
  cppFunctionDefs: number;
  libraryMemoryBytes: number;
}

export interface PresentationPayload {
  functions: ParsedFunction[];
  fileSummaries: FileSummaryDoc[];
  defence: DefenceMaterial;
  stats: PresentationStats;
}
