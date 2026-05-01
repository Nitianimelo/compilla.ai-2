export async function createProject(payload: { name: string; template: string; description?: string }) {
  const response = await fetch("/api/vibe/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("failed to create project");
  return response.json();
}

export async function fetchProjects() {
  const response = await fetch("/api/vibe/projects");
  if (!response.ok) throw new Error("failed to fetch projects");
  return response.json();
}

export async function fetchProject(projectId: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}`);
  if (!response.ok) throw new Error("failed to fetch project");
  return response.json();
}

export async function fetchFileTree(projectId: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}/files/tree`);
  if (!response.ok) throw new Error("failed to fetch file tree");
  return response.json();
}

export async function fetchFileContent(projectId: string, path: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`);
  if (!response.ok) throw new Error("failed to fetch file");
  return response.json();
}

export async function uploadProjectFile(projectId: string, file: File) {
  const content_base64 = await fileToBase64(file);
  const response = await fetch(`/api/vibe/projects/${projectId}/files/uploads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      media_type: file.type || "application/octet-stream",
      content_base64,
    }),
  });
  if (!response.ok) throw new Error("failed to upload file");
  return response.json();
}

export async function fetchProjectUploads(projectId: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}/files/uploads`);
  if (!response.ok) throw new Error("failed to fetch uploads");
  return response.json();
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("failed to read file"));
    reader.onload = () => {
      const value = String(reader.result || "");
      resolve(value.includes(",") ? value.split(",", 2)[1] : value);
    };
    reader.readAsDataURL(file);
  });
}

export async function saveFileContent(projectId: string, path: string, content: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}/files/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content }),
  });
  if (!response.ok) throw new Error("failed to save file");
  return response.json();
}

export async function fetchPreview(projectId: string) {
  const response = await fetch(`/api/vibe/projects/${projectId}/preview`);
  if (!response.ok) throw new Error("failed to fetch preview");
  return response.json();
}
