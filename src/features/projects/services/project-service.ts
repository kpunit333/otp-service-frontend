import { apiService } from "@/lib/api-service";
import { normalizeProjectsResponse } from "@/lib/normalizers";
import { Project, CreateProjectPayload, UpdateProjectPayload } from "@/types/project";

/**
 * Service for communicating with the Organization Project Service API on the real API server
 */
class ProjectService {
  /**
   * Retrieves all projects belonging to the specified organization from real API server
   */
  async getProjects(organizationCode: string): Promise<Project[]> {
    if (!organizationCode) return [];
    const res = await apiService.get<unknown>({
      key: "ORGANIZATION_PROJECTS",
      pathVariables: { orgCode: organizationCode },
    });

    return normalizeProjectsResponse(res);
  }

  /**
   * Creates a new project entity on real API server
   */
  async createProject(organizationCode: string, payload: CreateProjectPayload): Promise<Project> {
    const body: Record<string, unknown> = {
      name: payload.name.trim(),
      password: payload.password,
      email: payload.email.trim(),
      description: payload.description ? payload.description.trim() : "",
      channels: Array.isArray(payload.channels) ? payload.channels : [],
    };
    return apiService.post<Project>({
      key: "ORGANIZATION_PROJECTS",
      pathVariables: { orgCode: organizationCode },
      data: body,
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
    const body: Record<string, unknown> = {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.email !== undefined ? { email: payload.email.trim() } : {}),
      ...(payload.channels !== undefined ? { channels: payload.channels } : {}),
    };
    return apiService.patch<Project>({
      key: "ORGANIZATION_PROJECT_DETAIL",
      pathVariables: { orgCode: organizationCode, projectCode },
      data: body,
    });
  }

  /**
   * Deletes a project entity on real API server
   */
  async deleteProject(organizationCode: string, projectCode: string): Promise<void> {
    await apiService.delete<void>({
      key: "ORGANIZATION_PROJECT_DETAIL",
      pathVariables: { orgCode: organizationCode, projectCode },
    });
  }
}

export const projectService = new ProjectService();
