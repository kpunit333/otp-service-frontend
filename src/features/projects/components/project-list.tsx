"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Project, CreateProjectPayload, UpdateProjectPayload } from "@/types/project";
import { projectService } from "../services/project-service";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { useClipboard } from "@/hooks/use-clipboard";
import { formatDate } from "@/lib/utils";
import {
  FolderKanban,
  Plus,
  Search,
  RefreshCw,
  Copy,
  Check,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  Key,
  Calendar,
  AlertTriangle,
  Layers,
  Building2,
  Sparkles,
  Mail,
  Phone,
  MessageSquare,
  Lock,
  Zap,
} from "lucide-react";
import Link from "next/link";

/**
 * High-fidelity official WhatsApp brand SVG icon
 */
export function WhatsAppIcon({
  size = 18,
  color = "#25D366",
  style,
}: {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      style={{ flexShrink: 0, color, ...style }}
      aria-label="WhatsApp"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 20.15C10.57 20.15 9.12 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.05 20.15ZM16.57 14.45C16.32 14.33 15.11 13.73 14.88 13.65C14.65 13.56 14.49 13.52 14.32 13.77C14.15 14.02 13.68 14.57 13.53 14.73C13.39 14.9 13.24 14.92 12.99 14.8C12.74 14.67 11.95 14.41 11.01 13.57C10.27 12.91 9.78 12.1 9.63 11.85C9.48 11.6 9.61 11.46 9.74 11.34C9.85 11.23 9.99 11.05 10.12 10.9C10.24 10.75 10.28 10.65 10.36 10.48C10.45 10.32 10.41 10.17 10.34 10.05C10.28 9.92 9.79 8.71 9.58 8.21C9.38 7.72 9.17 7.79 9.02 7.78C8.87 7.77 8.71 7.77 8.54 7.77C8.38 7.77 8.11 7.83 7.88 8.08C7.65 8.33 7 8.94 7 10.18C7 11.42 7.9 12.61 8.03 12.78C8.15 12.94 9.81 15.5 12.33 16.59C12.93 16.85 13.4 17 13.76 17.12C14.36 17.31 14.91 17.28 15.34 17.22C15.82 17.15 16.82 16.61 17.03 16.03C17.24 15.45 17.24 14.95 17.17 14.85C17.11 14.75 16.95 14.58 16.7 14.45H16.57Z" />
    </svg>
  );
}

export const PROJECT_CHANNELS = [
  {
    id: "WHATSAPP",
    label: "WhatsApp",
    badge: "Official Cloud API",
    tagline: "Instant encrypted messaging with 99.8% open rates",
    icon: WhatsAppIcon,
    color: "#25D366",
    bg: "rgba(37, 211, 102, 0.08)",
    badgeBg: "rgba(37, 211, 102, 0.15)",
    border: "rgba(37, 211, 102, 0.35)",
    glow: "0 0 18px rgba(37, 211, 102, 0.18)",
  },
  {
    id: "SMS",
    label: "SMS Text",
    badge: "Carrier GSM",
    tagline: "High-priority direct cellular routing with carrier fallback",
    icon: Phone,
    color: "#10B981",
    bg: "rgba(16, 185, 129, 0.08)",
    badgeBg: "rgba(16, 185, 129, 0.15)",
    border: "rgba(16, 185, 129, 0.35)",
    glow: "0 0 18px rgba(16, 185, 129, 0.18)",
  },
  {
    id: "EMAIL",
    label: "Email",
    badge: "SMTP / SES",
    tagline: "Transactional HTML and plain-text token delivery",
    icon: Mail,
    color: "#06B6D4",
    bg: "rgba(6, 182, 212, 0.08)",
    badgeBg: "rgba(6, 182, 212, 0.15)",
    border: "rgba(6, 182, 212, 0.35)",
    glow: "0 0 18px rgba(6, 182, 212, 0.18)",
  },
] as const;

interface DistributionChannelSelectorProps {
  selectedChannels: string[];
  onChange: (channels: string[]) => void;
  helperText?: string;
}

export function DistributionChannelSelector({
  selectedChannels,
  onChange,
  helperText,
}: DistributionChannelSelectorProps) {
  const isSelected = (id: string) => selectedChannels.includes(id);

  const toggleChannel = (id: string) => {
    if (isSelected(id)) {
      onChange(selectedChannels.filter((c) => c !== id));
    } else {
      onChange([...selectedChannels, id]);
    }
  };

  const selectAll = () => onChange(["WHATSAPP", "SMS", "EMAIL"]);
  const clearAll = () => onChange([]);

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.35rem",
        }}
      >
        <label
          style={{
            fontSize: "0.825rem",
            fontWeight: 600,
            color: "var(--text-secondary)",
            margin: 0,
          }}
        >
          Distribution Channels
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.72rem" }}>
          <button
            type="button"
            onClick={selectAll}
            style={{
              background: "none",
              border: "none",
              color: "var(--accent-cyan)",
              cursor: "pointer",
              padding: "0 2px",
              fontWeight: 600,
            }}
          >
            All
          </button>
          <span style={{ color: "var(--text-muted)", opacity: 0.4 }}>•</span>
          <button
            type="button"
            onClick={clearAll}
            style={{
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: "0 2px",
            }}
          >
            None
          </button>
        </div>
      </div>

      {/* Minimal, compact 3-column pill row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.45rem" }}>
        {PROJECT_CHANNELS.map((ch) => {
          const active = isSelected(ch.id);
          const IconComp = ch.icon;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => toggleChannel(ch.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.45rem",
                height: "36px",
                padding: "0 0.65rem",
                borderRadius: "var(--radius-sm)",
                backgroundColor: active ? ch.bg : "rgba(255, 255, 255, 0.02)",
                border: active
                  ? `1px solid ${ch.color}`
                  : "1px solid var(--border-medium)",
                color: active ? "var(--text-main)" : "var(--text-muted)",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: active ? 600 : 500,
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
                userSelect: "none",
              }}
            >
              <IconComp size={15} color={active ? ch.color : "var(--text-muted)"} />
              <span>{ch.label}</span>
              {active && <Check size={12} color={ch.color} style={{ marginLeft: "auto" }} strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>

      {helperText && (
        <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", margin: "0.3rem 0 0" }}>
          {helperText}
        </p>
      )}
    </div>
  );
}


interface ProjectListProps {
  initialProjects?: Project[];
  initialOrgCode?: string;
  hasInitialData?: boolean;
}

export function ProjectList({
  initialProjects = [],
  initialOrgCode = "",
  hasInitialData = false,
}: ProjectListProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { copy, isCopied } = useClipboard();

  // Active organization code (from SSR session, client session, or custom prompt)
  const [orgCode, setOrgCode] = useState<string>(initialOrgCode || user?.code || "");
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [isLoading, setIsLoading] = useState<boolean>(!hasInitialData);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const skipInitialFetchRef = useRef<boolean>(hasInitialData);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Secret Key Visibility Toggle State
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  // Create Project Modal State
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [createForm, setCreateForm] = useState<CreateProjectPayload>({
    name: "",
    email: "",
    password: "",
    description: "",
    channels: ["EMAIL", "SMS", "WHATSAPP"],
  });
  const [isSubmittingCreate, setIsSubmittingCreate] = useState<boolean>(false);

  // Edit Project Modal State
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editForm, setEditForm] = useState<UpdateProjectPayload>({
    name: "",
    description: "",
    status: "Active",
    channels: [],
  });
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);

  // Delete Confirmation Modal State
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState<boolean>(false);

  // Open Create Project Modal helper
  const handleOpenCreate = () => {
    setCreateForm({
      name: "",
      email: user?.email || "",
      password: "",
      description: "",
      channels: ["EMAIL", "SMS", "WHATSAPP"],
    });
    setIsCreateOpen(true);
  };

  // Sync orgCode if user updates in session
  useEffect(() => {
    if (user?.code && !orgCode) {
      setOrgCode(user.code);
    }
  }, [user?.code, orgCode]);

  // Load Projects from API
  const loadProjects = async (silent = false) => {
    const currentOrg = orgCode.trim() || user?.code || "";
    if (!currentOrg) {
      setIsLoading(false);
      return;
    }

    if (!silent) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const data = await projectService.getProjects(currentOrg);
      setProjects(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to retrieve projects";
      console.warn("Project fetch error:", msg);
      showToast(msg, "warning", "Organization Service");
      // Keep existing list or initialize empty
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    loadProjects();
  }, [orgCode]);

  // Toggle secret visibility for a specific project
  const toggleSecretVisibility = (projectCode: string) => {
    setRevealedSecrets((prev) => ({
      ...prev,
      [projectCode]: !prev[projectCode],
    }));
  };

  // Handle Create Project Submit
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentOrg = orgCode.trim() || user?.code;
    if (!currentOrg) {
      showToast("Organization code is required to create a project.", "warning");
      return;
    }
    if (!createForm.name.trim()) {
      showToast("Project name is required.", "warning");
      return;
    }
    if (!createForm.email.trim()) {
      showToast("Project email is required.", "warning");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(createForm.email.trim())) {
      showToast("Please enter a valid email address.", "warning");
      return;
    }
    if (!createForm.password) {
      showToast("Project password is required.", "warning");
      return;
    }

    setIsSubmittingCreate(true);
    try {
      const created = await projectService.createProject(currentOrg, {
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        description: createForm.description?.trim() || "",
        channels: createForm.channels || [],
      });

      showToast(`Project '${created.name || createForm.name}' created successfully`, "success", "Project Provisioned");
      setIsCreateOpen(false);
      setCreateForm({ name: "", email: user?.email || "", password: "", description: "", channels: ["EMAIL", "SMS", "WHATSAPP"] });
      loadProjects(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create project";
      showToast(msg, "error", "Creation Failed");
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  // Handle Edit Project Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    const currentOrg = orgCode.trim() || user?.code;
    if (!currentOrg) return;

    setIsSubmittingEdit(true);
    try {
      await projectService.updateProject(currentOrg, editingProject.code, {
        name: editForm.name?.trim(),
        description: editForm.description?.trim(),
        status: editForm.status,
        channels: editForm.channels || [],
      });

      // Optimistically update project in state
      setProjects((prev) =>
        prev.map((item) =>
          item.code === editingProject.code
            ? {
              ...item,
              name: editForm.name?.trim() || item.name,
              description: editForm.description?.trim(),
              status: editForm.status || item.status,
              channels: editForm.channels || [],
              updatedAt: new Date().toISOString(),
            }
            : item
        )
      );

      showToast("Project updated successfully", "success", "Success");
      setIsEditOpen(false);
      setEditingProject(null);
      loadProjects(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update project";
      showToast(msg, "error", "Update Failed");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Handle Delete Project Submit
  const handleDeleteSubmit = async () => {
    if (!deletingProject) return;
    const currentOrg = orgCode.trim() || user?.code;
    if (!currentOrg) return;

    setIsSubmittingDelete(true);
    try {
      await projectService.deleteProject(currentOrg, deletingProject.code);
      showToast(`Project '${deletingProject.name}' (${deletingProject.code}) deleted.`, "info", "Project Removed");
      setIsDeleteOpen(false);
      setDeletingProject(null);
      loadProjects(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete project";
      showToast(msg, "error", "Deletion Failed");
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  // Filtered project list
  const filteredProjects = useMemo(() => {
    return projects.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (item.name || "").toLowerCase().includes(q) ||
        (item.code || "").toLowerCase().includes(q) ||
        (item.email || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.channels || []).some((c) => c.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "ALL" ||
        (item.status || "").toUpperCase() === statusFilter.toUpperCase();

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  const getStatusBadge = (status: string) => {
    const s = (status || "").toUpperCase();
    if (s === "ACTIVE") return <Badge variant="success">Active</Badge>;
    if (s === "INACTIVE") return <Badge variant="warning">Inactive</Badge>;
    if (s === "SUSPENDED" || s === "REVOKED") return <Badge variant="danger">{status}</Badge>;
    return <Badge variant="neutral">{status || "Active"}</Badge>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header and Controls */}
      <div
        className="glass-card"
        style={{
          padding: "1.25rem 1.5rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
        }}
      >
        {/* Organization Scope Indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "var(--radius-md)",
              background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%)",
              border: "1px solid rgba(99, 102, 241, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary-light)",
            }}
          >
            <FolderKanban size={22} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>Organization Projects</h2>
              <Badge variant="primary">{filteredProjects.length} Projects</Badge>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginTop: "0.2rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              <Building2 size={13} />
              <span>Scope:</span>
              <code style={{ color: "var(--accent-cyan)", fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                {orgCode || user?.code || "Default Organization"}
              </code>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadProjects(true)}
            disabled={isRefreshing}
            title="Reload from API"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
          </Button>

          {/* Create Project Button */}
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus size={16} />}
          >
            New Project
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
          <Input
            placeholder="Search by project name, code, email, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search size={16} color="var(--text-muted)" />}
          />
        </div>
      </div>

      {/* Projects Table */}
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader style={{ width: "20%" }}>Project</TableHeader>
              <TableHeader style={{ width: "13%" }}>Project Code</TableHeader>
              <TableHeader style={{ width: "15%" }}>Secret Key</TableHeader>
              <TableHeader style={{ width: "10%", whiteSpace: "nowrap" }}>Channels</TableHeader>
              <TableHeader style={{ width: "9%" }}>Status</TableHeader>
              <TableHeader style={{ width: "19%" }}>Description</TableHeader>
              <TableHeader style={{ width: "9%", whiteSpace: "nowrap" }}>Created Date</TableHeader>
              <TableHeader style={{ width: "5%", textAlign: "right" }}>Actions</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} style={{ textAlign: "center", padding: "3rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
                    <RefreshCw size={24} className="animate-spin" color="var(--primary)" />
                    <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                      Querying projects from organization service...
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredProjects.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} style={{ textAlign: "center", padding: "3.5rem 1rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.85rem", maxWidth: "420px", margin: "0 auto" }}>
                    <div
                      style={{
                        width: "64px",
                        height: "64px",
                        borderRadius: "20px",
                        background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(124, 58, 237, 0.2) 100%)",
                        border: "1px solid rgba(99, 102, 241, 0.35)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--primary-light)",
                        boxShadow: "0 0 24px rgba(99, 102, 241, 0.2)",
                      }}
                    >
                      <Layers size={30} />
                    </div>
                    <h4 style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, color: "var(--text-main)" }}>No Projects Found</h4>
                    <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", margin: 0, lineHeight: 1.45 }}>
                      {searchQuery
                        ? "No projects match your active search and filter criteria."
                        : "No projects have been provisioned under organization yet."}
                    </p>
                    {!searchQuery && (
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="create-first-project-btn"
                        style={{ marginTop: "0.75rem" }}
                        title="Provision a new project in your organization"
                      >
                        <Plus size={18} className="btn-plus-icon" />
                        <span>Create Your First Project</span>
                        <Sparkles size={16} className="btn-sparkle-icon" />
                      </button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredProjects.map((project, index) => {
                const projectKey = project.code || `project-${index}`;
                const isSecretRevealed = !!revealedSecrets[projectKey];
                const secretValue = project.secretKey || "—";

                return (
                  <TableRow key={projectKey}>
                    {/* Project Name & Contact Email */}
                    <TableCell>
                      <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                        <span style={{ fontWeight: 700, color: "var(--text-main)", fontSize: "0.925rem" }}>
                          {project.name || "Untitled Project"}
                        </span>
                        {project.email ? (
                          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {/* <Mail size={12} color="var(--primary-light)" style={{ flexShrink: 0 }} /> */}
                            <span style={{ wordBreak: "break-all" }}>{project.email}</span>
                          </div>
                        ) : null}
                      </div>
                    </TableCell>

                    {/* Project Code */}
                    <TableCell>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", whiteSpace: "nowrap" }}>
                        <code
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.75rem",
                            padding: "0.15rem 0.45rem",
                            borderRadius: "var(--radius-sm)",
                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                            color: "var(--accent-cyan)",
                            border: "1px solid var(--border-subtle)",
                            fontWeight: 600,
                          }}
                        >
                          {project.code || "—"}
                        </code>
                        {project.code ? (
                          <button
                            type="button"
                            onClick={() => copy(project.code, `code-${project.code}`)}
                            title="Copy project code"
                            className="btn-action-icon"
                            style={{ padding: "3px 5px" }}
                          >
                            {isCopied(`code-${project.code}`) ? (
                              <Check size={12} color="var(--accent-emerald)" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        ) : null}
                      </div>
                    </TableCell>

                    {/* Secret Key with Reveal & Copy */}
                    <TableCell>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <code
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.8rem",
                            padding: "0.2rem 0.5rem",
                            borderRadius: "var(--radius-sm)",
                            backgroundColor: "rgba(0, 0, 0, 0.35)",
                            border: "1px solid var(--border-subtle)",
                            color: isSecretRevealed ? "var(--accent-emerald)" : "var(--text-muted)",
                            maxWidth: "160px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {isSecretRevealed ? secretValue : "••••••••••••••••••••"}
                        </code>
                        {project.secretKey ? (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleSecretVisibility(projectKey)}
                              title={isSecretRevealed ? "Hide secret key" : "Reveal secret key"}
                              className="btn-action-icon"
                              style={{ padding: "5px" }}
                            >
                              {isSecretRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => copy(secretValue, `secret-${projectKey}`)}
                              title="Copy secret key to clipboard"
                              className="btn-action-icon"
                              style={{ padding: "5px" }}
                            >
                              {isCopied(`secret-${projectKey}`) ? (
                                <Check size={14} color="var(--accent-emerald)" />
                              ) : (
                                <Copy size={14} />
                              )}
                            </button>
                          </>
                        ) : (
                          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>None</span>
                        )}
                      </div>
                    </TableCell>

                    {/* Distribution Channels */}
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        {project.channels && project.channels.length > 0 ? (
                          project.channels.map((ch) => {
                            const upper = ch.toUpperCase();
                            const meta = PROJECT_CHANNELS.find((c) => c.id === upper);
                            const IconComponent = meta?.icon;
                            return (
                              <span
                                key={ch}
                                title={meta?.label || ch}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: "24px",
                                  height: "24px",
                                  borderRadius: "6px",
                                  backgroundColor: meta?.bg || "rgba(255, 255, 255, 0.04)",
                                  border: `1px solid ${meta?.border || "var(--border-subtle)"}`,
                                  color: meta?.color || "var(--text-secondary)",
                                  flexShrink: 0,
                                }}
                              >
                                {IconComponent && <IconComponent size={13} color={meta?.color} />}
                              </span>
                            );
                          })
                        ) : (
                          <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", paddingLeft: "0.2rem" }}>
                            —
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell>{getStatusBadge(project.status)}</TableCell>

                    {/* Description */}
                    <TableCell>
                      <span
                        style={{
                          fontSize: "0.825rem",
                          color: project.description ? "var(--text-secondary)" : "var(--text-muted)",
                          fontStyle: project.description ? "normal" : "italic",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {project.description || "No description provided"}
                      </span>
                    </TableCell>

                    {/* Created Date */}
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          fontSize: "0.825rem",
                          color: "var(--text-secondary)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <Calendar size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                        <span style={{ whiteSpace: "nowrap" }}>{formatDate(project.createdAt)}</span>
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                        <Link
                          href={`/dashboard/simulator?secretKey=${encodeURIComponent(project.secretKey || "")}&projectCode=${encodeURIComponent(project.code)}`}
                          title="Test OTP with this project's secret key"
                          className="btn-action-icon"
                          style={{ color: "var(--primary)" }}
                        >
                          <Zap size={14} />
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(project);
                            setEditForm({
                              name: project.name,
                              description: project.description || "",
                              status: project.status || "Active",
                              channels: project.channels ? [...project.channels] : [],
                            });
                            setIsEditOpen(true);
                          }}
                          title="Edit project"
                          className="btn-action-icon"
                        >
                          <Edit2 size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeletingProject(project);
                            setIsDeleteOpen(true);
                          }}
                          title="Delete project"
                          className="btn-action-icon-danger"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* CREATE PROJECT MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isSubmittingCreate && setIsCreateOpen(false)}
        title="Provision New Project"
        maxWidth="500px"
      >
        <form onSubmit={handleCreateSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.9rem", padding: "1rem 1.25rem" }}>
          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Project Name *
            </label>
            <Input
              required
              placeholder="e.g. Mobile Banking App, Checkout Service"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              leftIcon={<FolderKanban size={16} />}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Project Admin Email *
            </label>
            <Input
              required
              type="email"
              placeholder="e.g. project-admin@company.com"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              leftIcon={<Mail size={16} />}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Project Password *
            </label>
            <Input
              required
              type="password"
              placeholder="Create secure project password"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              leftIcon={<Lock size={16} />}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Description
            </label>
            <textarea
              placeholder="Brief details about what this project or microservice does..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              rows={2}
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--bg-app)",
                border: "1px solid var(--border-medium)",
                color: "var(--text-main)",
                fontSize: "0.85rem",
                fontFamily: "var(--font-sans)",
                outline: "none",
                resize: "vertical",
              }}
            />
          </div>

          {/* Minimal Distribution Channels Selector */}
          <DistributionChannelSelector
            selectedChannels={createForm.channels || []}
            onChange={(channels) => setCreateForm({ ...createForm, channels })}
          />

          {/* <div>
            <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem", display: "block" }}>
              Initial Status
            </label>
            <select
              value={createForm.status}
              onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
              style={{
                width: "100%",
                height: "42px",
                padding: "0 0.75rem",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--bg-app)",
                border: "1px solid var(--border-medium)",
                color: "var(--text-main)",
                fontSize: "0.875rem",
                fontFamily: "var(--font-sans)",
                outline: "none",
              }}
            >
              <option value="Active">Active (Provisioning Secret Key)</option>
              <option value="Inactive">Inactive (Suspended)</option>
            </select>
          </div> */}

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "0.5rem" }}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSubmittingCreate}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmittingCreate}
              leftIcon={<Plus size={16} />}
            >
              Create Project
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT PROJECT MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isSubmittingEdit && setIsEditOpen(false)}
        title={`Edit Project: ${editingProject?.name || ""}`}
        maxWidth="500px"
      >
        <form onSubmit={handleEditSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.9rem", padding: "1rem 1.25rem" }}>
          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Project Code
            </label>
            <Input
              disabled
              value={editingProject?.code || ""}
              style={{ opacity: 0.6, cursor: "not-allowed", fontFamily: "var(--font-mono)" }}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Project Name *
            </label>
            <Input
              required
              value={editForm.name || ""}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Description
            </label>
            <textarea
              value={editForm.description || ""}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              rows={2}
              style={{
                width: "100%",
                padding: "0.6rem 0.75rem",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--bg-app)",
                border: "1px solid var(--border-medium)",
                color: "var(--text-main)",
                fontSize: "0.85rem",
                fontFamily: "var(--font-sans)",
                outline: "none",
                resize: "vertical",
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: "0.825rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", display: "block" }}>
              Status
            </label>
            <select
              value={editForm.status || "Active"}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              style={{
                width: "100%",
                height: "38px",
                padding: "0 0.75rem",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--bg-app)",
                border: "1px solid var(--border-medium)",
                color: "var(--text-main)",
                fontSize: "0.85rem",
                fontFamily: "var(--font-sans)",
                outline: "none",
              }}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          {/* Minimal Distribution Channels Selector */}
          <DistributionChannelSelector
            selectedChannels={editForm.channels || []}
            onChange={(channels) => setEditForm({ ...editForm, channels })}
          />

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "0.5rem" }}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditOpen(false)}
              disabled={isSubmittingEdit}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmittingEdit}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => !isSubmittingDelete && setIsDeleteOpen(false)}
        onConfirm={handleDeleteSubmit}
        title={`Delete Project: ${deletingProject?.name || ""}`}
        description={
          <span>
            Are you sure you want to permanently delete project{" "}
            <code style={{ color: "var(--accent-rose)", fontFamily: "var(--font-mono)" }}>
              {deletingProject?.code}
            </code>? This action is irreversible and will revoke its secret key immediately.
          </span>
        }
        confirmLabel="Delete Project"
        cancelLabel="Cancel"
        variant="danger"
        icon="danger"
        isLoading={isSubmittingDelete}
      />
    </div>
  );
}
