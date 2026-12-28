import { normalizeEduFig } from "@/lib/figures/normalize";
import { stringValue, asRecord, mathToReadableText } from "./structuredMath";
import { StructuredCourseBlock, StructuredRichText, normalizeStructuredRichText } from "./structuredFigures";
import { BlockNormalizer, blockLineChart, blockNumberLine, blockPieChart, blockTrigCircle, blockPythagorasVisualizer, blockTriangleDiagram, blockShape, blockFigure, blockGraph, blockVariationTable, blockSignTable, blockBaseTenBlocks, blockImage, blockColumnOperation, blockTable, blockCallout, blockChecklist, blockList, blockDisplayMath, blockParagraph, blockHeading } from "./courseBlocksText";
import { blockNetFolder, blockRatioMixer, blockPlaceValueChart, blockFractionStrips, blockFillGrid, blockBrickPyramid, blockLabeledCircle, blockJsxFigure, blockLabeledPolygon, blockSolid, blockTapeDiagram, blockRulerMeasurer, blockPatternMaker, blockGridPainter, blockBalanceScale, blockCoinPurse, blockDefinition, blockClock, blockBarChart, blockFlowchart, blockScatterPlot } from "./courseBlocksCharts";
import { blockSteps, blockExercise, blockBoxPlot, blockVennDiagram, blockProbabilityTree, blockFraction, blockAlgoSandbox, blockComplexPlanePolar, blockIntegralRiemannSlider, blockSequenceCobweb, blockTangentScrubber, blockIntervalBuilder, blockVectorAdditionPad, blockSlopeTriangle, blockEquationBalancer, blockScientificNotationConverter, blockAreaDecomposer, blockThermometerAxis, blockCompassTool, blockInteractiveProtractor } from "./courseBlocksTools";
export * from "./courseBlocksTools";
export * from "./courseBlocksCharts";
export * from "./courseBlocksText";
export * from "./structuredFigures";
export * from "./structuredMath";

export function structuredRichTextToPlainText(value: StructuredRichText): string {
  return value.parts
    .map((part) =>
      part.type === "text"
        ? part.value
        : mathToReadableText(part.latex) || "formule mathématique",
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Synonymes de types de figures.
 *
 * Le modèle nomme volontiers un bloc par son idée plutôt que par son nom de
 * catalogue : « code_block » pour un encart de code, « tree » pour un arbre
 * pondéré, « matrix » pour un tableau, « rectangle » ou « segment » pour un
 * tracé. Ces figures étaient rejetées en silence alors que leur CONTENU était
 * exploitable — 108 figures perdues sur un corpus de 4 492. On accepte donc le
 * synonyme et on redirige vers le bloc réel.
 */
const FIGURE_TYPE_ALIASES: Record<string, string> = {
  code_block: "algo_sandbox",
  code: "algo_sandbox",
  python: "algo_sandbox",
  tree: "probability_tree",
  matrix: "table",
  truth_table: "table",
  line_graph: "line_chart",
  flow_diagram: "flowchart",
  histogram: "bar_chart",
  // Tracés libres : tous rendus par « shape », qui porte déjà des « parts ».
  rectangle: "shape",
  segment: "shape",
  line: "shape",
  point: "shape",
  angle: "shape",
  cube: "shape",
  box: "shape",
  die: "shape",
  shape_pythagoras: "shape",
  function_diagram: "shape",
  function_definition: "shape",
  function_machine: "shape",
  list_representation: "shape",
  timeline: "shape",
};

export const COURSE_BLOCK_NORMALIZERS: Record<string, BlockNormalizer> = {
  "heading": blockHeading,
  "title": blockHeading,
  "paragraph": blockParagraph,
  "text": blockParagraph,
  "display_math": blockDisplayMath,
  "formula": blockDisplayMath,
  "math_block": blockDisplayMath,
  "list": blockList,
  "checklist": blockChecklist,
  "callout": blockCallout,
  "table": blockTable,
  "column_operation": blockColumnOperation,
  "image": blockImage,
  "base_ten_blocks": blockBaseTenBlocks,
  "sign_table": blockSignTable,
  "variation_table": blockVariationTable,
  "graph": blockGraph,
  "figure": blockFigure,
  "shape": blockShape,
  "triangle_diagram": blockTriangleDiagram,
  "pythagoras_visualizer": blockPythagorasVisualizer,
  "trig_circle": blockTrigCircle,
  "pie_chart": blockPieChart,
  "number_line": blockNumberLine,
  "line_chart": blockLineChart,
  "line_graph": blockLineChart,
  "scatter_plot": blockScatterPlot,
  "flowchart": blockFlowchart,
  "flow_diagram": blockFlowchart,
  "bar_chart": blockBarChart,
  "clock": blockClock,
  "definition": blockDefinition,
  "coin_purse": blockCoinPurse,
  "balance_scale": blockBalanceScale,
  "grid_painter": blockGridPainter,
  "pattern_maker": blockPatternMaker,
  "ruler_measurer": blockRulerMeasurer,
  "tape_diagram": blockTapeDiagram,
  "solid": blockSolid,
  "labeled_polygon": blockLabeledPolygon,
  "jsx_figure": blockJsxFigure,
  "labeled_circle": blockLabeledCircle,
  "brick_pyramid": blockBrickPyramid,
  "fill_grid": blockFillGrid,
  "fraction_strips": blockFractionStrips,
  "place_value_chart": blockPlaceValueChart,
  "ratio_mixer": blockRatioMixer,
  "net_folder": blockNetFolder,
  "interactive_protractor": blockInteractiveProtractor,
  "compass_tool": blockCompassTool,
  "thermometer_axis": blockThermometerAxis,
  "area_decomposer": blockAreaDecomposer,
  "scientific_notation_converter": blockScientificNotationConverter,
  "equation_balancer": blockEquationBalancer,
  "slope_triangle": blockSlopeTriangle,
  "vector_addition_pad": blockVectorAdditionPad,
  "interval_builder": blockIntervalBuilder,
  "tangent_scrubber": blockTangentScrubber,
  "sequence_cobweb": blockSequenceCobweb,
  "integral_riemann_slider": blockIntegralRiemannSlider,
  "complex_plane_polar": blockComplexPlanePolar,
  "algo_sandbox": blockAlgoSandbox,
  "fraction": blockFraction,
  "probability_tree": blockProbabilityTree,
  "venn_diagram": blockVennDiagram,
  "box_plot": blockBoxPlot,
  "exercise": blockExercise,
  "exercise_placeholder": blockExercise,
  "steps": blockSteps,
};

export function normalizeCourseBlock(value: unknown, depth = 0): StructuredCourseBlock | null {
  if (depth > 4) return null;
  const raw = asRecord(value);
  if (!raw) {
    const content = normalizeStructuredRichText(value);
    return content.parts.length ? { type: "paragraph", content } : null;
  }

  const type = FIGURE_TYPE_ALIASES[stringValue(raw.type, "paragraph").toLowerCase()]
    ?? stringValue(raw.type, "paragraph").toLowerCase();

  // « figure » servant d'enveloppe : {"type":"figure","graph":{...}}. Le bloc
  // interne n'a pas toujours son propre "type" — on le déduit de la clé.
  if (type === "figure" && !Array.isArray(raw.elements)) {
    for (const [key, inner] of Object.entries(raw)) {
      if (key === "type" || key === "caption") continue;
      const nested = asRecord(inner);
      if (!nested) continue;
      return normalizeCourseBlock(
        { type: nested.type ?? key, caption: raw.caption, ...nested },
        depth + 1,
      );
    }
  }
  void type;
  // Figure au format EduFig : {"type":"edufig","fig":{…}} ou la description à plat {"type":"edufig","kind":"geometry",…}.
  if (type === "edufig") {
    const { fig } = normalizeEduFig(raw.fig_json ?? raw.fig ?? { ...raw, type: undefined });
    return fig ? { type: "edufig", fig } : null;
  }
  const normalizer = COURSE_BLOCK_NORMALIZERS[type];
  if (normalizer) return normalizer(raw, { type, depth, normalize: normalizeCourseBlock });
  
  const content = normalizeStructuredRichText(raw.content ?? raw.text ?? raw.value);
  return content.parts.length ? { type: "paragraph", content } : null;
}
