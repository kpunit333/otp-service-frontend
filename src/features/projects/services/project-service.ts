import { API_ENDPOINTS } from "@/constants/api";
import { requestWithAuth } from "@/lib/auth-refresh";
import { Project, CreateProjectPayload, UpdateProjectPayload } from "@/types/project";

/**
 * Service for communicating with the Organization Project Service API on the real API server
 */
class ProjectService {
  private async request<T>(
    url: string,
    options: RequestInit = {}
  ): Promise<T> {
    return requestWithAuth<T>(url, {
      ...options,
      unwrapData: true,
      errorPrefix: "Project Service API error",
    });
  }

  /**
   * Retrieves all projects belonging to the specified organization from real API server
   */
  async getProjects(organizationCode: string): Promise<Project[]> {
    if (!organizationCode) return [];
    const url = API_ENDPOINTS.ORGANIZATION_PROJECTS(organizationCode);
    const res = await this.request<unknown>(url, { method: "GET" });

    let rawList: unknown[] = [];
    if (Array.isArray(res)) {
      rawList = res;
    } else if (typeof res === "object" && res !== null) {
      const record = res as Record<string, unknown>;
      if (Array.isArray(record.data)) {
        rawList = record.data;
      } else if (Array.isArray(record.projects)) {
        rawList = record.projects;
      }
    }

    return rawList.map((item) => {
      const p = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;

      let channels: string[] = [];
      if (Array.isArray(p.channels)) {
        channels = p.channels.map(String).map((c) => c.toUpperCase());
      } else if (Array.isArray(p.channel)) {
        channels = p.channel.map(String).map((c) => c.toUpperCase());
      } else if (typeof p.channels === "string" && p.channels.trim()) {
        channels = p.channels.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
      } else if (typeof p.channel === "string" && p.channel.trim()) {
        channels = p.channel.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
      }

      return {
        code: String(p.code || ""),
        name: String(p.name || ""),
        email: String(p.email || ""),
        secretKey: String(p.secretKey || ""),
        status: String(p.status || "Active"),
        description: p.description ? String(p.description) : "",
        createdAt: String(p.createdAt || new Date().toISOString()),
        expireAt: p.expireAt ? String(p.expireAt) : undefined,
        channels,
      };
    });
  }

  /**
   * Creates a new project entity on real API server
   */
  async createProject(organizationCode: string, payload: CreateProjectPayload): Promise<Project> {
    const url = API_ENDPOINTS.ORGANIZATION_PROJECTS(organizationCode);
    const body: Record<string, unknown> = {
      name: payload.name.trim(),
      password: payload.password,
      email: payload.email.trim(),
      description: payload.description ? payload.description.trim() : "",
      channels: Array.isArray(payload.channels) ? payload.channels : [],
    };
    return this.request<Project>(url, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  /**
   * Updates an existing project entity on real API server
   */
  async updateProject(
    organizationCode: string,
    projectCode: string,
    payload: UpdateProjectPayload
  ): Promise<Project> {
    const url = API_ENDPOINTS.ORGANIZATION_PROJECT_DETAIL(organizationCode, projectCode);
    const body: Record<string, unknown> = {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.email !== undefined ? { email: payload.email.trim() } : {}),
      ...(payload.channels !== undefined ? { channels: payload.channels } : {}),
    };
    return this.request<Project>(url, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  }

  /**
   * Deletes a project entity on real API server
   */
  async deleteProject(organizationCode: string, projectCode: string): Promise<void> {
    const url = API_ENDPOINTS.ORGANIZATION_PROJECT_DETAIL(organizationCode, projectCode);
    await this.request(url, { method: "DELETE" });
  }
}

export const projectService = new ProjectService();
