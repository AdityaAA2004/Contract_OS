"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ReactFlow, Background, Controls,
  addEdge, useNodesState, useEdgesState, useReactFlow,
  type Connection, type Edge, type Node, type ReactFlowInstance,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { WorkflowStepNode, type WorkflowStepNodeData, type StepType } from "@/components/workflow/workflow-step-node";
import { StepPalette } from "@/components/workflow/step-palette";
import { StepConfigPanel } from "@/components/workflow/step-config-panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Save, Play } from "lucide-react";

const nodeTypes = { workflowStep: WorkflowStepNode };

let nodeCounter = 0;
function makeNodeId() {
  return `node_${++nodeCounter}_${Date.now()}`;
}

interface Template {
  id: string;
  name: string;
  source: string;
  steps: { id: string; stepId: string; type: string; label: string; dependsOn: string[]; order: number }[];
}

function stepsToNodes(steps: Template["steps"]): Node[] {
  return steps.map((s, i) => ({
    id: s.id,
    type: "workflowStep",
    position: { x: 240 + (i % 3) * 220, y: 80 + Math.floor(i / 3) * 120 },
    data: { stepId: s.stepId, label: s.label, type: s.type as StepType },
  }));
}

function stepsToEdges(steps: Template["steps"]): Edge[] {
  const edges: Edge[] = [];
  for (const step of steps) {
    for (const dep of step.dependsOn) {
      const sourceNode = steps.find((s) => s.stepId === dep);
      if (sourceNode) {
        edges.push({
          id: `${sourceNode.id}-${step.id}`,
          source: sourceNode.id,
          target: step.id,
          animated: false,
        });
      }
    }
  }
  return edges;
}

export default function WorkflowBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [template, setTemplate] = useState<Template | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  const dragTypeRef = useRef<StepType | null>(null);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);

  useEffect(() => {
    fetch(`/api/workflow-templates/${id}`)
      .then((r) => r.json())
      .then((data: Template) => {
        setTemplate(data);
        setTemplateName(data.name);
        setNodes(stepsToNodes(data.steps));
        setEdges(stepsToEdges(data.steps));
      })
      .catch(console.error);
  }, [id]);

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) => addEdge({ ...connection, animated: false }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const type = dragTypeRef.current;
      if (!type || !reactFlowWrapper.current) return;

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = rfInstance
        ? rfInstance.screenToFlowPosition({ x: e.clientX - bounds.left, y: e.clientY - bounds.top })
        : { x: e.clientX - bounds.left, y: e.clientY - bounds.top };

      const nodeId = makeNodeId();
      const newNode: Node = {
        id: nodeId,
        type: "workflowStep",
        position,
        data: { stepId: `step_${nodeCounter}`, label: `New ${type}`, type },
      };
      setNodes((nds) => [...nds, newNode]);
      dragTypeRef.current = null;
    },
    [rfInstance, setNodes]
  );

  const handleLabelChange = useCallback((nodeId: string, label: string) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, label } } : n))
    );
    setSelectedNode((prev) => (prev?.id === nodeId ? { ...prev, data: { ...prev.data, label } } : prev));
  }, [setNodes]);

  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedNode(null);
  }, [setNodes, setEdges]);

  const handleSave = useCallback(async () => {
    if (!template) return;
    setSaving(true);

    const steps = nodes.map((n, i) => {
      const deps = edges
        .filter((e) => e.target === n.id)
        .map((e) => {
          const sourceNode = nodes.find((nd) => nd.id === e.source);
          return sourceNode?.data.stepId ?? "";
        })
        .filter(Boolean);

      return {
        id: n.data.stepId,
        type: n.data.type,
        label: n.data.label,
        dependsOn: deps,
      };
    });

    try {
      const res = await fetch(`/api/workflow-templates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: templateName, steps }),
      });
      if (res.ok) {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } else {
        setSaveStatus("error");
      }
    } catch {
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  }, [template, nodes, edges, templateName, id]);

  if (!template) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center text-xs text-muted-foreground">
        Loading…
      </div>
    );
  }

  const isFileLocked = template.source === "FILE";

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 h-12 border-b border-border bg-card flex items-center gap-3 px-4">
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
          <Link href="/workflows"><ArrowLeft className="h-3.5 w-3.5" />Back</Link>
        </Button>
        <div className="h-4 w-px bg-border" />

        {isFileLocked ? (
          <span className="text-xs font-semibold">{templateName}</span>
        ) : (
          <input
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            className="text-xs font-semibold bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-ring rounded px-1 py-0.5 min-w-[160px]"
          />
        )}

        <StatusBadge status={template.source === "FILE" ? "FILE" : "DRAFT"} />

        {isFileLocked && (
          <span className="text-[10px] text-muted-foreground">File-managed templates are read-only</span>
        )}

        <div className="flex-1" />

        {!isFileLocked && (
          <>
            <span className="text-[10px] text-muted-foreground">
              {saveStatus === "saved" ? "Saved" : saveStatus === "error" ? "Save failed" : ""}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={handleSave}
              disabled={saving}
            >
              <Save className="h-3.5 w-3.5 mr-1" />
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        )}
      </div>

      {/* Builder body */}
      <div className="flex flex-1 overflow-hidden">
        {!isFileLocked && (
          <StepPalette onDragStart={(type) => { dragTypeRef.current = type; }} />
        )}

        {/* Canvas */}
        <div ref={reactFlowWrapper} className="flex-1 relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={isFileLocked ? undefined : onNodesChange}
            onEdgesChange={isFileLocked ? undefined : onEdgesChange}
            onConnect={isFileLocked ? undefined : onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onDrop={isFileLocked ? undefined : onDrop}
            onDragOver={isFileLocked ? undefined : onDragOver}
            onInit={(instance) => setRfInstance(instance as unknown as typeof rfInstance)}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            nodesDraggable={!isFileLocked}
            nodesConnectable={!isFileLocked}
            elementsSelectable={true}
            className="bg-background"
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} className="opacity-30" />
            <Controls className="[&_button]:bg-card [&_button]:border-border [&_button]:text-foreground" />
          </ReactFlow>
        </div>

        {/* Config panel — slides in on node select */}
        {selectedNode && !isFileLocked && (
          <StepConfigPanel
            node={selectedNode}
            allNodes={nodes}
            onClose={() => setSelectedNode(null)}
            onLabelChange={handleLabelChange}
            onDelete={handleDeleteNode}
          />
        )}
      </div>
    </div>
  );
}
