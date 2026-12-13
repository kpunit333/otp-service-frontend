import React from "react";
import { ProjectList } from "@/features/projects/components/project-list";

export const metadata = {
  title: "Projects & Applications",
  description: "View and manage all projects, client secrets, and scopes within your organization",
};

export default function ProjectsPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <ProjectList />
    </div>
  );
}
